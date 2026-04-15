import db from '../db';
import type { Meeting, MeetingFilters } from '../types';
import type { CreateMeetingInput, UpdateMeetingInput } from '../validators/meetingSchema';

function rowToMeeting(row: Record<string, unknown>): Meeting {
  return {
    id: row.id as number,
    title: row.title as string,
    date: row.date as string,
    time: (row.time as string | null) ?? null,
    note: (row.note as string | null) ?? null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

export function getMeetings(filters: MeetingFilters): Meeting[] {
  const conditions: string[] = [];
  const params: string[] = [];

  if (filters.date) {
    conditions.push('date = ?');
    params.push(filters.date);
  }

  if (filters.start) {
    conditions.push('date >= ?');
    params.push(filters.start);
  }

  if (filters.end) {
    conditions.push('date <= ?');
    params.push(filters.end);
  }

  if (filters.q) {
    conditions.push('(LOWER(title) LIKE ? OR LOWER(note) LIKE ?)');
    const q = `%${filters.q.toLowerCase()}%`;
    params.push(q, q);
  }

  let sql = 'SELECT * FROM meetings';
  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  sql += ' ORDER BY date ASC, time ASC, id ASC';

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map(rowToMeeting);
}

export function getMeetingById(id: number): Meeting | null {
  const row = db.prepare('SELECT * FROM meetings WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  return rowToMeeting(row);
}

export function createMeeting(input: CreateMeetingInput): Meeting {
  const result = db.prepare(`
    INSERT INTO meetings (title, date, time, note)
    VALUES (?, ?, ?, ?)
  `).run(
    input.title,
    input.date,
    input.time ?? null,
    input.note ?? null,
  );

  return getMeetingById(Number(result.lastInsertRowid))!;
}

export function updateMeeting(id: number, input: UpdateMeetingInput): Meeting | null {
  const existing = getMeetingById(id);
  if (!existing) return null;

  const setClauses: string[] = [];
  const params: (string | null)[] = [];

  if (input.title !== undefined) {
    setClauses.push('title = ?');
    params.push(input.title);
  }
  if (input.date !== undefined) {
    setClauses.push('date = ?');
    params.push(input.date);
  }
  if (input.time !== undefined) {
    setClauses.push('time = ?');
    params.push(input.time ?? null);
  }
  if (input.note !== undefined) {
    setClauses.push('note = ?');
    params.push(input.note ?? null);
  }

  if (setClauses.length > 0) {
    setClauses.push("updated_at = datetime('now')");
    params.push(String(id));
    db.prepare(`UPDATE meetings SET ${setClauses.join(', ')} WHERE id = ?`).run(...params);
  }

  return getMeetingById(id);
}

export function deleteMeeting(id: number): boolean {
  const result = db.prepare('DELETE FROM meetings WHERE id = ?').run(id);
  return (result.changes as number) > 0;
}
