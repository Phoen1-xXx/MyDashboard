"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  createUserAction,
  logoutAction,
  removeUserAction,
  toggleUserAction,
  updateProfileAction
} from "@/app/actions/auth";
import { restoreItemAction } from "@/app/actions/items";
import { AutoDismissMessage } from "@/app/components/AutoDismissMessage";
import { SubmitButton } from "@/app/components/SubmitButton";
import { priorityLabel, statusLabel, typeLabel, type Dictionary } from "@/lib/i18n";
import type { KanbanItem, User } from "@/lib/types";

type SettingsModalProps = {
  archivedItems: KanbanItem[];
  currentUser: User;
  dictionary: Dictionary;
  users: User[];
};

export function SettingsModal({ archivedItems, currentUser, dictionary, users }: SettingsModalProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"archives" | "profile" | "users">("profile");

  return (
    <>
      <button className="secondary-button" type="button" onClick={() => setOpen(true)}>
        {dictionary.settings}
      </button>
      {open ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setOpen(false)}>
          <section
            aria-modal="true"
            className="modal settings-modal"
            role="dialog"
            aria-labelledby="settings-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <h2 id="settings-title">{dictionary.settings}</h2>
              <button className="icon-button ghost-icon-button" type="button" onClick={() => setOpen(false)} title="Close">
                x
              </button>
            </div>

            <div className="settings-tabs" role="tablist" aria-label="Settings sections">
              <button
                aria-selected={tab === "profile"}
                className="settings-tab"
                role="tab"
                type="button"
                onClick={() => setTab("profile")}
              >
                {dictionary.profile}
              </button>
              {currentUser.role === "admin" ? (
                <>
                  <button
                    aria-selected={tab === "users"}
                    className="settings-tab"
                    role="tab"
                    type="button"
                    onClick={() => setTab("users")}
                  >
                    {dictionary.users}
                  </button>
                  <button
                    aria-selected={tab === "archives"}
                    className="settings-tab"
                    role="tab"
                    type="button"
                    onClick={() => setTab("archives")}
                  >
                    {dictionary.archivedCards}
                  </button>
                </>
              ) : null}
            </div>

            {tab === "profile" ? <ProfileSettings currentUser={currentUser} dictionary={dictionary} /> : null}
            {tab === "users" && currentUser.role === "admin" ? (
              <UsersSettings archivedItems={archivedItems} currentUser={currentUser} dictionary={dictionary} users={users} />
            ) : null}
            {tab === "archives" && currentUser.role === "admin" ? (
              <ArchivedCardsSettings archivedItems={archivedItems} dictionary={dictionary} />
            ) : null}
          </section>
        </div>
      ) : null}
    </>
  );
}

function ProfileSettings({ currentUser, dictionary }: { currentUser: User; dictionary: Dictionary }) {
  const [state, formAction] = useActionState(updateProfileAction, undefined);

  return (
    <div className="settings-section">
      <form action={formAction} className="edit-form">
        <div className="form-grid">
          <label>
            {dictionary.name}
            <input name="name" required defaultValue={currentUser.name} />
          </label>
          <label>
            {dictionary.email}
            <input name="email" type="email" required defaultValue={currentUser.email} />
          </label>
          <label>
            {dictionary.role}
            <input readOnly value={currentUser.role === "admin" ? dictionary.admin : dictionary.member} />
          </label>
          <label>
            {dictionary.status}
            <input readOnly value={currentUser.isActive ? dictionary.active : dictionary.disabled} />
          </label>
        </div>
        {state?.error ? (
          <AutoDismissMessage className="form-error" role="alert">
            {state.error}
          </AutoDismissMessage>
        ) : null}
        {state && !state.error ? (
          <AutoDismissMessage className="dashboard-success">Profile updated.</AutoDismissMessage>
        ) : null}
        <div className="settings-actions">
          <SubmitButton className="secondary-button">{dictionary.saveProfile}</SubmitButton>
        </div>
      </form>
      <form action={logoutAction}>
        <button className="ghost-button" type="submit">
          {dictionary.signOut}
        </button>
      </form>
    </div>
  );
}

function UsersSettings({ currentUser, dictionary, users }: SettingsModalProps) {
  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{dictionary.admin}</p>
          <h2>{dictionary.users}</h2>
        </div>
        <span className="user-count">{users.length}/5</span>
      </div>

      <div className="user-list">
        {users.map((user) => (
          <UserRow currentUserId={currentUser.id} dictionary={dictionary} user={user} key={user.id} />
        ))}
      </div>

      <section className="create-user-section" aria-labelledby="create-user-title">
        <h3 id="create-user-title">{dictionary.newUser}</h3>
        <CreateUserForm dictionary={dictionary} />
      </section>
    </div>
  );
}

