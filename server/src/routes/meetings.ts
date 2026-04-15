import { Router, Request, Response } from 'express';
import { createMeetingSchema, updateMeetingSchema } from '../validators/meetingSchema';
import * as svc from '../services/meetingService';
import type { MeetingFilters } from '../types';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  try {
    const filters: MeetingFilters = req.query as MeetingFilters;
    const meetings = svc.getMeetings(filters);
    res.json(meetings);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get('/:id', (req: Request, res: Response) => {
  try {
    const meeting = svc.getMeetingById(Number(req.params.id));
    if (!meeting) return res.status(404).json({ error: 'Toplantı bulunamadı' });
    res.json(meeting);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post('/', (req: Request, res: Response) => {
  try {
    const parsed = createMeetingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    const meeting = svc.createMeeting(parsed.data);
    res.status(201).json(meeting);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put('/:id', (req: Request, res: Response) => {
  try {
    const parsed = updateMeetingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    const meeting = svc.updateMeeting(Number(req.params.id), parsed.data);
    if (!meeting) return res.status(404).json({ error: 'Toplantı bulunamadı' });
    res.json(meeting);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete('/:id', (req: Request, res: Response) => {
  try {
    const ok = svc.deleteMeeting(Number(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Toplantı bulunamadı' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
