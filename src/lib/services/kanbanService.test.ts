import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { beforeEach, describe, expect, it } from "vitest";
import { resetDbForTests } from "@/lib/db";
import { itemsRepository } from "@/lib/repositories/itemsRepository";
import { authService } from "@/lib/services/authService";
import { kanbanService } from "@/lib/services/kanbanService";

let testDir: string;

beforeEach(() => {
  if (testDir) {
    rmSync(testDir, { recursive: true, force: true });
  }
  testDir = mkdtempSync(join(tmpdir(), "kanban-items-"));
  process.env.KANBAN_DB_PATH = join(testDir, "test.sqlite");
  resetDbForTests();
});

describe("kanbanService", () => {
  it("creates, updates, moves, filters, requests archive, and archives items", () => {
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

    const item = kanbanService.createItem(admin, {
      title: "Fix login redirect",
      description: "Redirect should land on the board.",
      type: "Bug",
      status: "Backlog",
      priority: "High",
      assigneeId: member!.id
    });

    expect(item?.type).toBe("Bug");
    expect(item?.assigneeName).toBe("Member");
    expect(item?.history[0].action).toBe("Created card");
    expect(kanbanService.listItems({ priorities: ["High"] })).toHaveLength(1);
    expect(kanbanService.listItems({ query: "login red" })).toHaveLength(1);
    expect(kanbanService.listItems({ query: "LOGIN" })).toHaveLength(1);

    const updated = kanbanService.updateItem(admin, {
      id: item!.id,
      title: "Fix login redirect after session",
      description: "Redirect should land on the board.",
      type: "Bug",
      status: "To Do",
      priority: "Critical",
      assigneeId: member!.id
    });

    expect(updated?.status).toBe("To Do");
    expect(updated?.priority).toBe("Critical");
    expect(updated?.history[0].comment).toContain("priority");
    expect(updated?.history[0].details).toEqual(
      expect.arrayContaining([
        { field: "title", from: "Fix login redirect", to: "Fix login redirect after session" },
        { field: "status", from: "Backlog", to: "To Do" },
        { field: "priority", from: "High", to: "Critical" }
      ])
    );

    kanbanService.moveItem(admin, item!.id, "Done");
    const moved = kanbanService.listItems({ query: "redirect" })[0];
    expect(moved.status).toBe("Done");
    expect(moved.history[0].details).toEqual([{ field: "status", from: "To Do", to: "Done" }]);

    expect(() => kanbanService.archiveItem(member!, item!.id)).toThrow("Only admins can archive cards.");

    const requested = kanbanService.requestArchiveItem(member!, item!.id, "Duplicate report.");
    expect(requested?.archiveRequestComment).toBe("Duplicate report.");
    expect(requested?.archiveRequestedByName).toBe("Member");
    expect(requested?.history[0].action).toBe("Requested archive");

    kanbanService.archiveItem(admin, item!.id);
    expect(kanbanService.listItems()).toHaveLength(0);
    expect(kanbanService.listArchivedItems(admin)).toHaveLength(1);
    expect(itemsRepository.findById(item!.id)?.history[0].action).toBe("Archived card");

    const restored = kanbanService.restoreItem(admin, item!.id);
    expect(restored?.archivedAt).toBeNull();
    expect(restored?.history[0].action).toBe("Restored card");
    expect(kanbanService.listItems()).toHaveLength(1);
  });

  it("filters by multiple priorities and assignees", () => {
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

    kanbanService.createItem(admin, {
      title: "Critical assigned",
      type: "Task",
      status: "Backlog",
      priority: "Critical",
      assigneeId: member!.id
    });
    kanbanService.createItem(admin, {
      title: "Low unassigned",
      type: "Bug",
      status: "Backlog",
      priority: "Low"
    });
    kanbanService.createItem(admin, {
      title: "Medium ignored",
      type: "Task",
      status: "Backlog",
      priority: "Medium"
    });

    expect(kanbanService.listItems({ priorities: ["Critical", "Low"] })).toHaveLength(2);
    expect(kanbanService.listItems({ assigneeIds: [member!.id, "Unassigned"] })).toHaveLength(3);
    expect(kanbanService.listItems({ priorities: ["Critical"], assigneeIds: [member!.id] })).toHaveLength(1);
  });

  it("lets admins reject archive requests and moves the card to To Do", () => {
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
    const item = kanbanService.createItem(member!, {
      title: "Do not archive",
      type: "Task",
      status: "Review",
      priority: "Medium"
    });

    kanbanService.requestArchiveItem(member!, item!.id, "Looks done.");
    const rejected = kanbanService.rejectArchiveRequest(admin, item!.id);

    expect(rejected?.archiveRequestComment).toBeNull();
    expect(rejected?.status).toBe("To Do");
    expect(rejected?.history[0].action).toBe("Rejected archive request");
    expect(rejected?.history[0].details).toEqual([{ field: "status", from: "Review", to: "To Do" }]);
  });

  it("requires titles", () => {
    const admin = authService.seedAdmin({
      email: "admin@example.com",
      name: "Admin",
      password: "password123"
    });

    expect(() =>
      kanbanService.createItem(admin, {
        title: " ",
        type: "Task",
        status: "Backlog",
        priority: "Low"
      })
    ).toThrow("Title is required.");
  });

  it("requires member archive request comments", () => {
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
    const item = kanbanService.createItem(member!, {
      title: "Needs archive review",
      type: "Task",
      status: "Backlog",
      priority: "Low"
    });

    expect(() => kanbanService.requestArchiveItem(member!, item!.id, " ")).toThrow(
      "Archive request comment is required."
    );
    expect(itemsRepository.findById(item!.id)?.archiveRequestComment).toBeNull();
  });

  it("keeps card history read-only through repository output", () => {
    const admin = authService.seedAdmin({
      email: "admin@example.com",
      name: "Admin",
      password: "password123"
    });
    const item = kanbanService.createItem(admin, {
      title: "History check",
      type: "Task",
      status: "Backlog",
      priority: "Medium"
    });

    const firstRead = itemsRepository.findById(item!.id)!;
    firstRead.history[0].action = "Tampered";

    expect(itemsRepository.findById(item!.id)?.history[0].action).toBe("Created card");
  });
});
