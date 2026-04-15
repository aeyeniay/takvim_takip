import { Router, Request, Response } from 'express';
import * as svc from '../services/eventService';
import * as meetingSvc from '../services/meetingService';
import { buildListExcel, buildMonthlyExcel, buildYearlyExcel, buildWeeklyExcel } from '../services/exportService';
import type { EventFilters } from '../types';

const router = Router();

router.get('/excel/yearly', async (req: Request, res: Response) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const events = svc.getEvents({ year: String(year), view: 'yearly_only' });
    const buffer = await buildYearlyExcel(year, events);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="takvim_${year}_yillik.xlsx"`);
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get('/excel/monthly', async (req: Request, res: Response) => {
  try {
    const monthParam = String(req.query.month ?? '');
    const [yearStr, monthStr] = monthParam.includes('-') ? monthParam.split('-') : [String(new Date().getFullYear()), String(new Date().getMonth() + 1)];
    const year = Number(yearStr);
    const month = Number(monthStr);
    const events = svc.getEvents({ month: monthParam || `${year}-${String(month).padStart(2, '0')}` });
    const buffer = await buildMonthlyExcel(year, month, events);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="takvim_${year}_${String(month).padStart(2, '0')}_aylik.xlsx"`);
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get('/excel/weekly', async (req: Request, res: Response) => {
  try {
    const weekStart = String(req.query.start ?? '');
    const weekEnd = String(req.query.end ?? '');
    if (!weekStart || !weekEnd) {
      return res.status(400).json({ error: 'start ve end parametreleri gereklidir' });
    }
    const meetings = meetingSvc.getMeetings({ start: weekStart, end: weekEnd });
    const buffer = await buildWeeklyExcel(weekStart, meetings);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="haftalik_program_${weekStart}.xlsx"`);
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get('/excel/list', async (req: Request, res: Response) => {
  try {
    const filters: EventFilters = req.query as EventFilters;
    const events = svc.getEvents(filters);
    const buffer = await buildListExcel(events);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="takvim_liste.xlsx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get('/meta/countries', (_req: Request, res: Response) => {
  res.json(svc.getDistinctCountries());
});

router.get('/meta/participants', (_req: Request, res: Response) => {
  res.json(svc.getDistinctParticipants());
});

export default router;
