"use client";

import { useCallback, useEffect, useState } from "react";

export type StoredChatMessage = { role: "user" | "assistant"; content: string };

/**
 * Loads the wallet's existing chat session (if any) for an agent so the console can
 * continue the same Aomi session across page loads instead of starting a new one
 * every time. Also exposes a way to drop the stored history on request.
 */
export function useChatHistory(agentId: string, token: string | null | undefined) {
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [history, setHistory] = useState<StoredChatMessage[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!token) {
      setSessionId(undefined);
      setHistory([]);
      setLoaded(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/agents/chat/history?agent_id=${encodeURIComponent(agentId)}`, {
          cache: "no-store",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { session_id?: string | null; messages?: StoredChatMessage[] };
        if (cancelled) return;
        if (data.session_id) setSessionId(data.session_id);
        setHistory(data.messages ?? []);
      } catch {
        // Best-effort: a fresh session starts normally if history can't be loaded.
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [agentId, token]);

  const clearHistory = useCallback(async () => {
    const currentSessionId = sessionId;
    setHistory([]);
    setSessionId(undefined);
    if (!token || !currentSessionId) return;
    try {
      await fetch(`/api/agents/chat/history?session_id=${encodeURIComponent(currentSessionId)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Already cleared locally; the stored session may linger server-side, which is fine.
    }
  }, [token, sessionId]);

  return { sessionId, setSessionId, history, loaded, clearHistory };
}
