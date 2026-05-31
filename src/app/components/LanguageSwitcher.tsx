"use client";

import { useRouter } from "next/navigation";
import { type Locale } from "@/lib/i18n";

export function LanguageSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter();

  function changeLocale(nextLocale: Locale) {
    document.cookie = `kanban_locale=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
  }

  return (
    <label className="language-switcher" title={label}>
      <select aria-label={label} value={locale} onChange={(event) => changeLocale(event.target.value as Locale)}>
        <option value="en">English</option>
        <option value="ka">ქართული</option>
      </select>
    </label>
  );
}
