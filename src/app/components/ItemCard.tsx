"use client";

import { useActionState, useEffect, useMemo, useState, type DragEventHandler } from "react";
import {
  archiveItemAction,
  rejectArchiveRequestAction,
  requestArchiveItemAction,
  updateItemAction
} from "@/app/actions/items";
import { AutoDismissMessage } from "@/app/components/AutoDismissMessage";
import { SubmitButton } from "@/app/components/SubmitButton";
import { priorityLabel, statusLabel, typeLabel, type Dictionary } from "@/lib/i18n";
import { ITEM_TYPES, PRIORITIES, STATUSES, type KanbanItem, type User } from "@/lib/types";

const classToken = (value: string) => value.toLowerCase().replaceAll(" ", "-");

export function ItemCard({
  currentUser,
  dictionary,
  dragging = false,
  item,
  onDragEnd,
  onDragStart,
  users
}: {
  currentUser: User;
  dictionary: Dictionary;
  dragging?: boolean;
  item: KanbanItem;
  onDragEnd?: DragEventHandler<HTMLElement>;
  onDragStart?: DragEventHandler<HTMLElement>;
  users: User[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <article
        className={`card priority-${item.priority.toLowerCase()}${dragging ? " is-dragging" : ""}`}
        draggable
        onDragEnd={onDragEnd}
        onDragStart={onDragStart}
        role="button"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <div className="card-topline">
          <span className={`type-pill type-${classToken(item.type)}`}>{typeLabel(item.type, dictionary)}</span>
          <span className="severity-row">
            {item.archiveRequestComment ? (
              <span className="archive-bell" aria-label={dictionary.archiveRequest} title={dictionary.archiveRequest}>
                🔔
              </span>
            ) : null}
            <span className="priority-pill">{priorityLabel(item.priority, dictionary)}</span>
          </span>
        </div>
        <h3>{item.title}</h3>
      </article>

      {open ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setOpen(false)}>
          <section
            aria-modal="true"
            className="modal card-detail-modal"
            role="dialog"
            aria-labelledby={`card-${item.id}-title`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h2 id={`card-${item.id}-title`}>{item.title}</h2>
              </div>
              <button className="icon-button ghost-icon-button" type="button" onClick={() => setOpen(false)} title="Close">
                x
              </button>
            </div>
            <CardDetail currentUser={currentUser} dictionary={dictionary} item={item} onSaved={() => setOpen(false)} users={users} />
          </section>
        </div>
      ) : null}
    </>
  );
}

