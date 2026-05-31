export const STATUSES = ["Backlog", "To Do", "In Progress", "Review", "Done"] as const;
export const PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;
export const ITEM_TYPES = ["Task", "Bug"] as const;
export const ROLES = ["admin", "member"] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type ItemType = (typeof ITEM_TYPES)[number];
export type Role = (typeof ROLES)[number];

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CardChange = {
  id: string;
  itemId: string;
  actorId: string;
  actorName: string;
  action: string;
  comment: string | null;
  details: CardChangeDetail[];
  createdAt: string;
};

export type CardChangeDetail = {
  field: string;
  from: string | null;
  to: string | null;
};

export type KanbanItem = {
  id: string;
  title: string;
  description: string;
  type: ItemType;
  status: Status;
  priority: Priority;
  assigneeId: string | null;
  assigneeName: string | null;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  archiveRequestedAt: string | null;
  archiveRequestedById: string | null;
  archiveRequestedByName: string | null;
  archiveRequestComment: string | null;
  history: CardChange[];
};

export type ItemFilters = {
  query?: string;
  type?: ItemType | "All";
  priorities?: Array<Priority | "All">;
  assigneeIds?: string[];
};
