"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, CalendarDays, MessageSquareMore } from "lucide-react";
import { useRouter } from "next/navigation";

import type { SessionSummary } from "@/lib/api";

const badgeStyles: Record<SessionSummary["type"], { bg: string; fg: string }> = {
  live: { bg: "#0B0F14", fg: "#F4EBDD" },
  mock: { bg: "#FFC737", fg: "#0B0F14" },
};

export function SessionCard({
  session,
  resumeId,
  index,
}: {
  session: SessionSummary;
  resumeId: number;
  index: number;
}) {
  const router = useRouter();
  const startedAt = session.started_at
    ? new Date(session.started_at).toLocaleString()
    : "Unknown date";
  const endedAt = session.ended_at ? new Date(session.ended_at).toLocaleString() : null;
  const badge = badgeStyles[session.type];
  const isLive = session.type === "live";

  return (
    <motion.button
      type="button"
      onClick={() => router.push(`/chat-history/${session.id}`)}
      className="group w-full text-left"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35 }}
      whileHover={{ y: -4, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      style={{
        background: isLive ? "#EF2B2D" : "#F4EBDD",
        border: "3px solid #0B0F14",
        boxShadow: "5px 5px 0 #0B0F14",
        padding: 20,
        color: "#0B0F14",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                borderRadius: 999,
                border: "2px solid #0B0F14",
                padding: "4px 12px",
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                letterSpacing: ".22em",
                textTransform: "uppercase",
                background: badge.bg,
                color: badge.fg,
              }}
            >
              {session.type === "live" ? "Live" : "Mock"}
            </span>
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                letterSpacing: ".18em",
                textTransform: "uppercase",
                opacity: 0.7,
              }}
            >
              Resume #{resumeId}
            </span>
          </div>

          <h3
            style={{
              marginTop: 14,
              fontFamily: "'Black Han Sans', sans-serif",
              fontSize: 30,
              lineHeight: 0.92,
            }}
          >
            {session.type === "live" ? "Session #1" : "Session #2"}
          </h3>

          <p
            style={{
              marginTop: 10,
              maxWidth: 720,
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 14,
              lineHeight: 1.7,
              opacity: 0.82,
            }}
          >
            {isLive
              ? "Live interview conversation with stored user and AI messages."
              : "Mock interview run with question, answer, feedback, and score history."}
          </p>
        </div>

        <div
          style={{
            background: "#FFC737",
            border: "2px solid #0B0F14",
            boxShadow: "3px 3px 0 #0B0F14",
            borderRadius: 999,
            padding: 10,
            alignSelf: "flex-start",
          }}
        >
          <ArrowUpRight className="h-4 w-4 text-black transition-transform duration-200 group-hover:rotate-6" />
        </div>
      </div>

      <div
        style={{
          marginTop: 16,
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 12,
        }}
      >
        <div
          style={{ border: "2px solid #0B0F14", background: "rgba(255,255,255,.55)", padding: 12 }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontFamily: "'DM Mono', monospace",
              fontSize: 10,
              letterSpacing: ".22em",
              textTransform: "uppercase",
              opacity: 0.65,
            }}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Started
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {startedAt}
          </div>
        </div>

        <div
          style={{ border: "2px solid #0B0F14", background: "rgba(255,255,255,.55)", padding: 12 }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontFamily: "'DM Mono', monospace",
              fontSize: 10,
              letterSpacing: ".22em",
              textTransform: "uppercase",
              opacity: 0.65,
            }}
          >
            <MessageSquareMore className="h-3.5 w-3.5" />
            Messages
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {session.message_count}
          </div>
        </div>

        <div
          style={{ border: "2px solid #0B0F14", background: "rgba(255,255,255,.55)", padding: 12 }}
        >
          <div
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 10,
              letterSpacing: ".22em",
              textTransform: "uppercase",
              opacity: 0.65,
            }}
          >
            Status
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {endedAt ? `Ended · ${endedAt}` : "Active session"}
          </div>
        </div>
      </div>
    </motion.button>
  );
}
