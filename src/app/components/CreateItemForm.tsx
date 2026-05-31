"use client";

import { CardCreationModal } from "@/app/components/CardCreationModal";
import type { Dictionary } from "@/lib/i18n";
import type { User } from "@/lib/types";

type CreateItemFormProps = {
  dictionary: Dictionary;
  users: User[];
  triggerClassName?: string;
  triggerLabel?: string;
};

export function CreateItemForm({ dictionary, users, triggerClassName, triggerLabel = "New card" }: CreateItemFormProps) {
  return <CardCreationModal dictionary={dictionary} users={users} triggerClassName={triggerClassName} triggerLabel={triggerLabel} />;
}
