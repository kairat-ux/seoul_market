"use client";

import { useEffect, useRef, useState } from "react";
import { clearDraft, loadDraft, saveDraft } from "./draft-storage";
import { mergeRestoredContact, type ContactDefaults, type ContactDraft, type DraftItem } from "./types";

interface DraftOptions {
  /** Items to start with (e.g. "repeat order"); they win over a saved draft. */
  initialItems: readonly DraftItem[] | null;
  defaults: ContactDefaults;
}

/**
 * Checkout state that survives reloads and the login detour. Restores once on mount, then saves on
 * every change. See mergeRestoredContact for how account details and the draft combine.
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
    setContact(mergeRestoredContact(defaults, draft.contact));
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
