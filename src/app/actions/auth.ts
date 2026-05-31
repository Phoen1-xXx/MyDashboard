"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE, requireCurrentUser } from "@/lib/currentUser";
import { authService } from "@/lib/services/authService";
import type { Role } from "@/lib/types";

function formString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "");
}

export async function loginAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const result = await authService.login(formString(formData, "email"), formString(formData, "password"));
    const store = await cookies();
    store.set(SESSION_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      expires: new Date(result.expiresAt),
      path: "/"
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to sign in." };
  }

  redirect("/");
}

export async function logoutAction() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    authService.logout(token);
  }
  store.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function createUserAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    authService.createUser(currentUser, {
      email: formString(formData, "email"),
      name: formString(formData, "name"),
      password: formString(formData, "password"),
      role: formString(formData, "role") as Role
    });
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to create user." };
  }
}

export async function updateProfileAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    authService.updateProfile(currentUser, {
      email: formString(formData, "email"),
      name: formString(formData, "name")
    });
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to update profile." };
  }
}

export async function toggleUserAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    authService.setUserActive(
      currentUser,
      formString(formData, "id"),
      formString(formData, "isActive") === "true"
    );
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to update user." };
  }
}

export async function removeUserAction(_state: { error?: string } | undefined, formData: FormData) {
  try {
    const currentUser = await requireCurrentUser();
    authService.removeUser(currentUser, formString(formData, "id"));
    revalidatePath("/");
    return { error: "" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to remove user." };
  }
}