function CardDetail({
  currentUser,
  dictionary,
  item,
  onSaved,
  users
}: {
  currentUser: User;
  dictionary: Dictionary;
  item: KanbanItem;
  onSaved: () => void;
  users: User[];
}) {
  const initialValues = useMemo(
    () => ({
      title: item.title,
      description: item.description,
      type: item.type,
      status: item.status,
      priority: item.priority,
      assigneeId: item.assigneeId ?? ""
    }),
    [item]
  );
  const [values, setValues] = useState(initialValues);
  const [archiveComment, setArchiveComment] = useState(item.archiveRequestComment ?? "");
  const [archiveRequestOpen, setArchiveRequestOpen] = useState(false);
  const [archiveRequestSubmitted, setArchiveRequestSubmitted] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [archiveRequestState, requestArchiveAction] = useActionState(requestArchiveItemAction, undefined);
  const [rejectArchiveState, rejectArchiveAction] = useActionState(rejectArchiveRequestAction, undefined);
  const [updateState, updateAction] = useActionState(updateItemAction, undefined);
  const [archiveState, archiveAction] = useActionState(archiveItemAction, undefined);
  const editFormId = `card-edit-${item.id}`;

  const hasChanges =
    values.title !== initialValues.title ||
    values.description !== initialValues.description ||
    values.type !== initialValues.type ||
    values.status !== initialValues.status ||
    values.priority !== initialValues.priority ||
    values.assigneeId !== initialValues.assigneeId;
  const archiveRequestChanged = archiveComment.trim() !== "" && archiveComment.trim() !== (item.archiveRequestComment ?? "").trim();

  function updateValue(field: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  useEffect(() => {
    if (updateState && !updateState.error) {
      onSaved();
    }
  }, [onSaved, updateState]);

  return (
    <div className="card-detail">
      <form action={updateAction} className="card-detail-grid" id={editFormId}>
        <input type="hidden" name="id" value={item.id} />
        <section className="card-copy-fields">
          <label className="title-field">
            {dictionary.title}
            <input
              className="card-title-input"
              name="title"
              value={values.title}
              required
              maxLength={120}
              onChange={(event) => updateValue("title", event.target.value)}
            />
          </label>
          <label>
            {dictionary.description}
            <textarea
              name="description"
              value={values.description}
              rows={9}
              onChange={(event) => updateValue("description", event.target.value)}
            />
          </label>
        </section>

        <section className="card-info-fields">
          <label>
            {dictionary.type}
            <select
              className={`type-select type-${classToken(values.type)}`}
              name="type"
              value={values.type}
              onChange={(event) => updateValue("type", event.target.value)}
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
              className={`status-select status-${classToken(values.status)}`}
              name="status"
              value={values.status}
              onChange={(event) => updateValue("status", event.target.value)}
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
            <select name="priority" value={values.priority} onChange={(event) => updateValue("priority", event.target.value)}>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priorityLabel(priority, dictionary)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {dictionary.assigned}
            <select
              name="assigneeId"
              value={values.assigneeId}
              onChange={(event) => updateValue("assigneeId", event.target.value)}
            >
              <option value="">{dictionary.unassigned}</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
          <div className="readonly-info">
            <span>{dictionary.createdBy}</span>
            <strong>{item.createdByName}</strong>
          </div>
        </section>

        {updateState?.error ? (
          <AutoDismissMessage className="form-error card-detail-wide" role="alert">
            {updateState.error}
          </AutoDismissMessage>
        ) : null}
      </form>

      {currentUser.role === "admin" && item.archiveRequestComment ? (
        <section className="archive-request">
          <h3>{dictionary.archiveRequest}</h3>
          <p>
            {item.archiveRequestedByName ?? "A member"} requested archive: {item.archiveRequestComment}
          </p>
          <form action={rejectArchiveAction} className="detail-actions">
            <input type="hidden" name="id" value={item.id} />
            <SubmitButton className="ghost-button">{dictionary.rejectArchiveRequest}</SubmitButton>
            {rejectArchiveState?.error ? (
              <AutoDismissMessage className="form-error" role="alert">
                {rejectArchiveState.error}
              </AutoDismissMessage>
            ) : null}
          </form>
        </section>
      ) : null}

      <section className="history-panel">
        <button className="secondary-button" type="button" onClick={() => setHistoryOpen((current) => !current)}>
          {dictionary.history}
        </button>
        {historyOpen ? (
          item.history.length ? (
            <ol className="history-list">
              {item.history.map((entry) => (
                <HistoryEntry dictionary={dictionary} entry={entry} key={entry.id} />
              ))}
            </ol>
          ) : (
            <p className="empty-column">{dictionary.noHistory}</p>
          )
        ) : null}
      </section>

      <div className="card-detail-footer">
        <div className="archive-actions">
          {currentUser.role === "admin" ? (
            confirmArchive ? (
              <form action={archiveAction} className="detail-actions">
                <input type="hidden" name="id" value={item.id} />
                <span className="confirm-copy">{dictionary.archiveConfirm}</span>
                <SubmitButton className="danger-button">{dictionary.confirmArchive}</SubmitButton>
                <button className="ghost-button" type="button" onClick={() => setConfirmArchive(false)}>
                  {dictionary.cancel}
                </button>
                {archiveState?.error ? (
                  <AutoDismissMessage className="form-error" role="alert">
                    {archiveState.error}
                  </AutoDismissMessage>
                ) : null}
              </form>
            ) : (
              <button className="danger-button" type="button" onClick={() => setConfirmArchive(true)}>
                {dictionary.archive}
              </button>
            )
          ) : (
            <div className="member-archive-request">
              {archiveRequestOpen ? (
                <form action={requestArchiveAction} className="archive-request-form" onSubmit={() => setArchiveRequestSubmitted(true)}>
                  <input type="hidden" name="id" value={item.id} />
                  <label>
                    {dictionary.archiveRequestComment}
                    <textarea
                      name="archiveRequestComment"
                      required
                      maxLength={500}
                      rows={3}
                      value={archiveComment}
                      onChange={(event) => {
                        setArchiveComment(event.target.value);
                        setArchiveRequestSubmitted(false);
                      }}
                    />
                  </label>
                  {archiveRequestState?.error ? (
                    <AutoDismissMessage className="form-error" role="alert">
                      {archiveRequestState.error}
                    </AutoDismissMessage>
                  ) : null}
                  {archiveRequestSubmitted && archiveRequestState && !archiveRequestState.error ? (
                    <AutoDismissMessage className="dashboard-success">{dictionary.archiveRequestSent}</AutoDismissMessage>
                  ) : null}
                  <div className="detail-actions">
                    <SubmitButton className="secondary-button" disabled={!archiveRequestChanged}>
                      {dictionary.send}
                    </SubmitButton>
                    <button className="ghost-button" type="button" onClick={() => setArchiveRequestOpen(false)}>
                      {dictionary.cancel}
                    </button>
                  </div>
                </form>
              ) : (
                <button className="danger-button" type="button" onClick={() => {
                  setArchiveRequestSubmitted(false);
                  setArchiveRequestOpen(true);
                }}>
                  {dictionary.archive}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="detail-actions save-actions">
          {hasChanges ? (
            <button className="ghost-button" type="button" onClick={() => setValues(initialValues)}>
              {dictionary.reset}
            </button>
          ) : null}
          <button className="save-button" disabled={!hasChanges} form={editFormId} type="submit">
            {dictionary.saveChanges}
          </button>
        </div>
      </div>
    </div>
  );
}

function HistoryEntry({ dictionary, entry }: { dictionary: Dictionary; entry: KanbanItem["history"][number] }) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <li>
      <div className="history-row">
        <div>
          <strong>{entry.action}</strong>
          <span>
            {entry.actorName} - {new Date(entry.createdAt).toLocaleString()}
          </span>
        </div>
        {entry.details.length ? (
          <button className="ghost-button compact-button" type="button" onClick={() => setDetailsOpen((current) => !current)}>
            {dictionary.details}
          </button>
        ) : null}
      </div>
      {entry.comment ? <p>{entry.comment}</p> : null}
      {detailsOpen ? (
        <dl className="history-details">
          {entry.details.map((detail) => (
            <div key={detail.field}>
              <dt>{detail.field}</dt>
              <dd>
                <span>{dictionary.from}: {detail.from || dictionary.unassigned}</span>
                <span>{dictionary.to}: {detail.to || dictionary.unassigned}</span>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </li>
  );
}
