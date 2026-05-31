"use client";

import { useEffect, useMemo, useState } from "react";

export function AutoDismissMessage({
  children,
  className,
  role = "status"
}: {
  children: React.ReactNode;
  className?: string;
  role?: "alert" | "status";
}) {
  const [visible, setVisible] = useState(Boolean(children));
  const text = useMemo(() => String(children ?? ""), [children]);
  const timeout = text.trim().split(/\s+/).filter(Boolean).length > 7 ? 8000 : 4000;

  useEffect(() => {
    setVisible(Boolean(children));

    if (!children) {
      return;
    }

    const timer = window.setTimeout(() => setVisible(false), timeout);
    return () => window.clearTimeout(timer);
  }, [children, timeout]);

  if (!children || !visible) {
    return null;
  }

  return (
    <p className={className} role={role}>
      {children}
    </p>
  );
}
