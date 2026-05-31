"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "@/lib/currentUser";
import { kanbanService } from "@/lib/services/kanbanService";

function formString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "");
}

function formOptionalString(formData: FormData, key: string) {
  const value = formData.get(key);
  return value ? String(value) : null;
}

export async function createItemAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    kanbanService.createItem(currentUser, {
      title: formString(formData, "title"),
      description: formString(formData, "description"),
      type: formString(formData, "type"),
      status: formString(formData, "status"),
      priority: formString(formData, "priority"),
      assigneeId: formOptionalString(formData, "assigneeId")
    });
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to create item." };
  }
}

export async function updateItemAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    kanbanService.updateItem(currentUser, {
      id: formString(formData, "id"),
      title: formString(formData, "title"),
      description: formString(formData, "description"),
      type: formString(formData, "type"),
      status: formString(formData, "status"),
      priority: formString(formData, "priority"),
      assigneeId: formOptionalString(formData, "assigneeId")
    });
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to update item." };
  }
}

export async function updateItemDirectAction(formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    kanbanService.updateItem(currentUser, {
      id: formString(formData, "id"),
      title: formString(formData, "title"),
      description: formString(formData, "description"),
      type: formString(formData, "type"),
      status: formString(formData, "status"),
      priority: formString(formData, "priority"),
      assigneeId: formOptionalString(formData, "assigneeId")
    });
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to update item." };
  }
}

export async function moveItemAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    kanbanService.moveItem(currentUser, formString(formData, "id"), formString(formData, "status"));
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to move item." };
  }
}

export async function archiveItemAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    kanbanService.archiveItem(currentUser, formString(formData, "id"));
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to archive item." };
  }
}

export async function requestArchiveItemAction(
  _state: { error?: string } | undefined,
  formData: FormData
) {
  try {
    const currentUser = await requireCurrentUser();
    kanbanService.requestArchiveItem(
      currentUser,
      formString(formData, "id"),
      formString(formData, "archiveRequestComment")
    );
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to request archive." };
  }
}

export async function rejectArchiveRequestAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    kanbanService.rejectArchiveRequest(currentUser, formString(formData, "id"));
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to reject archive request." };
  }
}

export async function restoreItemAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    kanbanService.restoreItem(currentUser, formString(formData, "id"));
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to restore item." };
  }
}
