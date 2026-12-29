"use client";

import { useEffect } from "react";
import { markNotificationsRead } from "@/actions/social";

/** Marca todo como leído recién cuando la lista ya se mostró. */
export function MarkRead() {
  useEffect(() => {
    markNotificationsRead().catch(() => {});
  }, []);
  return null;
}
