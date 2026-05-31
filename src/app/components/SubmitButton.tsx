"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  className = "primary-button",
  disabled = false
}: {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} type="submit" disabled={pending || disabled}>
      {pending ? "Saving..." : children}
    </button>
  );
}
