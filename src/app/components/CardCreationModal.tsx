"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createItemAction } from "@/app/actions/items";
import { SubmitButton } from "@/app/components/SubmitButton";
import { priorityLabel, statusLabel, typeLabel, type Dictionary } from "@/lib/i18n";
import { ITEM_TYPES, PRIORITIES, STATUSES, type User } from "@/lib/types";
import styles from "./CardCreationModal.module.css";

type CardCreationModalProps = {
  dictionary: Dictionary;
  users: User[];
  triggerClassName?: string;
  triggerLabel?: string;
};

type CardCreationFieldsProps = {
  dictionary: Dictionary;
  users: User[];
  onCreated: () => void;
};

export function CardCreationModal({ dictionary, users, triggerClassName, triggerLabel = "New card" }: CardCreationModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [formKey, setFormKey] = useState(0);
  const triggerClasses = [styles.trigger, triggerClassName].filter(Boolean).join(" ");

  function openModal() {
    dialogRef.current?.showModal();
  }

  function closeModal() {
    dialogRef.current?.close();
    setFormKey((key) => key + 1);
  }

  function handleCreated() {
    dialogRef.current?.close();
    setFormKey((key) => key + 1);
  }

  return (
    <>
      <button className={triggerClasses} type="button" onClick={openModal}>
        <span aria-hidden="true">+</span>
        {triggerLabel}
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label={triggerLabel}
        onCancel={closeModal}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeModal();
          }
        }}
      >
        <div className={styles.surface}>
          <div className={styles.header}>
            <button className={styles.closeButton} type="button" onClick={closeModal} aria-label="Close">
              x
            </button>
          </div>

          <CardCreationFields dictionary={dictionary} key={formKey} users={users} onCreated={handleCreated} />
        </div>
      </dialog>
    </>
  );
}

function CardCreationFields({ dictionary, users, onCreated }: CardCreationFieldsProps) {
  const [state, formAction] = useActionState(createItemAction, undefined);
  const [selectedStatus, setSelectedStatus] = useState("Backlog");
  const [selectedType, setSelectedType] = useState("Task");
  const formRef = useRef<HTMLFormElement>(null);

  const classToken = (value: string) => value.toLowerCase().replaceAll(" ", "-");

  useEffect(() => {
    if (state?.error === "") {
      formRef.current?.reset();
      onCreated();
    }
  }, [onCreated, state]);

  return (
    <form ref={formRef} action={formAction} className={styles.form}>
      <label>
        {dictionary.title}
        <input name="title" required maxLength={120} placeholder={dictionary.titlePlaceholder} autoFocus />
      </label>

      <label>
        {dictionary.description}
        <textarea name="description" rows={4} placeholder={dictionary.descriptionPlaceholder} />
      </label>

      <div className={styles.formGrid}>
        <label>
          {dictionary.type}
          <select
            className={`${styles.typeSelect} ${styles[`type${selectedType}`]}`}
            name="type"
            value={selectedType}
            onChange={(event) => setSelectedType(event.target.value)}
          >
            {ITEM_TYPES.map((type) => (
              <option key={type} value={type}>
                {typeLabel(type, dictionary)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {dictionary.status}
          <select
            className={`${styles.statusSelect} ${styles[`status${classToken(selectedStatus).replaceAll("-", "")}`]}`}
            name="status"
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {statusLabel(status, dictionary)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {dictionary.priority}
          <select name="priority" defaultValue="Medium">
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priorityLabel(priority, dictionary)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {dictionary.assignee}
          <select name="assigneeId" defaultValue="">
            <option value="">{dictionary.unassigned}</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {state?.error ? <p className={styles.formError}>{state.error}</p> : null}

      <div className={styles.actions}>
        <SubmitButton className="save-button">{dictionary.create}</SubmitButton>
      </div>
    </form>
  );
}
