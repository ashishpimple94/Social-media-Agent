"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JobResponse, listGenerations } from "../lib/api";

interface UseHistoryResult {
  history: JobResponse[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useHistory(userId?: string | null): UseHistoryResult {
  const request = useRef<AbortController | null>(null);
  const [result, setResult] = useState<{
    userId: string;
    history: JobResponse[];
    loading: boolean;
    error: string | null;
  } | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setResult((previous) => ({
      userId,
      history: previous?.userId === userId ? previous.history : [],
      loading: true,
      error: null,
    }));
    try {
      const data = await listGenerations(30, 0, false, controller.signal);
      if (!controller.signal.aborted) {
        setResult({ userId, history: data.items, loading: false, error: null });
      }
    } catch (err: unknown) {
      if (controller.signal.aborted) return;
      const error = err instanceof Error ? err.message : "Failed to load generations history.";
      setResult((previous) => previous?.userId === userId ? { ...previous, loading: false, error } : previous);
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
    return () => request.current?.abort();
  }, [refresh]);

  const current = result?.userId === userId ? result : null;
  return {
    history: current?.history ?? [],
    loading: current?.loading ?? Boolean(userId),
    error: current?.error ?? null,
    refresh,
  };
}
