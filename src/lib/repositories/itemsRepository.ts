import { getDb } from "@/lib/db";
import type { CardChange, CardChangeDetail, ItemFilters, KanbanItem } from "@/lib/types";

type ItemRow = Omit<KanbanItem, "history">;

function toItem(row: ItemRow): ItemRow {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    type: row.type,
    status: row.status,
    priority: row.priority,
    assigneeId: row.assigneeId,
    assigneeName: row.assigneeName,
    createdById: row.createdById,
    createdByName: row.createdByName,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    archivedAt: row.archivedAt,
    archiveRequestedAt: row.archiveRequestedAt,
    archiveRequestedById: row.archiveRequestedById,
    archiveRequestedByName: row.archiveRequestedByName,
    archiveRequestComment: row.archiveRequestComment
  };
}

type HistoryRow = Omit<CardChange, "details"> & { details: string | null };

function parseDetails(details: string | null): CardChangeDetail[] {
  if (!details) {
    return [];
  }

  try {
    const parsed = JSON.parse(details);
    return Array.isArray(parsed) ? (parsed as CardChangeDetail[]) : [];
  } catch {
    return [];
  }
}

function toHistory(row: HistoryRow): CardChange {
  return {
    id: row.id,
    itemId: row.itemId,
    actorId: row.actorId,
    actorName: row.actorName,
    action: row.action,
    comment: row.comment,
    details: parseDetails(row.details),
    createdAt: row.createdAt
  };
}

function whereClause(filters: ItemFilters = {}) {
  const clauses = ["items.archivedAt IS NULL"];
  const params: unknown[] = [];

  const query = filters.query?.trim();
  if (query) {
    clauses.push("(lower(items.title) LIKE lower(?) OR lower(items.description) LIKE lower(?))");
    params.push(`%${query}%`, `%${query}%`);
  }

  if (filters.type && filters.type !== "All") {
    clauses.push("items.type = ?");
    params.push(filters.type);
  }

  const selectedPriorities = filters.priorities?.filter((priority) => priority !== "All") ?? [];
  if (selectedPriorities.length) {
    clauses.push(`items.priority IN (${selectedPriorities.map(() => "?").join(", ")})`);
    params.push(...selectedPriorities);
  }

  const selectedFilterAssignees = filters.assigneeIds?.filter((id) => id !== "All") ?? [];
  if (selectedFilterAssignees.length) {
    const selectedAssignees = selectedFilterAssignees.filter((id) => id !== "Unassigned");
    const includeUnassigned = selectedFilterAssignees.includes("Unassigned");
    const assigneeClauses = [];

    if (selectedAssignees.length) {
      assigneeClauses.push(`items.assigneeId IN (${selectedAssignees.map(() => "?").join(", ")})`);
      params.push(...selectedAssignees);
    }

    if (includeUnassigned) {
      assigneeClauses.push("items.assigneeId IS NULL");
    }

    if (assigneeClauses.length) {
      clauses.push(`(${assigneeClauses.join(" OR ")})`);
    }
  }

  return { sql: clauses.join(" AND "), params };
}

const selectItemsSql = `
  SELECT
    items.id,
    items.title,
    items.description,
    items.type,
    items.status,
    items.priority,
    items.assigneeId,
    assignee.name as assigneeName,
    items.createdById,
    creator.name as createdByName,
    items.createdAt,
    items.updatedAt,
    items.archivedAt,
    items.archiveRequestedAt,
    items.archiveRequestedById,
    archiveRequester.name as archiveRequestedByName,
    items.archiveRequestComment
  FROM items
  JOIN users creator ON creator.id = items.createdById
  LEFT JOIN users assignee ON assignee.id = items.assigneeId
  LEFT JOIN users archiveRequester ON archiveRequester.id = items.archiveRequestedById
`;

function historyForItem(itemId: string) {
  const rows = getDb()
    .prepare(
      `SELECT
        item_history.id,
        item_history.itemId,
        item_history.actorId,
        users.name as actorName,
        item_history.action,
        item_history.comment,
        item_history.details,
        item_history.createdAt
       FROM item_history
       JOIN users ON users.id = item_history.actorId
       WHERE item_history.itemId = ?
       ORDER BY item_history.createdAt DESC, item_history.rowid DESC`
    )
    .all(itemId) as HistoryRow[];
  return rows.map(toHistory);
}

function withHistory(item: ItemRow | undefined) {
  return item ? ({ ...toItem(item), history: historyForItem(item.id) } satisfies KanbanItem) : undefined;
}

