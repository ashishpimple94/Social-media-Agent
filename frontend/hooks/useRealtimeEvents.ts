"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getBaseUrl } from "../lib/api";

export type RealtimeEventType =
  | "connected"
  | "job_update"
  | "schedule_update"
  | "error";

export interface RealtimeEvent {
  type: RealtimeEventType;
  job_id?: string;
  status?: string;
  user_id?: string;
  image_urls?: string[];
  error?: string;
  realtime?: boolean;
  // schedule fields
  schedule_id?: string;
  image_url?: string;
  platforms?: string[];
  caption?: string;
  scheduled_at?: string;
  published_at?: string;
  // job extra fields
  campaign_name?: string;
  recommended_time?: string;
  channels?: string[];
}

interface UseRealtimeEventsOptions {
  jobId?: string;
  onJobUpdate?: (event: RealtimeEvent) => void;
  onScheduleUpdate?: (event: RealtimeEvent) => void;
  enabled?: boolean;
}

export function useRealtimeEvents({
  jobId,
  onJobUpdate,
  onScheduleUpdate,
  enabled = true,
}: UseRealtimeEventsOptions = {}) {
  const [connected, setConnected] = useState(false);
  const [isRealtime, setIsRealtime] = useState(false);
  const esRef = useRef<EventSource | null>(null);
  const reconnectTimer = useRef<NodeJS.Timeout | null>(null);
  const isMounted = useRef(true);

  const connect = useCallback(() => {
    if (!enabled || typeof window === "undefined") return;
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }

    const params = new URLSearchParams();
    if (jobId) params.set("job_id", jobId);
    // Include auth token so the server can filter by user
    try {
      const token = localStorage.getItem("metrova_postpulse_auth_token");
      if (token) params.set("token", token);
    } catch {}

    const base = getBaseUrl();
    const url = `${base}/api/v1/stream/events${params.toString() ? `?${params}` : ""}`;

    const es = new EventSource(url);
    esRef.current = es;

    es.onopen = () => {
      if (!isMounted.current) return;
      setConnected(true);
    };

    es.onmessage = (e) => {
      if (!isMounted.current) return;
      try {
        const event: RealtimeEvent = JSON.parse(e.data);
        if (event.type === "connected") {
          setIsRealtime(!!event.realtime);
        } else if (event.type === "job_update") {
          onJobUpdate?.(event);
        } else if (event.type === "schedule_update") {
          onScheduleUpdate?.(event);
        }
      } catch {}
    };

    es.onerror = () => {
      if (!isMounted.current) return;
      setConnected(false);
      es.close();
      esRef.current = null;
      // Reconnect after 5 s
      reconnectTimer.current = setTimeout(() => {
        if (isMounted.current) connect();
      }, 5000);
    };
  }, [enabled, jobId, onJobUpdate, onScheduleUpdate]);

  useEffect(() => {
    isMounted.current = true;
    connect();
    return () => {
      isMounted.current = false;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    };
  }, [connect]);

  return { connected, isRealtime };
}
