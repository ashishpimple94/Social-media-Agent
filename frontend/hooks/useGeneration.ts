"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createGeneration,
  getGeneration,
  GenerationRequest,
  JobResponse,
} from "../lib/api";

interface UseGenerationResult {
  job: JobResponse | null;
  error: string | null;
  busy: boolean;
  generate: (params: GenerationRequest) => Promise<void>;
  selectJob: (job: JobResponse) => void;
}

const MAX_POLL_DURATION_MS = 3 * 60 * 1000; // 3 minutes

export function useGeneration(onCompleted?: () => void): UseGenerationResult {
  const [job, setJob] = useState<JobResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollStartRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  const clearPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearPolling();
    };
  }, [clearPolling]);

  const selectJob = useCallback(
    (selectedJob: JobResponse) => {
      clearPolling();
      setBusy(false);
      setError(null);
      setJob(selectedJob);
    },
    [clearPolling]
  );

  const generate = useCallback(
    async (params: GenerationRequest) => {
      clearPolling();
      setError(null);
      setBusy(true);

      try {
        const initialJob = await createGeneration(params);
        if (!isMountedRef.current) return;

        setJob(initialJob);

        // Instant completion (e.g., deterministic cache hit)
        if (initialJob.status === "done") {
          setBusy(false);
          if (onCompleted) onCompleted();
          return;
        }

        if (initialJob.status === "failed") {
          setBusy(false);
          setError(initialJob.error || "Generation job failed.");
          return;
        }

        // Start polling every 1 second
        pollStartRef.current = Date.now();
        pollIntervalRef.current = setInterval(async () => {
          if (!isMountedRef.current) {
            clearPolling();
            return;
          }

          // Check for 3-minute timeout
          if (Date.now() - pollStartRef.current > MAX_POLL_DURATION_MS) {
            clearPolling();
            setBusy(false);
            setError("Generation timed out after 3 minutes. Please verify worker logs or try again.");
            return;
          }

          try {
            const updated = await getGeneration(initialJob.id);
            if (!isMountedRef.current) return;

            setJob(updated);

            if (updated.status === "done") {
              clearPolling();
              setBusy(false);
              if (onCompleted) onCompleted();
            } else if (updated.status === "failed") {
              clearPolling();
              setBusy(false);
              setError(updated.error || "Generation job failed during execution.");
            }
          } catch (pollErr: unknown) {
            // Transient polling error shouldn't immediately cancel unless timeout
            console.warn("Polling retry error:", pollErr);
          }
        }, 1000);
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        setBusy(false);
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("An unexpected error occurred while submitting generation.");
        }
      }
    },
    [clearPolling, onCompleted]
  );

  return {
    job,
    error,
    busy,
    generate,
    selectJob,
  };
}