function insertHistory(input: {
  id: string;
  itemId: string;
  actorId: string;
  action: string;
  comment?: string | null;
  details?: CardChangeDetail[];
  now: string;
}) {
  getDb()
    .prepare(
      `INSERT INTO item_history (id, itemId, actorId, action, comment, details, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.id,
      input.itemId,
      input.actorId,
      input.action,
      input.comment ?? null,
      input.details?.length ? JSON.stringify(input.details) : null,
      input.now
    );
}

export const itemsRepository = {
  findAll(filters: ItemFilters = {}) {
    const where = whereClause(filters);
    const items = getDb()
      .prepare(`${selectItemsSql} WHERE ${where.sql} ORDER BY items.updatedAt DESC`)
      .all(...where.params) as ItemRow[];
    return items.map((item) => ({ ...toItem(item), history: historyForItem(item.id) }));
  },

  findArchived() {
    const items = getDb()
      .prepare(`${selectItemsSql} WHERE items.archivedAt IS NOT NULL ORDER BY items.archivedAt DESC, items.updatedAt DESC`)
      .all() as ItemRow[];
    return items.map((item) => ({ ...toItem(item), history: historyForItem(item.id) }));
  },

  findById(id: string) {
    const item = getDb().prepare(`${selectItemsSql} WHERE items.id = ?`).get(id) as ItemRow | undefined;
    return withHistory(item);
  },

  create(input: {
    id: string;
    title: string;
    description: string;
    type: string;
    status: string;
    priority: string;
    assigneeId: string | null;
    createdById: string;
    historyId: string;
    now: string;
  }) {
    getDb()
      .prepare(
        `INSERT INTO items
         (id, title, description, type, status, priority, assigneeId, createdById, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.id,
        input.title,
        input.description,
        input.type,
        input.status,
        input.priority,
        input.assigneeId,
        input.createdById,
        input.now,
        input.now
      );
    insertHistory({
      id: input.historyId,
      itemId: input.id,
      actorId: input.createdById,
      action: "Created card",
      now: input.now
    });
    return this.findById(input.id);
  },

  update(input: {
    id: string;
    title: string;
    description: string;
    type: string;
    status: string;
    priority: string;
    assigneeId: string | null;
    actorId: string;
    historyId: string;
    historyComment: string;
    historyDetails: CardChangeDetail[];
    now: string;
  }) {
    getDb()
      .prepare(
        `UPDATE items
         SET title = ?, description = ?, type = ?, status = ?, priority = ?, assigneeId = ?,
             archiveRequestedAt = NULL, archiveRequestedById = NULL, archiveRequestComment = NULL,
             updatedAt = ?
         WHERE id = ? AND archivedAt IS NULL`
      )
      .run(
        input.title,
        input.description,
        input.type,
        input.status,
        input.priority,
        input.assigneeId,
        input.now,
        input.id
      );
    insertHistory({
      id: input.historyId,
      itemId: input.id,
      actorId: input.actorId,
      action: "Updated card",
      comment: input.historyComment,
      details: input.historyDetails,
      now: input.now
    });
    return this.findById(input.id);
  },

  setStatus(input: {
    id: string;
    status: string;
    previousStatus: string;
    actorId: string;
    historyId: string;
    now: string;
  }) {
    getDb()
      .prepare(
        `UPDATE items
         SET status = ?, archiveRequestedAt = NULL, archiveRequestedById = NULL, archiveRequestComment = NULL, updatedAt = ?
         WHERE id = ? AND archivedAt IS NULL`
      )
      .run(input.status, input.now, input.id);
    insertHistory({
      id: input.historyId,
      itemId: input.id,
      actorId: input.actorId,
      action: "Moved card",
      comment: `Status changed to ${input.status}`,
      details: [{ field: "status", from: input.previousStatus, to: input.status }],
      now: input.now
    });
    return this.findById(input.id);
  },

  requestArchive(input: { id: string; actorId: string; historyId: string; comment: string; now: string }) {
    getDb()
      .prepare(
        `UPDATE items
         SET archiveRequestedAt = ?, archiveRequestedById = ?, archiveRequestComment = ?, updatedAt = ?
         WHERE id = ? AND archivedAt IS NULL`
      )
      .run(input.now, input.actorId, input.comment, input.now, input.id);
    insertHistory({
      id: input.historyId,
      itemId: input.id,
      actorId: input.actorId,
      action: "Requested archive",
      comment: input.comment,
      now: input.now
    });
    return this.findById(input.id);
  },

  rejectArchiveRequest(input: { id: string; actorId: string; historyId: string; now: string }) {
    const existing = this.findById(input.id);
    const nextStatus = existing?.status === "To Do" ? existing.status : "To Do";

    getDb()
      .prepare(
        `UPDATE items
         SET status = ?, archiveRequestedAt = NULL, archiveRequestedById = NULL, archiveRequestComment = NULL, updatedAt = ?
         WHERE id = ? AND archivedAt IS NULL`
      )
      .run(nextStatus, input.now, input.id);
    insertHistory({
      id: input.historyId,
      itemId: input.id,
      actorId: input.actorId,
      action: "Rejected archive request",
      comment: "Archive request rejected",
      details: existing?.status !== nextStatus ? [{ field: "status", from: existing?.status ?? null, to: nextStatus }] : [],
      now: input.now
    });
    return this.findById(input.id);
  },

  archive(input: { id: string; actorId: string; historyId: string; now: string }) {
    getDb()
      .prepare(
        `UPDATE items
         SET archivedAt = ?, archiveRequestedAt = NULL, archiveRequestedById = NULL, archiveRequestComment = NULL, updatedAt = ?
         WHERE id = ? AND archivedAt IS NULL`
      )
      .run(input.now, input.now, input.id);
    insertHistory({
      id: input.historyId,
      itemId: input.id,
      actorId: input.actorId,
      action: "Archived card",
      now: input.now
    });
  },

  restore(input: { id: string; actorId: string; historyId: string; now: string }) {
    getDb()
      .prepare(
        `UPDATE items
         SET archivedAt = NULL, updatedAt = ?
         WHERE id = ? AND archivedAt IS NOT NULL`
      )
      .run(input.now, input.id);
    insertHistory({
      id: input.historyId,
      itemId: input.id,
      actorId: input.actorId,
      action: "Restored card",
      comment: "Card restored from archive",
      now: input.now
    });
    return this.findById(input.id);
  }
};
