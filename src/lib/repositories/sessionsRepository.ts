import { getDb } from "@/lib/db";
import type { User } from "@/lib/types";

type SessionUserRow = Omit<User, "isActive"> & {
  isActive: 0 | 1;
  expiresAt: string;
};

export const sessionsRepository = {
  create(input: { tokenHash: string; userId: string; expiresAt: string; now: string }) {
    getDb()
      .prepare("INSERT INTO sessions (tokenHash, userId, expiresAt, createdAt) VALUES (?, ?, ?, ?)")
      .run(input.tokenHash, input.userId, input.expiresAt, input.now);
  },

  delete(tokenHash: string) {
    getDb().prepare("DELETE FROM sessions WHERE tokenHash = ?").run(tokenHash);
  },

  deleteExpired(now: string) {
    getDb().prepare("DELETE FROM sessions WHERE expiresAt < ?").run(now);
  },

  findUserByTokenHash(tokenHash: string, now: string) {
    const row = getDb()
      .prepare(
        `SELECT users.id, users.email, users.name, users.role, users.isActive, users.createdAt, users.updatedAt, sessions.expiresAt
         FROM sessions
         JOIN users ON users.id = sessions.userId
         WHERE sessions.tokenHash = ? AND sessions.expiresAt > ? AND users.isActive = 1`
      )
      .get(tokenHash, now) as SessionUserRow | undefined;

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      isActive: Boolean(row.isActive),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    } satisfies User;
  }
};
