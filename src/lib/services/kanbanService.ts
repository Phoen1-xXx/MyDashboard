import { createId, nowIso } from "@/lib/ids";
import { itemsRepository } from "@/lib/repositories/itemsRepository";
import type { CardChangeDetail, ItemFilters, ItemType, Priority, Status, User } from "@/lib/types";
import { ITEM_TYPES, PRIORITIES, STATUSES } from "@/lib/types";

function requireValue<T extends string>(value: string, allowed: readonly T[], fallback: T) {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function cleanAssignee(value: string | null | undefined) {
  return value && value !== "Unassigned" ? value : null;
}

function validateTitle(title: string) {
  const clean = title.trim();
  if (!clean) {
    throw new Error("Title is required.");
  }
  if (clean.length > 120) {
    throw new Error("Title must be 120 characters or less.");
  }
  return clean;
}

function validateComment(comment: string) {
  const clean = comment.trim();
  if (!clean) {
    throw new Error("Archive request comment is required.");
  }
  if (clean.length > 500) {
    throw new Error("Archive request comment must be 500 characters or less.");
  }
  return clean;
}

function requireAdmin(currentUser: User) {
  if (currentUser.role !== "admin") {
    throw new Error("Only admins can archive cards.");
  }
}

function changeSummary(
  before: ReturnType<typeof itemsRepository.findById>,
  after: {
    title: string;
    description: string;
    type: string;
    status: string;
    priority: string;
    assigneeId: string | null;
  }
) {
  if (!before) {
    return "Card updated";
  }
  const changes = [
    before.title !== after.title ? "title" : null,
    before.description !== after.description ? "description" : null,
    before.type !== after.type ? "type" : null,
    before.status !== after.status ? "status" : null,
    before.priority !== after.priority ? "priority" : null,
    before.assigneeId !== after.assigneeId ? "assignee" : null
  ].filter(Boolean);
  return changes.length ? `Changed ${changes.join(", ")}` : "Saved without field changes";
}

function changeDetails(
  before: ReturnType<typeof itemsRepository.findById>,
  after: {
    title: string;
    description: string;
    type: string;
    status: string;
    priority: string;
    assigneeId: string | null;
  }
) {
  if (!before) {
    return [] satisfies CardChangeDetail[];
  }

  const details: CardChangeDetail[] = [];
  const add = (field: string, from: string | null, to: string | null) => {
    if (from !== to) {
      details.push({ field, from, to });
    }
  };

  add("title", before.title, after.title);
  add("description", before.description, after.description);
  add("type", before.type, after.type);
  add("status", before.status, after.status);
  add("priority", before.priority, after.priority);
  add("assignee", before.assigneeName ?? before.assigneeId, after.assigneeId);
  return details;
}

export const kanbanService = {
  listItems(filters: ItemFilters = {}) {
    return itemsRepository.findAll(filters);
  },

  listArchivedItems(currentUser: User) {
    requireAdmin(currentUser);
    return itemsRepository.findArchived();
  },

  createItem(
    currentUser: User,
    input: {
      title: string;
      description?: string;
      type: string;
      status: string;
      priority: string;
      assigneeId?: string | null;
    }
  ) {
    const now = nowIso();
    return itemsRepository.create({
      id: createId(),
      title: validateTitle(input.title),
      description: input.description?.trim() ?? "",
      type: requireValue(input.type, ITEM_TYPES, "Task"),
      status: requireValue(input.status, STATUSES, "Backlog"),
      priority: requireValue(input.priority, PRIORITIES, "Medium"),
      assigneeId: cleanAssignee(input.assigneeId),
      createdById: currentUser.id,
      historyId: createId(),
      now
    });
  },

  updateItem(
    currentUser: User,
    input: {
      id: string;
      title: string;
      description?: string;
      type: string;
      status: string;
      priority: string;
      assigneeId?: string | null;
    }
  ) {
    const existing = itemsRepository.findById(input.id);
    const description = input.description?.trim() ?? "";
    const update = {
      title: validateTitle(input.title),
      description,
      type: requireValue<ItemType>(input.type, ITEM_TYPES, "Task"),
      status: requireValue<Status>(input.status, STATUSES, "Backlog"),
      priority: requireValue<Priority>(input.priority, PRIORITIES, "Medium"),
      assigneeId: cleanAssignee(input.assigneeId)
    };
    return itemsRepository.update({
      id: input.id,
      ...update,
      actorId: currentUser.id,
      historyId: createId(),
      historyComment: changeSummary(existing, update),
      historyDetails: changeDetails(existing, update),
      now: nowIso()
    });
  },

  moveItem(currentUser: User, id: string, status: string) {
    const existing = itemsRepository.findById(id);
    const nextStatus = requireValue(status, STATUSES, "Backlog");
    return itemsRepository.setStatus({
      id,
      status: nextStatus,
      previousStatus: existing?.status ?? "",
      actorId: currentUser.id,
      historyId: createId(),
      now: nowIso()
    });
  },

  requestArchiveItem(currentUser: User, id: string, comment: string) {
    return itemsRepository.requestArchive({
      id,
      actorId: currentUser.id,
      historyId: createId(),
      comment: validateComment(comment),
      now: nowIso()
    });
  },

  archiveItem(currentUser: User, id: string) {
    requireAdmin(currentUser);
    itemsRepository.archive({
      id,
      actorId: currentUser.id,
      historyId: createId(),
      now: nowIso()
    });
  },

  rejectArchiveRequest(currentUser: User, id: string) {
    requireAdmin(currentUser);
    return itemsRepository.rejectArchiveRequest({
      id,
      actorId: currentUser.id,
      historyId: createId(),
      now: nowIso()
    });
  },

  restoreItem(currentUser: User, id: string) {
    requireAdmin(currentUser);
    return itemsRepository.restore({
      id,
      actorId: currentUser.id,
      historyId: createId(),
      now: nowIso()
    });
  }
};
