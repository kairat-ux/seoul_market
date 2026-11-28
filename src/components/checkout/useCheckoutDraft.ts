"use client";

import { useEffect, useRef, useState } from "react";
import { clearDraft, loadDraft, saveDraft } from "./draft-storage";
import type { ContactDraft, DraftItem } from "./types";

interface DraftOptions {
  /** Items to start with (e.g. "repeat order"); they win over a saved draft. */
  initialItems: readonly DraftItem[] | null;
  defaults: { name: string; phone: string; city: string };
}

/**
 * Checkout state that survives reloads and the login detour. Restores once on mount, then saves on
 * every change. Account details (name, phone) win over stale draft values when they exist.
 */
export function useCheckoutDraft({ initialItems, defaults }: DraftOptions) {
  const [items, setItems] = useState<readonly DraftItem[]>(initialItems ?? []);
  const [contact, setContact] = useState<ContactDraft>({ ...defaults, comment: "" });
  const [isRestored, setIsRestored] = useState(false);
  const isLoaded = useRef(false);

  useEffect(() => {
    if (isLoaded.current) return;
    isLoaded.current = true;
    const draft = loadDraft();
    if (!draft) return;
    // Restoring from browser storage after hydration is the intended use of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setContact({
      name: defaults.name || draft.contact.name,
      phone: defaults.phone || draft.contact.phone,
      city: draft.contact.city || defaults.city,
      comment: draft.contact.comment,
    });
    if (!initialItems && draft.items.length > 0) {
      setItems(draft.items);
      setIsRestored(true);
    }
  }, [defaults, initialItems]);

  useEffect(() => {
    if (!isLoaded.current) return;
    saveDraft({ items: [...items], contact });
  }, [items, contact]);

  function reset() {
    clearDraft();
    setItems([]);
    setIsRestored(false);
  }

  return { items, setItems, contact, setContact, isRestored, reset };
}
