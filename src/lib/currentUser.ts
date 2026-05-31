import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authService } from "@/lib/services/authService";

export const SESSION_COOKIE = "kanban_session";

export async function getCurrentUser() {
  const store = await cookies();
  return authService.getUserBySessionToken(store.get(SESSION_COOKIE)?.value);
}

export async function requireCurrentUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
