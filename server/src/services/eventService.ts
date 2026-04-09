import db from '../db';
import type { Event, EventRow, EventFilters, Participant } from '../types';
import type { CreateEventInput, UpdateEventInput } from '../validators/eventSchema';

function rowToEvent(row: Record<string, unknown>, participants: Participant[]): Event {
  return {
    id: row.id as number,
    title: row.title as string,
    start_date: row.start_date as string,
    end_date: row.end_date as string,
    category: row.category as Event['category'],
    city: (row.city as string | null) ?? null,
    country: (row.country as string | null) ?? null,
    participation_level: (row.participation_level as string | null) ?? null,
    status: row.status as Event['status'],
    color: (row.color as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    document_links: (() => {
      try { return JSON.parse(row.document_links as string) as string[]; } catch { return []; }
    })(),
    view_preference: row.view_preference as Event['view_preference'],
    follow_up_notes: (row.follow_up_notes as string | null) ?? null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    participants,
  };
}

function getParticipants(eventId: number): Participant[] {
  const rows = db.prepare('SELECT * FROM participants WHERE event_id = ?').all(eventId) as Array<Record<string, unknown>>;
  return rows.map(r => ({
    id: r.id as number,
    event_id: r.event_id as number,
    name: r.name as string,
    type: r.type as Participant['type'],
  }));
}

export function getEvents(filters: EventFilters): Event[] {
  const conditions: string[] = [];
  const params: (string | number | null)[] = [];

  if (filters.year) {
    conditions.push("strftime('%Y', start_date) = ?");
    params.push(filters.year);
  }

  if (filters.month) {
    conditions.push("strftime('%Y-%m', start_date) <= ? AND strftime('%Y-%m', end_date) >= ?");
    params.push(filters.month, filters.month);
  }

  if (filters.start) {
    conditions.push('end_date >= ?');
    params.push(filters.start);
  }

  if (filters.end) {
    conditions.push('start_date <= ?');
    params.push(filters.end);
  }

  if (filters.category) {
    const cats = filters.category.split(',').map(c => c.trim()).filter(Boolean);
    if (cats.length > 0) {
      conditions.push(`category IN (${cats.map(() => '?').join(',')})`);
      params.push(...cats);
    }
  }

  if (filters.status) {
    const statuses = filters.status.split(',').map(s => s.trim()).filter(Boolean);
    if (statuses.length > 0) {
      conditions.push(`status IN (${statuses.map(() => '?').join(',')})`);
      params.push(...statuses);
    }
  }

  if (filters.country) {
    conditions.push('LOWER(country) LIKE ?');
    params.push(`%${filters.country.toLowerCase()}%`);
  }

  if (filters.city) {
    conditions.push('LOWER(city) LIKE ?');
    params.push(`%${filters.city.toLowerCase()}%`);
  }

  if (filters.level) {
    conditions.push('LOWER(participation_level) LIKE ?');
    params.push(`%${filters.level.toLowerCase()}%`);
  }

  if (filters.view) {
    if (filters.view === 'yearly_only') {
      conditions.push("view_preference IN ('yearly_only', 'both')");
    } else if (filters.view === 'monthly_only') {
      conditions.push("view_preference IN ('monthly_only', 'both')");
    } else {
      conditions.push('view_preference = ?');
      params.push(filters.view);
    }
  }

  if (filters.q) {
    const q = `%${filters.q.toLowerCase()}%`;
    conditions.push(`(
      LOWER(title) LIKE ? OR
      LOWER(description) LIKE ? OR
      LOWER(city) LIKE ? OR
      LOWER(country) LIKE ? OR
      LOWER(participation_level) LIKE ? OR
      EXISTS (SELECT 1 FROM participants WHERE event_id = events.id AND LOWER(name) LIKE ?)
    )`);
    params.push(q, q, q, q, q, q);
  }

  let sql = 'SELECT * FROM events';
  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  sql += ' ORDER BY start_date ASC, id ASC';

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  const result = rows.map(row => rowToEvent(row, getParticipants(row.id as number)));

  return result;
}

export function getEventById(id: number): Event | null {
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  return rowToEvent(row, getParticipants(id));
}

export function createEvent(input: CreateEventInput): Event {
  const { participants, document_links, ...data } = input;

  const stmt = db.prepare(`
    INSERT INTO events (title, start_date, end_date, category, city, country,
      participation_level, status, color, description, document_links,
      view_preference, follow_up_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    data.title,
    data.start_date,
    data.end_date,
    data.category,
    data.city ?? null,
    data.country ?? null,
    data.participation_level ?? null,
    data.status,
    data.color ?? null,
    data.description ?? null,
    JSON.stringify(document_links ?? []),
    data.view_preference,
    data.follow_up_notes ?? null,
  );

  const eventId = Number(result.lastInsertRowid);

  if (participants && participants.length > 0) {
    const pStmt = db.prepare('INSERT INTO participants (event_id, name, type) VALUES (?, ?, ?)');
    for (const p of participants) {
      pStmt.run(eventId, p.name, p.type);
    }
  }

  return getEventById(eventId)!;
}

export function updateEvent(id: number, input: UpdateEventInput): Event | null {
  const existing = getEventById(id);
  if (!existing) return null;

  const { participants, document_links, ...data } = input;

  // Build SET clause dynamically
  const setClauses: string[] = [];
  const params: (string | number | null)[] = [];

  const fieldEntries: Array<[string, unknown]> = [
    ['title', data.title],
    ['start_date', data.start_date],
    ['end_date', data.end_date],
    ['category', data.category],
    ['city', data.city !== undefined ? (data.city ?? null) : undefined],
    ['country', data.country !== undefined ? (data.country ?? null) : undefined],
    ['participation_level', data.participation_level !== undefined ? (data.participation_level ?? null) : undefined],
    ['status', data.status],
    ['color', data.color !== undefined ? (data.color ?? null) : undefined],
    ['description', data.description !== undefined ? (data.description ?? null) : undefined],
    ['document_links', document_links !== undefined ? JSON.stringify(document_links) : undefined],
    ['view_preference', data.view_preference],
    ['follow_up_notes', data.follow_up_notes !== undefined ? (data.follow_up_notes ?? null) : undefined],
  ];

  for (const [col, val] of fieldEntries) {
    if (val !== undefined) {
      setClauses.push(`${col} = ?`);
      params.push(val as string | number | null);
    }
  }

  if (setClauses.length > 0) {
    setClauses.push("updated_at = datetime('now')");
    params.push(id);
    db.prepare(`UPDATE events SET ${setClauses.join(', ')} WHERE id = ?`).run(...params);
  }

  if (participants !== undefined) {
    db.prepare('DELETE FROM participants WHERE event_id = ?').run(id);
    if (participants.length > 0) {
      const pStmt = db.prepare('INSERT INTO participants (event_id, name, type) VALUES (?, ?, ?)');
      for (const p of participants) {
        pStmt.run(id, p.name, p.type);
      }
    }
  }

  return getEventById(id);
}

export function deleteEvent(id: number): boolean {
  const result = db.prepare('DELETE FROM events WHERE id = ?').run(id);
  return (result.changes as number) > 0;
}

export function getMonthSummary(year: string): Record<string, number> {
  const rows = db.prepare(`
    SELECT strftime('%Y-%m', start_date) as month, COUNT(*) as count
    FROM events
    WHERE strftime('%Y', start_date) = ?
    GROUP BY month
  `).all(year) as Array<{ month: string; count: number }>;

  const summary: Record<string, number> = {};
  for (const row of rows) {
    summary[row.month] = row.count;
  }
  return summary;
}

export function getDistinctCountries(): string[] {
  const rows = db.prepare("SELECT DISTINCT country FROM events WHERE country IS NOT NULL ORDER BY country").all() as Array<{ country: string }>;
  return rows.map(r => r.country);
}

export function getDistinctParticipants(): string[] {
  const rows = db.prepare("SELECT DISTINCT name FROM participants ORDER BY name").all() as Array<{ name: string }>;
  return rows.map(r => r.name);
}
