import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'takvim.db');
const db = new DatabaseSync(DB_PATH);

// Enable WAL mode and foreign keys
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    title               TEXT    NOT NULL,
    start_date          TEXT    NOT NULL,
    end_date            TEXT    NOT NULL,
    category            TEXT    NOT NULL DEFAULT 'diger',
    city                TEXT,
    country             TEXT,
    participation_level TEXT,
    status              TEXT    NOT NULL DEFAULT 'taslak',
    priority            INTEGER NOT NULL DEFAULT 2,
    color               TEXT,
    description         TEXT,
    document_links      TEXT    NOT NULL DEFAULT '[]',
    view_preference     TEXT    NOT NULL DEFAULT 'both',
    follow_up_notes     TEXT,
    created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at          TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS participants (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id    INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name        TEXT    NOT NULL,
    type        TEXT    NOT NULL DEFAULT 'kurum'
  );

  CREATE INDEX IF NOT EXISTS idx_events_start_date  ON events(start_date);
  CREATE INDEX IF NOT EXISTS idx_events_end_date    ON events(end_date);
  CREATE INDEX IF NOT EXISTS idx_events_category    ON events(category);
  CREATE INDEX IF NOT EXISTS idx_events_status      ON events(status);
  CREATE INDEX IF NOT EXISTS idx_events_country     ON events(country);
  CREATE INDEX IF NOT EXISTS idx_participants_event ON participants(event_id);
  CREATE INDEX IF NOT EXISTS idx_participants_name  ON participants(name);

  CREATE TABLE IF NOT EXISTS meetings (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    date        TEXT    NOT NULL,
    time        TEXT,
    note        TEXT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_meetings_date ON meetings(date);

  CREATE TABLE IF NOT EXISTS users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    username        TEXT    NOT NULL UNIQUE,
    password_hash   TEXT,
    display_name    TEXT    NOT NULL,
    email           TEXT,
    title           TEXT,
    department      TEXT,
    company         TEXT,
    auth_type       TEXT    NOT NULL DEFAULT 'local',
    is_approved     INTEGER NOT NULL DEFAULT 0,
    is_admin        INTEGER NOT NULL DEFAULT 0,
    role            TEXT    NOT NULL DEFAULT 'viewer',
    view_group      INTEGER NOT NULL DEFAULT 1,
    must_change_password INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username);

  CREATE TABLE IF NOT EXISTS password_reset_requests (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status      TEXT    NOT NULL DEFAULT 'pending',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`);

// Migration: role, view_group, must_change_password kolonları ekle (mevcut DB'ler için)
try { db.exec(`ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'viewer'`); } catch {}
try { db.exec(`ALTER TABLE users ADD COLUMN view_group INTEGER NOT NULL DEFAULT 1`); } catch {}
try { db.exec(`ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0`); } catch {};

export default db;
