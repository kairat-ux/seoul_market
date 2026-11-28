"use client";

import { useEffect } from "react";
import { clearDraft } from "./draft-storage";

/** Rendered on the "order created" page: the saved checkout draft has been turned into an order. */
export function ClearCheckoutDraft() {
  useEffect(() => clearDraft(), []);
  return null;
}
