"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createGeneration,
  getGeneration,
  GenerationRequest,
  JobResponse,
  getBaseUrl,
  getAuthToken,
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

  // polling fallback
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollStartRef = useRef<number>(0);
  // SSE
  const esRef = useRef<EventSource | null>(null);
  const isMountedRef = useRef<boolean>(true);
  // current job id being watched
  const watchJobIdRef = useRef<string | null>(null);

  const clearPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  const closeSSE = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
  }, []);

  const stopWatching = useCallback(() => {
    clearPolling();
    closeSSE();
    watchJobIdRef.current = null;
  }, [clearPolling, closeSSE]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopWatching();
    };
  }, [stopWatching]);

  const selectJob = useCallback(
    (selectedJob: JobResponse) => {
      stopWatching();
      setBusy(false);
      setError(null);
      setJob(selectedJob);
    },
    [stopWatching]
  );

  /** Start SSE watch for a specific job. Falls back to polling if EventSource unavailable. */
  const watchJobViaSSE = useCallback(
    (jobId: string) => {
      if (typeof window === "undefined" || !("EventSource" in window)) {
        return false; // SSE not available
      }
      closeSSE();

      const params = new URLSearchParams({ job_id: jobId });
      try {
        const token = getAuthToken();
        if (token) params.set("token", token);
      } catch {}

      const url = `${getBaseUrl()}/api/v1/stream/events?${params}`;
      const es = new EventSource(url);
      esRef.current = es;

      // If SSE sends "connected" with realtime:false, switch to polling immediately
      es.onmessage = (e) => {
        if (!isMountedRef.current) return;
        try {
          const payload = JSON.parse(e.data);

          // Non-realtime backend (FakeRedis) — fall back to polling right away
          if (payload.type === "connected" && payload.realtime === false) {
            closeSSE();
            startPolling(jobId);
            return;
          }

          // Only care about job_update events for this job
          if (payload.type !== "job_update") return;
          if (payload.job_id !== jobId) return;
          if (payload.job_id !== jobId) return;

          if (payload.status === "done" || (payload.status === "failed" && payload.image_urls?.length > 0)) {
            // Fetch full job to get all fields
            getGeneration(jobId).then((updated) => {
              if (!isMountedRef.current) return;
              const hasImages = updated.image_urls && updated.image_urls.length > 0;
              const effectiveStatus = updated.status === "failed" && hasImages ? "done" : updated.status;
              setJob({ ...updated, status: effectiveStatus as typeof updated.status });
              setBusy(false);
              stopWatching();
              onCompleted?.();
            }).catch(() => {
              // Fallback: set from SSE payload
              setJob((prev) =>
                prev ? { ...prev, status: "done", image_urls: payload.image_urls || [] } : prev
              );
              setBusy(false);
              stopWatching();
              onCompleted?.();
            });
          } else if (payload.status === "failed") {
            setJob((prev) => prev ? { ...prev, status: "failed", error: payload.error } : prev);
            setBusy(false);
            setError(payload.error || "Generation failed.");
            stopWatching();
            onCompleted?.();
          } else if (payload.status === "running") {
            setJob((prev) => prev ? { ...prev, status: "running" } : prev);
          }
        } catch {}
      };

      es.onerror = () => {
        // SSE failed — switch to polling
        closeSSE();
        startPolling(jobId);
      };

      return true;
    },
    [closeSSE, stopWatching, onCompleted]
  );

  const startPolling = useCallback(
    (jobId: string) => {
      clearPolling();
      pollStartRef.current = Date.now();
      pollIntervalRef.current = setInterval(async () => {
        if (!isMountedRef.current) {
          clearPolling();
          return;
        }
        if (Date.now() - pollStartRef.current > MAX_POLL_DURATION_MS) {
          clearPolling();
          setBusy(false);
          setError("Generation timed out after 3 minutes. Please try again.");
          return;
        }
        try {
          const updated = await getGeneration(jobId);
          if (!isMountedRef.current) return;

          // Treat failed+has_images as done (post-processing crash, image is ready)
          const hasImages = updated.image_urls && updated.image_urls.length > 0;
          const effectiveStatus = updated.status === "failed" && hasImages ? "done" : updated.status;
          setJob({ ...updated, status: effectiveStatus as typeof updated.status });

          if (effectiveStatus === "done") {
            clearPolling();
            setBusy(false);
            onCompleted?.();
          } else if (effectiveStatus === "failed") {
            clearPolling();
            setBusy(false);
            setError(updated.error || "Generation failed.");
            onCompleted?.();
          }
        } catch (pollErr) {
          console.warn("Poll retry error:", pollErr);
        }
      }, 2000);
    },
    [clearPolling, onCompleted]
  );

  const generate = useCallback(
    async (params: GenerationRequest) => {
      stopWatching();
      setError(null);
      setBusy(true);

      try {
        const initialJob = await createGeneration(params);
        if (!isMountedRef.current) return;
        setJob(initialJob);

        if (initialJob.status === "done") {
          setBusy(false);
          onCompleted?.();
          return;
        }
        if (initialJob.status === "failed") {
          setBusy(false);
          setError(initialJob.error || "Generation job failed.");
          onCompleted?.();
          return;
        }

        watchJobIdRef.current = initialJob.id;
        // Always start polling immediately as primary mechanism
        startPolling(initialJob.id);
        // Also try SSE in parallel for faster updates
        watchJobViaSSE(initialJob.id);
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        setBusy(false);
        setError(err instanceof Error ? err.message : "Unexpected error submitting generation.");
        onCompleted?.();
      }
    },
    [stopWatching, watchJobViaSSE, startPolling, onCompleted]
  );

  return { job, error, busy, generate, selectJob };
}
