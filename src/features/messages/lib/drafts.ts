"use client";

import { useEffect, useRef, useState } from "react";

export type ComposerDraft = {
  id: string;
  workspaceId: string;
  label: string;
  href: string;
  body: string;
  updatedAt: number;
};

const STORAGE_KEY = "syncio.composer-drafts";
const DRAFTS_EVENT = "syncio-drafts";

function isDraft(value: unknown): value is ComposerDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Partial<ComposerDraft>;
  return (
    typeof draft.id === "string" &&
    typeof draft.workspaceId === "string" &&
    typeof draft.label === "string" &&
    typeof draft.href === "string" &&
    typeof draft.body === "string" &&
    typeof draft.updatedAt === "number"
  );
}

function readAll(): ComposerDraft[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isDraft);
  } catch {
    return [];
  }
}

function writeAll(drafts: ComposerDraft[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
  window.dispatchEvent(new Event(DRAFTS_EVENT));
}

export function plainTextFromHtml(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6])>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function listDrafts(workspaceId: string) {
  return readAll()
    .filter(
      (draft) =>
        draft.workspaceId === workspaceId &&
        plainTextFromHtml(draft.body).length > 0,
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getDraft(id: string) {
  return readAll().find((draft) => draft.id === id) ?? null;
}

export function saveDraft(draft: Omit<ComposerDraft, "updatedAt">) {
  const rest = readAll().filter((item) => item.id !== draft.id);
  if (plainTextFromHtml(draft.body).length === 0) {
    writeAll(rest);
    return;
  }
  writeAll([...rest, { ...draft, updatedAt: Date.now() }]);
}

export function removeDraft(id: string) {
  writeAll(readAll().filter((draft) => draft.id !== id));
}

export function useDrafts(workspaceId: string) {
  const [drafts, setDrafts] = useState<ComposerDraft[]>([]);

  useEffect(() => {
    const sync = () => setDrafts(listDrafts(workspaceId));
    sync();
    window.addEventListener(DRAFTS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DRAFTS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [workspaceId]);

  return drafts;
}

type DraftTarget = {
  id: string;
  workspaceId: string;
  label: string;
  href: string;
};

export function useComposerDraft(target: DraftTarget) {
  const targetRef = useRef(target);
  targetRef.current = target;
  const timerRef = useRef<number | null>(null);
  const pendingRef = useRef<{ body: string; isEmpty: boolean } | null>(null);
  const [initialHtml, setInitialHtml] = useState<string | undefined>();
  const [loadedId, setLoadedId] = useState<string | null>(null);

  const flush = (body: string, isEmpty: boolean) => {
    const current = targetRef.current;
    if (isEmpty || plainTextFromHtml(body).length === 0) {
      removeDraft(current.id);
      return;
    }
    saveDraft({ ...current, body });
  };

  useEffect(() => {
    setInitialHtml(getDraft(target.id)?.body);
    setLoadedId(target.id);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (pendingRef.current) {
        const pending = pendingRef.current;
        pendingRef.current = null;
        flush(pending.body, pending.isEmpty);
      }
    };
  }, [target.id]);

  const onChange = ({ body, isEmpty }: { body: string; isEmpty: boolean }) => {
    if (isEmpty || plainTextFromHtml(body).length === 0) {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      pendingRef.current = null;
      flush(body, true);
      return;
    }

    pendingRef.current = { body, isEmpty };
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      pendingRef.current = null;
      flush(body, false);
    }, 250);
  };

  return {
    ready: loadedId === target.id,
    initialHtml,
    onChange,
  };
}
