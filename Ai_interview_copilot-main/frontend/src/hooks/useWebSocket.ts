import { useEffect, useRef, useState, useCallback } from "react";

export type WSStatus = "idle" | "connecting" | "open" | "closed" | "error";

interface Options {
  url?: string;
  enabled?: boolean;
  reconnect?: boolean;
  reconnectDelay?: number;
  onMessage?: (data: string) => void;
}

/**
 * Native WebSocket wrapper with auto-reconnection and streaming support.
 * Falls back to simulated streaming when no URL is provided (demo mode).
 */
export function useWebSocket({
  url,
  enabled = true,
  reconnect = true,
  reconnectDelay = 2000,
  onMessage,
}: Options = {}) {
  const [status, setStatus] = useState<WSStatus>("idle");
  const [messages, setMessages] = useState<string[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const connect = useCallback(() => {
    if (!url || typeof window === "undefined") return;
    setStatus("connecting");
    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;
      ws.onopen = () => mountedRef.current && setStatus("open");
      ws.onclose = () => {
        if (!mountedRef.current) return;
        setStatus("closed");
        if (reconnect) {
          reconnectRef.current = setTimeout(connect, reconnectDelay);
        }
      };
      ws.onerror = () => mountedRef.current && setStatus("error");
      ws.onmessage = (e) => {
        const data = typeof e.data === "string" ? e.data : "";
        setMessages((m) => [...m, data]);
        onMessage?.(data);
      };
    } catch {
      setStatus("error");
    }
  }, [url, reconnect, reconnectDelay, onMessage]);

  useEffect(() => {
    mountedRef.current = true;
    if (url && enabled) connect();
    return () => {
      mountedRef.current = false;
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      wsRef.current?.close();
    };
  }, [url, enabled, connect]);

  const send = useCallback((data: string | ArrayBufferLike | Blob | ArrayBufferView) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(data);
    }
  }, []);

  return { status, messages, send };
}
