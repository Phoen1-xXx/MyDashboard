import { getDb } from "@/lib/db";
import type { Role, User } from "@/lib/types";

type UserRow = Omit<User, "isActive"> & {
  passwordHash: string;
  isActive: 0 | 1;
};

function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    isActive: Boolean(row.isActive),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

export type UserWithPassword = User & {
  passwordHash: string;
};

export const usersRepository = {
  countUsers() {
    const row = getDb().prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
    return row.count;
  },

  findAll() {
    const rows = getDb()
      .prepare("SELECT id, email, name, role, isActive, createdAt, updatedAt FROM users ORDER BY createdAt ASC")
      .all() as UserRow[];
    return rows.map(toUser);
  },

  findActiveUsers() {
    const rows = getDb()
      .prepare(
        "SELECT id, email, name, role, isActive, createdAt, updatedAt FROM users WHERE isActive = 1 ORDER BY name ASC"
      )
      .all() as UserRow[];
    return rows.map(toUser);
  },

  findByEmail(email: string) {
    const row = getDb()
      .prepare("SELECT * FROM users WHERE lower(email) = lower(?)")
      .get(email) as UserRow | undefined;
    return row ? ({ ...toUser(row), passwordHash: row.passwordHash } satisfies UserWithPassword) : null;
  },

  findById(id: string) {
    const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
    return row ? ({ ...toUser(row), passwordHash: row.passwordHash } satisfies UserWithPassword) : null;
  },

  create(input: {
    id: string;
    email: string;
    name: string;
    passwordHash: string;
    role: Role;
    now: string;
  }) {
    getDb()
      .prepare(
        `INSERT INTO users (id, email, name, passwordHash, role, isActive, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
      )
      .run(input.id, input.email, input.name, input.passwordHash, input.role, input.now, input.now);
    return this.findById(input.id);
  },

  setActive(id: string, isActive: boolean, now: string) {
    getDb()
      .prepare("UPDATE users SET isActive = ?, updatedAt = ? WHERE id = ?")
      .run(isActive ? 1 : 0, now, id);
    return this.findById(id);
  },

  updateProfile(id: string, input: { email: string; name: string; now: string }) {
    getDb()
      .prepare("UPDATE users SET email = ?, name = ?, updatedAt = ? WHERE id = ?")
      .run(input.email, input.name, input.now, id);
    return this.findById(id);
  },

  countActiveAdminsExcluding(id: string) {
    const row = getDb()
      .prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND isActive = 1 AND id != ?")
      .get(id) as { count: number };
    return row.count;
  },

  countReferences(id: string) {
    const created = getDb()
      .prepare("SELECT COUNT(*) as count FROM items WHERE createdById = ?")
      .get(id) as { count: number };
    const history = getDb()
      .prepare("SELECT COUNT(*) as count FROM item_history WHERE actorId = ?")
      .get(id) as { count: number };

    return created.count + history.count;
  },

  delete(id: string) {
    getDb().prepare("DELETE FROM sessions WHERE userId = ?").run(id);
    const result = getDb().prepare("DELETE FROM users WHERE id = ?").run(id);
    return result.changes > 0;
  }
};
