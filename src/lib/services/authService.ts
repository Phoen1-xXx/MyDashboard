import { createHash, randomBytes } from "node:crypto";
import { createId, nowIso } from "@/lib/ids";
import { hashPassword, verifyPassword } from "@/lib/passwords";
import { sessionsRepository } from "@/lib/repositories/sessionsRepository";
import { usersRepository } from "@/lib/repositories/usersRepository";
import type { Role, User } from "@/lib/types";

const MAX_USERS = 5;
const SESSION_DAYS = 7;

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function assertAdmin(user: User) {
  if (user.role !== "admin") {
    throw new Error("Only admins can manage users.");
  }
}

function assertValidProfile(input: { email: string; name: string }) {
  if (!input.name.trim()) {
    throw new Error("Name is required.");
  }
  if (!input.email.includes("@")) {
    throw new Error("Enter a valid email address.");
  }
}

export function hashSessionToken(token: string) {
  const secret = process.env.SESSION_SECRET ?? "local-dev-session-secret";
  return createHash("sha256").update(`${secret}:${token}`).digest("base64url");
}

export const authService = {
  async login(email: string, password: string) {
    const user = usersRepository.findByEmail(normalizeEmail(email));
    if (!user || !user.isActive || !verifyPassword(password, user.passwordHash)) {
      throw new Error("Invalid email or password.");
    }

    const token = randomBytes(32).toString("base64url");
    const now = nowIso();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
    sessionsRepository.deleteExpired(now);
    sessionsRepository.create({
      tokenHash: hashSessionToken(token),
      userId: user.id,
      expiresAt,
      now
    });

    return { token, expiresAt, user };
  },

  logout(token: string) {
    sessionsRepository.delete(hashSessionToken(token));
  },

  getUserBySessionToken(token: string | undefined) {
    if (!token) {
      return null;
    }

    return sessionsRepository.findUserByTokenHash(hashSessionToken(token), nowIso());
  },

  listUsers(currentUser: User) {
    assertAdmin(currentUser);
    return usersRepository.findAll();
  },

  listAssignableUsers() {
    return usersRepository.findActiveUsers();
  },

  createUser(
    currentUser: User,
    input: { email: string; name: string; password: string; role: Role }
  ) {
    assertAdmin(currentUser);
    if (usersRepository.countUsers() >= MAX_USERS) {
      throw new Error("This app is limited to five users.");
    }
    if (input.password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }
    assertValidProfile(input);
    if (usersRepository.findByEmail(normalizeEmail(input.email))) {
      throw new Error("A user with this email already exists.");
    }

    const now = nowIso();
    const user = usersRepository.create({
      id: createId(),
      email: normalizeEmail(input.email),
      name: input.name.trim(),
      passwordHash: hashPassword(input.password),
      role: input.role,
      now
    });
    if (!user) {
      throw new Error("Unable to create user.");
    }
    return user;
  },

  updateProfile(currentUser: User, input: { email: string; name: string }) {
    const normalizedEmail = normalizeEmail(input.email);
    const normalizedInput = { email: normalizedEmail, name: input.name.trim() };
    assertValidProfile(normalizedInput);

    const existing = usersRepository.findByEmail(normalizedEmail);
    if (existing && existing.id !== currentUser.id) {
      throw new Error("A user with this email already exists.");
    }

    const user = usersRepository.updateProfile(currentUser.id, {
      email: normalizedEmail,
      name: normalizedInput.name,
      now: nowIso()
    });
    if (!user) {
      throw new Error("User not found.");
    }
    return user;
  },

  setUserActive(currentUser: User, id: string, isActive: boolean) {
    assertAdmin(currentUser);
    if (currentUser.id === id && !isActive) {
      throw new Error("You cannot disable your own account.");
    }

    const user = usersRepository.setActive(id, isActive, nowIso());
    if (!user) {
      throw new Error("User not found.");
    }
    return user;
  },

  removeUser(currentUser: User, id: string) {
    assertAdmin(currentUser);
    if (currentUser.id === id) {
      throw new Error("You cannot remove your own account.");
    }

    const user = usersRepository.findById(id);
    if (!user) {
      throw new Error("User not found.");
    }
    if (user.role === "admin" && usersRepository.countActiveAdminsExcluding(id) === 0) {
      throw new Error("At least one active admin account is required.");
    }
    if (usersRepository.countReferences(id) > 0) {
      throw new Error("This account has card history. Disable it instead.");
    }
    if (!usersRepository.delete(id)) {
      throw new Error("Unable to remove user.");
    }
  },

  seedAdmin(input: { email: string; name: string; password: string }) {
    const existing = usersRepository.findByEmail(input.email);
    if (existing) {
      return existing;
    }

    const now = nowIso();
    const user = usersRepository.create({
      id: createId(),
      email: normalizeEmail(input.email),
      name: input.name.trim() || "Admin",
      passwordHash: hashPassword(input.password),
      role: "admin",
      now
    });
    if (!user) {
      throw new Error("Unable to seed admin user.");
    }
    return user;
  }
};
