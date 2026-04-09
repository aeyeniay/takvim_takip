import { Router, Request, Response } from 'express';
import { createEventSchema, updateEventSchema } from '../validators/eventSchema';
import * as svc from '../services/eventService';
import type { EventFilters } from '../types';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  try {
    const filters: EventFilters = req.query as EventFilters;
    const events = svc.getEvents(filters);
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get('/months/:year', (req: Request, res: Response) => {
  try {
    const summary = svc.getMonthSummary(req.params.year);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get('/:id', (req: Request, res: Response) => {
  try {
    const event = svc.getEventById(Number(req.params.id));
    if (!event) return res.status(404).json({ error: 'Etkinlik bulunamadı' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post('/', (req: Request, res: Response) => {
  try {
    const parsed = createEventSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    const event = svc.createEvent(parsed.data);
    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put('/:id', (req: Request, res: Response) => {
  try {
    const parsed = updateEventSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    const event = svc.updateEvent(Number(req.params.id), parsed.data);
    if (!event) return res.status(404).json({ error: 'Etkinlik bulunamadı' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete('/:id', (req: Request, res: Response) => {
  try {
    const ok = svc.deleteEvent(Number(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Etkinlik bulunamadı' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