function ArchivedCardsSettings({ archivedItems, dictionary }: { archivedItems: KanbanItem[]; dictionary: Dictionary }) {
  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{dictionary.admin}</p>
          <h2>{dictionary.archivedCards}</h2>
        </div>
        <span className="user-count">{archivedItems.length}</span>
      </div>

      {archivedItems.length ? (
        <div className="archived-list">
          {archivedItems.map((item) => (
            <ArchivedCardRow dictionary={dictionary} item={item} key={item.id} />
          ))}
        </div>
      ) : (
        <p className="empty-column">{dictionary.noCards}</p>
      )}
    </div>
  );
}

function ArchivedCardRow({ dictionary, item }: { dictionary: Dictionary; item: KanbanItem }) {
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [state, action] = useActionState(restoreItemAction, undefined);

  return (
    <article className="archived-row">
      <div>
        <strong>{item.title}</strong>
        <p>
          {typeLabel(item.type, dictionary)} · {priorityLabel(item.priority, dictionary)} · {statusLabel(item.status, dictionary)}
        </p>
        <p>
          {dictionary.archivedOn}: {item.archivedAt ? new Date(item.archivedAt).toLocaleString() : "-"}
        </p>
      </div>
      {confirmRestore ? (
        <form action={action} className="detail-actions">
          <input type="hidden" name="id" value={item.id} />
          <span className="confirm-copy">{dictionary.restoreConfirm}</span>
          <SubmitButton className="save-button">{dictionary.restore}</SubmitButton>
          <button className="ghost-button" type="button" onClick={() => setConfirmRestore(false)}>
            {dictionary.cancel}
          </button>
        </form>
      ) : (
        <button className="secondary-button" type="button" onClick={() => setConfirmRestore(true)}>
          {dictionary.restore}
        </button>
      )}
      {state?.error ? (
        <AutoDismissMessage className="form-error" role="alert">
          {state.error}
        </AutoDismissMessage>
      ) : null}
    </article>
  );
}

function UserRow({ currentUserId, dictionary, user }: { currentUserId: string; dictionary: Dictionary; user: User }) {
  const [toggleState, toggleAction] = useActionState(toggleUserAction, undefined);
  const [removeState, removeAction] = useActionState(removeUserAction, undefined);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const isSelf = currentUserId === user.id;

  return (
    <div className="user-row">
      <div>
        <strong>{user.name}</strong>
        <p>{user.email}</p>
      </div>
      <span className="role-pill">{user.role === "admin" ? dictionary.admin : dictionary.member}</span>
      <span className={user.isActive ? "status-pill active" : "status-pill disabled"}>
        {user.isActive ? dictionary.active : dictionary.disabled}
      </span>
      <form action={toggleAction}>
        <input type="hidden" name="id" value={user.id} />
        <input type="hidden" name="isActive" value={String(!user.isActive)} />
        <button className="ghost-button" type="submit" disabled={isSelf && user.isActive}>
          {user.isActive ? dictionary.disable : dictionary.enable}
        </button>
      </form>
      {confirmRemove ? (
        <form action={removeAction} className="remove-confirm">
          <input type="hidden" name="id" value={user.id} />
          <span>Remove account?</span>
          <SubmitButton className="danger-button">Confirm</SubmitButton>
          <button className="ghost-button" type="button" onClick={() => setConfirmRemove(false)}>
            {dictionary.cancel}
          </button>
        </form>
      ) : (
        <button className="danger-button" type="button" disabled={isSelf} onClick={() => setConfirmRemove(true)}>
          {dictionary.remove}
        </button>
      )}
      {toggleState?.error ? (
        <AutoDismissMessage className="user-row-error" role="alert">
          {toggleState.error}
        </AutoDismissMessage>
      ) : null}
      {removeState?.error ? (
        <AutoDismissMessage className="user-row-error" role="alert">
          {removeState.error}
        </AutoDismissMessage>
      ) : null}
    </div>
  );
}

export function CreateUserForm({ dictionary, onCreated }: { dictionary: Dictionary; onCreated?: () => void }) {
  const [state, formAction] = useActionState(createUserAction, undefined);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (state && !state.error) {
      onCreated?.();
    }
  }, [onCreated, state]);

  return (
    <form action={formAction} className="create-user-form">
      <div className="form-grid">
        <label>
          {dictionary.name}
          <input ref={nameInputRef} name="name" required placeholder="Team member" />
        </label>
        <label>
          {dictionary.email}
          <input name="email" type="email" required placeholder="member@example.com" />
        </label>
        <label>
          {dictionary.password}
          <input name="password" type="password" required minLength={8} />
        </label>
        <label>
          {dictionary.role}
          <select name="role" defaultValue="member">
            <option value="member">{dictionary.member}</option>
            <option value="admin">{dictionary.admin}</option>
          </select>
        </label>
      </div>

      {state?.error ? (
        <AutoDismissMessage className="form-error" role="alert">
          {state.error}
        </AutoDismissMessage>
      ) : null}
      {state && !state.error ? (
        <AutoDismissMessage className="dashboard-success">User added successfully.</AutoDismissMessage>
      ) : null}
      <SubmitButton className="secondary-button">{dictionary.createUser}</SubmitButton>
    </form>
  );
}
