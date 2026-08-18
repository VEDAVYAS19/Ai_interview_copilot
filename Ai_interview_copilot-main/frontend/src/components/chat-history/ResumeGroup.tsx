"use client";

import { motion } from "framer-motion";
import { CalendarDays, FolderOpen } from "lucide-react";

import type { ResumeSessionGroup } from "@/lib/api";

import { SessionCard } from "./SessionCard";

export function ResumeGroup({ group, index }: { group: ResumeSessionGroup; index: number }) {
  const createdAt = group.resume_created_at
    ? new Date(group.resume_created_at).toLocaleDateString()
    : "Unknown date";
  const isDark = index % 2 === 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.4 }}
      style={{
        border: "3px solid #0B0F14",
        boxShadow: "6px 6px 0 #0B0F14",
        background: isDark ? "#0B0F14" : "#F4EBDD",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "18px 28px",
          borderBottom: "2px solid rgba(255,255,255,.08)",
          background: isDark ? "#EF2B2D" : "#0B0F14",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 22 }}>📄</span>
          <div>
            <div
              style={{
                fontFamily: "'Black Han Sans', sans-serif",
                fontSize: 22,
                letterSpacing: ".04em",
                color: isDark ? "#F4EBDD" : "#FFC737",
              }}
            >
              {(() => {
                const base = String(group.resume_label ?? "Resume")
                  .replace(/#\d+$/i, "")
                  .trim();
                return `${base} #${index + 1}`;
              })()}
            </div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                letterSpacing: ".14em",
                textTransform: "uppercase",
                color: isDark ? "rgba(244,235,221,.5)" : "rgba(255,199,55,.6)",
                marginTop: 2,
              }}
            >
              Resume ID: {group.resume_id}
            </div>
          </div>
        </div>

        <div
          style={{
            background: "#FFC737",
            border: "2px solid #0B0F14",
            boxShadow: "3px 3px 0 #0B0F14",
            padding: "6px 18px",
            fontFamily: "'DM Mono', monospace",
            fontSize: 11,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            color: "#0B0F14",
          }}
        >
          {group.sessions?.length ?? 0} session{(group.sessions?.length ?? 0) !== 1 ? "s" : ""}
        </div>
      </div>

      <div style={{ padding: 20, background: isDark ? "#0B0F14" : "#F4EBDD" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 18,
            color: isDark ? "#F4EBDD" : "#0B0F14",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FolderOpen size={16} />
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                letterSpacing: ".16em",
                textTransform: "uppercase",
              }}
            >
              Uploaded on {createdAt}
            </div>
          </div>
          <div
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 11,
              letterSpacing: ".16em",
              textTransform: "uppercase",
              color: isDark ? "rgba(244,235,221,.5)" : "rgba(11,15,20,.55)",
            }}
          >
            Sessions by type
          </div>
        </div>

        <div style={{ display: "grid", gap: 16 }}>
          {group.sessions.map((session, sessionIndex) => (
            <SessionCard
              key={session.id}
              session={session}
              resumeId={group.resume_id}
              index={sessionIndex}
            />
          ))}
        </div>
      </div>
    </motion.section>
  );
}
