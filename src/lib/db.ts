import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

type DatabaseSync = {
  exec(sql: string): void;
  prepare(sql: string): {
    all(...params: unknown[]): unknown[];
    get(...params: unknown[]): unknown;
    run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
  };
};

let db: DatabaseSync | null = null;
const nodeRequire = createRequire(import.meta.url);

function getDbPath() {
  return process.env.KANBAN_DB_PATH ?? join(process.cwd(), "data", "kanban.sqlite");
}

export function getDb() {
  if (db) {
    return db;
  }

  mkdirSync(dirname(getDbPath()), { recursive: true });
  const sqlite = nodeRequire("node:sqlite") as { DatabaseSync: new (path: string) => DatabaseSync };
  db = new sqlite.DatabaseSync(getDbPath());
  migrate(db);
  return db;
}

export function resetDbForTests() {
  db = null;
}

function migrate(database: DatabaseSync) {
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'member')),
      isActive INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      tokenHash TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expiresAt TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL CHECK (type IN ('Task', 'Bug')),
      status TEXT NOT NULL CHECK (status IN ('Backlog', 'To Do', 'In Progress', 'Review', 'Done')),
      priority TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
      assigneeId TEXT REFERENCES users(id) ON DELETE SET NULL,
      createdById TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      archiveRequestedAt TEXT,
      archiveRequestedById TEXT REFERENCES users(id) ON DELETE SET NULL,
      archiveRequestComment TEXT,
      archivedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS item_history (
      id TEXT PRIMARY KEY,
      itemId TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      actorId TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      action TEXT NOT NULL,
      comment TEXT,
      details TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
    CREATE INDEX IF NOT EXISTS idx_items_archived ON items(archivedAt);
    CREATE INDEX IF NOT EXISTS idx_item_history_item ON item_history(itemId);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(userId);
  `);
  addColumnIfMissing(database, "items", "archiveRequestedAt", "TEXT");
  addColumnIfMissing(database, "items", "archiveRequestedById", "TEXT REFERENCES users(id) ON DELETE SET NULL");
  addColumnIfMissing(database, "items", "archiveRequestComment", "TEXT");
  addColumnIfMissing(database, "item_history", "details", "TEXT");
}

function addColumnIfMissing(database: DatabaseSync, table: string, column: string, definition: string) {
  const columns = database.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!columns.some((existing) => existing.name === column)) {
    database.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}
