"use client";

import { useOptimistic, useState, useTransition, type DragEvent } from "react";
import { moveItemAction } from "@/app/actions/items";
import { ItemCard } from "@/app/components/ItemCard";
import { statusLabel, type Dictionary } from "@/lib/i18n";
import { PRIORITIES, STATUSES, type KanbanItem, type Status, type User } from "@/lib/types";

const priorityRank = new Map(PRIORITIES.map((priority, index) => [priority, index]));

function sortByPriority(items: KanbanItem[]) {
  return [...items].sort((first, second) => {
    const priorityDifference = (priorityRank.get(second.priority) ?? 0) - (priorityRank.get(first.priority) ?? 0);

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    return first.title.localeCompare(second.title);
  });
}

export function KanbanBoard({
  currentUser,
  dictionary,
  items,
  users
}: {
  currentUser: User;
  dictionary: Dictionary;
  items: KanbanItem[];
  users: User[];
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetStatus, setDropTargetStatus] = useState<Status | null>(null);
  const [moveError, setMoveError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [optimisticItems, moveOptimisticItem] = useOptimistic(
    items,
    (currentItems: KanbanItem[], update: { id: string; status: Status }) =>
      currentItems.map((item) => (item.id === update.id ? { ...item, status: update.status } : item))
  );

  function handleDragStart(event: DragEvent<HTMLElement>, id: string) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
    setDraggingId(id);
    setMoveError("");
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, status: Status) {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain") || draggingId;
    const draggedItem = optimisticItems.find((item) => item.id === id);
    setDropTargetStatus(null);
    setDraggingId(null);

    if (!id || !draggedItem || draggedItem.status === status) {
      return;
    }

    startTransition(async () => {
      moveOptimisticItem({ id, status });
      const formData = new FormData();
      formData.set("id", id);
      formData.set("status", status);
      const result = await moveItemAction(undefined, formData);

      if (result?.error) {
        setMoveError(result.error);
      }
    });
  }

  return (
    <section className="board" aria-label="Kanban board">
      {moveError ? <p className="form-error board-error">{moveError}</p> : null}
      {STATUSES.map((status) => {
        const columnItems = sortByPriority(optimisticItems.filter((item) => item.status === status));
        return (
          <div
            className={`column column-${status.toLowerCase().replaceAll(" ", "-")}${
              dropTargetStatus === status ? " is-drop-target" : ""
            }`}
            key={status}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDropTargetStatus(status);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setDropTargetStatus(null);
              }
            }}
            onDrop={(event) => handleDrop(event, status)}
          >
            <div className="column-heading">
              <h2>{statusLabel(status, dictionary)}</h2>
              <span>{columnItems.length}</span>
            </div>
            <div className="card-stack">
              {columnItems.length ? (
                columnItems.map((item) => (
                  <ItemCard
                    currentUser={currentUser}
                    dictionary={dictionary}
                    dragging={draggingId === item.id}
                    item={item}
                    key={item.id}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDropTargetStatus(null);
                    }}
                    onDragStart={(event) => handleDragStart(event, item.id)}
                    users={users}
                  />
                ))
              ) : (
                <p className="empty-column">{isPending && dropTargetStatus === status ? "Moving..." : dictionary.noCards}</p>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
