import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  return (
    <main className="auth-shell">
      <LoginForm />
    </main>
  );
}
