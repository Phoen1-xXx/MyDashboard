import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { beforeEach, describe, expect, it } from "vitest";
import { resetDbForTests } from "@/lib/db";
import { authService } from "@/lib/services/authService";

let testDir: string;

beforeEach(() => {
  if (testDir) {
    rmSync(testDir, { recursive: true, force: true });
  }
  testDir = mkdtempSync(join(tmpdir(), "kanban-auth-"));
  process.env.KANBAN_DB_PATH = join(testDir, "test.sqlite");
  process.env.SESSION_SECRET = "test-secret";
  resetDbForTests();
});

describe("authService", () => {
  it("hashes passwords and creates valid sessions for active users", async () => {
    const admin = authService.seedAdmin({
      email: "Admin@Example.com",
      name: "Admin",
      password: "password123"
    });

    await expect(authService.login("admin@example.com", "wrong-password")).rejects.toThrow(
      "Invalid email or password."
    );

    const session = await authService.login("admin@example.com", "password123");
    expect(session.token).toHaveLength(43);
    expect(authService.getUserBySessionToken(session.token)?.id).toBe(admin.id);
  });

  it("limits locally managed users to five accounts", () => {
    const admin = authService.seedAdmin({
      email: "admin@example.com",
      name: "Admin",
      password: "password123"
    });

    for (let index = 1; index <= 4; index += 1) {
      authService.createUser(admin, {
        email: `member${index}@example.com`,
        name: `Member ${index}`,
        password: "password123",
        role: "member"
      });
    }

    expect(() =>
      authService.createUser(admin, {
        email: "member5@example.com",
        name: "Member 5",
        password: "password123",
        role: "member"
      })
    ).toThrow("This app is limited to five users.");
  });

  it("allows only admins to manage users", () => {
    const admin = authService.seedAdmin({
      email: "admin@example.com",
      name: "Admin",
      password: "password123"
    });
    const member = authService.createUser(admin, {
      email: "member@example.com",
      name: "Member",
      password: "password123",
      role: "member"
    });

    expect(() =>
      authService.createUser(member!, {
        email: "blocked@example.com",
        name: "Blocked",
        password: "password123",
        role: "member"
      })
    ).toThrow("Only admins can manage users.");
  });

  it("lets signed-in users update their own profile with unique email addresses", () => {
    const admin = authService.seedAdmin({
      email: "admin@example.com",
      name: "Admin",
      password: "password123"
    });

    const updated = authService.updateProfile(admin, {
      email: "Owner@Example.com",
      name: "Owner"
    });

    expect(updated.email).toBe("owner@example.com");
    expect(updated.name).toBe("Owner");
  });

  it("removes unreferenced users but blocks removing yourself", () => {
    const admin = authService.seedAdmin({
      email: "admin@example.com",
      name: "Admin",
      password: "password123"
    });
    const member = authService.createUser(admin, {
      email: "member@example.com",
      name: "Member",
      password: "password123",
      role: "member"
    });

    expect(() => authService.removeUser(admin, admin.id)).toThrow("You cannot remove your own account.");
    authService.removeUser(admin, member!.id);
    expect(authService.listUsers(admin)).toHaveLength(1);
  });
});
