import { useSyncExternalStore, type SetStateAction } from "react";
import { useLocation } from "react-router-dom";
import { AUTH_SESSION_CHANGED_EVENT, getActiveTenantId, getAuthUser } from "@/utils/auth";

// Keep only unsaved edits in this tab. Never persist form contents to browser storage.
const drafts = new Map<string, unknown>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

function resetDrafts() {
  drafts.clear();
  notify();
}

window.addEventListener(AUTH_SESSION_CHANGED_EVENT, resetDrafts);
window.addEventListener("storage", (event) => {
  if (!event.key || ["accessToken", "authUser", "activeTenantId"].includes(event.key))
    resetDrafts();
});

export function useDraft<T>(field: string, initial: T) {
  const { pathname } = useLocation();
  const userId = getAuthUser()?.id;
  const tenant = getActiveTenantId();
  const key = JSON.stringify([userId, tenant, pathname, field]);
  const read = () => (drafts.get(key) as T | undefined) ?? initial;
  const value = useSyncExternalStore(subscribe, read);

  const clear = () => {
    if (drafts.delete(key)) notify();
  };
  const update = (next: SetStateAction<T>) => {
    if (!userId || userId !== getAuthUser()?.id || tenant !== getActiveTenantId()) return;
    const result =
      typeof next === "function" ? (next as (previous: T) => T)(read()) : next;
    if (Object.is(result, initial)) return clear();
    drafts.set(key, result);
    notify();
  };
  return [value, update, clear] as const;
}
