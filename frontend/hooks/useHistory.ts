"use client";

import { useCallback, useEffect, useState } from "react";
import { JobResponse, listGenerations } from "../lib/api";

interface UseHistoryResult {
  history: JobResponse[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useHistory(userId?: string | null): UseHistoryResult {
  const [history, setHistory] = useState<JobResponse[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listGenerations(30, 0);
      setHistory(data.items);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to load generations history.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, userId]);

  return {
    history,
    loading,
    error,
    refresh,
  };
}
