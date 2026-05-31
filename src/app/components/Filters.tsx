"use client";

import Link from "next/link";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { priorityLabel, typeLabel, type Dictionary } from "@/lib/i18n";
import { ITEM_TYPES, PRIORITIES, type User } from "@/lib/types";

export function Filters({
  dictionary,
  users,
  defaults
}: {
  dictionary: Dictionary;
  users: User[];
  defaults: {
    query?: string;
    type?: string;
    priority?: string[];
    assigneeId?: string[];
  };
}) {
  const [selectedPriorities, setSelectedPriorities] = useState(defaults.priority ?? []);
  const [selectedAssignees, setSelectedAssignees] = useState(defaults.assigneeId ?? []);

  useEffect(() => {
    setSelectedPriorities(defaults.priority ?? []);
    setSelectedAssignees(defaults.assigneeId ?? []);
  }, [defaults.priority, defaults.assigneeId]);

  function toggleValue(values: string[], value: string, checked: boolean) {
    return checked ? [...values, value] : values.filter((current) => current !== value);
  }

  function clearSelections() {
    setSelectedPriorities([]);
    setSelectedAssignees([]);
  }

  return (
    <form className="filters">
      <label>
        {dictionary.search}
        <input name="query" defaultValue={defaults.query ?? ""} placeholder={dictionary.searchPlaceholder} />
      </label>
      <label>
        {dictionary.type}
        <select name="type" defaultValue={defaults.type ?? "All"}>
          <option value="All">{dictionary.all}</option>
          {ITEM_TYPES.map((type) => (
            <option key={type} value={type}>
              {typeLabel(type, dictionary)}
            </option>
          ))}
        </select>
      </label>
      <MultiSelectFilter
        label={dictionary.priority}
        summary={selectedPriorities.length ? selectedPriorities.map((priority) => priorityLabel(priority, dictionary)).join(", ") : dictionary.selectPriorities}
      >
        {PRIORITIES.map((priority) => (
          <label className="check-option" key={priority}>
            <input
              name="priority"
              type="checkbox"
              value={priority}
              checked={selectedPriorities.includes(priority)}
              onChange={(event) => setSelectedPriorities((current) => toggleValue(current, priority, event.target.checked))}
            />
            <span>{priorityLabel(priority, dictionary)}</span>
          </label>
        ))}
      </MultiSelectFilter>
      <MultiSelectFilter
        label={dictionary.assignee}
        summary={
          selectedAssignees.length
            ? selectedAssignees
                .map((id) => (id === "Unassigned" ? dictionary.unassigned : users.find((user) => user.id === id)?.name ?? id))
                .join(", ")
            : dictionary.selectAssignees
        }
      >
        <label className="check-option">
          <input
            name="assigneeId"
            type="checkbox"
            value="Unassigned"
            checked={selectedAssignees.includes("Unassigned")}
            onChange={(event) => setSelectedAssignees((current) => toggleValue(current, "Unassigned", event.target.checked))}
          />
          <span>{dictionary.unassigned}</span>
        </label>
        {users.map((user) => (
          <label className="check-option" key={user.id}>
            <input
              name="assigneeId"
              type="checkbox"
              value={user.id}
              checked={selectedAssignees.includes(user.id)}
              onChange={(event) => setSelectedAssignees((current) => toggleValue(current, user.id, event.target.checked))}
            />
            <span>{user.name}</span>
          </label>
        ))}
      </MultiSelectFilter>
      <button className="secondary-button" type="submit">
        {dictionary.apply}
      </button>
      <Link className="ghost-button" href="/" onClick={clearSelections}>
        {dictionary.reset}
      </Link>
    </form>
  );
}

function MultiSelectFilter({
  children,
  label,
  summary
}: {
  children: React.ReactNode;
  label: string;
  summary: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  return (
    <div className="filter-group" ref={rootRef}>
      <span className="filter-label">{label}</span>
      <details className="multi-select" open={open}>
        <summary onClick={(event) => {
          event.preventDefault();
          setOpen((current) => !current);
        }}>{summary}</summary>
        <div className="multi-select-menu">{children}</div>
      </details>
    </div>
  );
}
