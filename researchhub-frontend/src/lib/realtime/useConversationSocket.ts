"use client";
import { Client, IMessage, StompSubscription } from "@stomp/stompjs";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/types";

type Handlers = {
  onMessage: (m: ChatMessage) => void;
  onStatus: (v: any) => void;
  onPresence: (v: any) => void;
  onRead: (v: any) => void;
  onError: (v: any) => void;
};
export function useConversationSocket(conversationId: number | undefined, handlers: Handlers) {
  const client = useRef<Client | null>(null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  useEffect(() => {
    if (!conversationId) return;
    const wsUrl =
      process.env.NEXT_PUBLIC_WS_URL ||
      (process.env.NODE_ENV === "development" ? "ws://localhost:8080/conversation/ws" : "");
    if (!wsUrl) {
      setConnected(false);
      setConnecting(false);
      client.current = null;
      return;
    }
    const stomp = new Client({
      brokerURL: wsUrl,
      reconnectDelay: 5000,
      heartbeatOutgoing: 10000,
      heartbeatIncoming: 20000,
      connectionTimeout: 12000,
      debug: () => {},
      connectHeaders: {},
    });
    client.current = stomp;
    stomp.onConnect = () => {
      setConnected(true);
      setConnecting(false);
      stomp.subscribe("/user/queue/messages", (frame: IMessage) => {
        try {
          const msg = JSON.parse(frame.body) as ChatMessage;
          handlersRef.current.onMessage(msg);
        } catch {}
      });
      stomp.subscribe("/user/queue/message-status", f => {
        try {
          handlersRef.current.onStatus(JSON.parse(f.body));
        } catch {}
      });
      stomp.subscribe("/user/queue/conversation-read", f => {
        try {
          handlersRef.current.onRead(JSON.parse(f.body));
        } catch {}
      });
      stomp.subscribe("/user/queue/presence", f => {
        try {
          handlersRef.current.onPresence(JSON.parse(f.body));
        } catch {}
      });
      stomp.subscribe("/user/queue/errors", f => {
        try {
          handlersRef.current.onError(JSON.parse(f.body));
        } catch {
          handlersRef.current.onError(f.body);
        }
      });
      stomp.publish({ destination: "/app/conversations/sync", body: JSON.stringify({}) });
    };
    stomp.onDisconnect = () => {
      setConnected(false);
      setConnecting(false);
    };
    stomp.onWebSocketClose = () => {
      setConnected(false);
      setConnecting(false);
    };
    stomp.onStompError = frame => {
      setConnected(false);
      setConnecting(false);
      handlersRef.current.onError(frame.headers.message || frame.body || "STOMP broker error");
    };
    setConnecting(true);
    stomp.activate();
    return () => {
      setConnected(false);
      setConnecting(false);
      void stomp.deactivate();
      client.current = null;
    };
  }, [conversationId]);
  const publish = useCallback((destination: string, body: unknown = {}) => {
    if (!client.current?.connected) return false;
    client.current.publish({ destination, body: JSON.stringify(body) });
    return true;
  }, []);
  const sendMessage = useCallback(
    (content: string) => {
      if (!conversationId) return false;
      return publish(`/app/conversations/${conversationId}/messages`, { content });
    },
    [conversationId, publish],
  );
  const acknowledgeDelivered = useCallback(
    (messageId: number) =>
      conversationId
        ? publish(`/app/conversations/${conversationId}/messages/${messageId}/delivered`, {})
        : false,
    [conversationId, publish],
  );
  const markMessageRead = useCallback(
    (messageId: number) =>
      conversationId
        ? publish(`/app/conversations/${conversationId}/messages/${messageId}/read`, {})
        : false,
    [conversationId, publish],
  );
  const markConversationRead = useCallback(
    () => (conversationId ? publish(`/app/conversations/${conversationId}/read`, {}) : false),
    [conversationId, publish],
  );
  return {
    connected,
    connecting,
    sendMessage,
    acknowledgeDelivered,
    markMessageRead,
    markConversationRead,
  };
}
