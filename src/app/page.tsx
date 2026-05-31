import { cookies } from "next/headers";
import { SettingsModal } from "@/app/components/AdminUsers";
import { CreateItemForm } from "@/app/components/CreateItemForm";
import { Filters } from "@/app/components/Filters";
import { KanbanBoard } from "@/app/components/KanbanBoard";
import { LanguageSwitcher } from "@/app/components/LanguageSwitcher";
import { requireCurrentUser } from "@/lib/currentUser";
import { isLocale, translations } from "@/lib/i18n";
import { authService } from "@/lib/services/authService";
import { kanbanService } from "@/lib/services/kanbanService";
import type { ItemFilters } from "@/lib/types";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function multi(value: string | string[] | undefined) {
  if (!value) {
    return [];
  }
  return (Array.isArray(value) ? value : [value]).filter(Boolean);
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const currentUser = await requireCurrentUser();
  const cookieStore = await cookies();
  const localeValue = cookieStore.get("kanban_locale")?.value;
  const locale = isLocale(localeValue) ? localeValue : "en";
  const dictionary = translations[locale];
  const params = await searchParams;
  const users = authService.listAssignableUsers();
  const filters: ItemFilters = {
    query: single(params.query),
    type: single(params.type) as ItemFilters["type"],
    priorities: multi(params.priority) as ItemFilters["priorities"],
    assigneeIds: multi(params.assigneeId)
  };
  const items = kanbanService.listItems(filters);
  const allUsers = currentUser.role === "admin" ? authService.listUsers(currentUser) : [];
  const archivedItems = currentUser.role === "admin" ? kanbanService.listArchivedItems(currentUser) : [];

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <h1>MyDashboard</h1>
        </div>
        <div className="topbar-actions">
          <CreateItemForm dictionary={dictionary} users={users} triggerClassName="primary-button" triggerLabel={dictionary.newCard} />
          <span className="signed-in">{currentUser.name}</span>
          <LanguageSwitcher label={dictionary.language} locale={locale} />
          <SettingsModal archivedItems={archivedItems} currentUser={currentUser} dictionary={dictionary} users={allUsers} />
        </div>
      </header>

      <section className="workspace">
        <div className="main-column">
          <Filters
            dictionary={dictionary}
            users={users}
            defaults={{
              query: single(params.query),
              type: single(params.type),
              priority: multi(params.priority),
              assigneeId: multi(params.assigneeId)
            }}
          />
          <KanbanBoard currentUser={currentUser} dictionary={dictionary} items={items} users={users} />
        </div>
      </section>
    </main>
  );
}
