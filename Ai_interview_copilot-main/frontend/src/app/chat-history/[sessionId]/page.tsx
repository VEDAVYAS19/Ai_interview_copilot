"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Loader2,
  MessageSquare,
  MessageSquareMore,
  Clock,
  User,
  Bot,
  Calendar,
  Hash,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { useParams, useRouter } from "next/navigation";

import { ChatBubble } from "@/components/chat-history/ChatBubble";
import { Navbar } from "@/components/Navbar";
import { CustomCursor } from "@/components/CustomCursor";
import { fetchSessionById, type SessionDetailResponse } from "@/lib/api";
import { useApp } from "@/store/app";

/* ── Stagger children helper ── */
const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] as const } },
};

/* ── Score colour ── */
function scoreColor(score: number | null) {
  if (score == null) return "#555";
  if (score >= 90) return "#EF2B2D";
  if (score >= 75) return "#0B0F14";
  return "#555";
}

/* ════════════════════════════════════════
   LIVE SESSION TRANSCRIPT
════════════════════════════════════════ */
function LiveTranscript({ data }: { data: SessionDetailResponse }) {
  return (
    <div style={{ display: "flex", gap: 28, alignItems: "flex-start", flexWrap: "wrap" }}>
      {/* Messages */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Count bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 20,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div
            style={{
              fontFamily: "'DM Mono',monospace",
              fontSize: 11,
              letterSpacing: ".2em",
              textTransform: "uppercase",
              color: "rgba(11,15,20,.55)",
            }}
          >
            Live interview transcript
          </div>
          <div
            style={{
              background: "#FFC737",
              border: "3px solid #0B0F14",
              borderRadius: 999,
              padding: "6px 16px",
              fontFamily: "'DM Mono',monospace",
              fontSize: 11,
              letterSpacing: ".15em",
              textTransform: "uppercase",
              boxShadow: "3px 3px 0 #0B0F14",
            }}
          >
            {data.messages.length} messages
          </div>
        </div>

        {data.messages.length === 0 ? (
          <div
            style={{
              background: "#F4EBDD",
              border: "4px solid #0B0F14",
              borderRadius: 16,
              padding: "3rem 2rem",
              textAlign: "center",
              boxShadow: "6px 6px 0 #0B0F14",
            }}
          >
            <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>🎤</div>
            <div
              style={{
                fontFamily: "'Black Han Sans',sans-serif",
                fontSize: "1.5rem",
                color: "#0B0F14",
              }}
            >
              NO MESSAGES YET
            </div>
            <div
              style={{
                fontFamily: "'DM Sans',sans-serif",
                fontSize: ".9rem",
                color: "rgba(11,15,20,.6)",
                marginTop: ".5rem",
              }}
            >
              This session hasn't recorded any conversation yet.
            </div>
          </div>
        ) : (
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            style={{ display: "flex", flexDirection: "column", gap: 16 }}
          >
            <AnimatePresence initial={false}>
              {data.messages.map((m) => {
                const isUser = m.role === "user";
                return (
                  <motion.div
                    key={m.id}
                    variants={fadeUp}
                    style={{
                      display: "flex",
                      gap: 12,
                      alignItems: "flex-start",
                      flexDirection: isUser ? "row" : "row-reverse",
                    }}
                  >
                    {/* Avatar */}
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        background: isUser ? "#0B0F14" : "#EF2B2D",
                        border: "3px solid #0B0F14",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        boxShadow: "3px 3px 0 #0B0F14",
                      }}
                    >
                      {isUser ? (
                        <User size={16} color="#F4EBDD" />
                      ) : (
                        <Bot size={16} color="#F4EBDD" />
                      )}
                    </div>

                    {/* Bubble */}
                    <div
                      style={{
                        flex: 1,
                        maxWidth: "80%",
                        background: isUser ? "#F4EBDD" : "#0B0F14",
                        border: "4px solid #0B0F14",
                        borderRadius: isUser ? "4px 20px 20px 20px" : "20px 4px 20px 20px",
                        padding: "16px 20px",
                        boxShadow: isUser ? "5px 5px 0 #0B0F14" : "5px 5px 0 #EF2B2D",
                      }}
                    >
                      {/* Role + time row */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          marginBottom: 8,
                          justifyContent: isUser ? "flex-start" : "flex-end",
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "'DM Mono',monospace",
                            fontSize: 9,
                            letterSpacing: ".25em",
                            textTransform: "uppercase",
                            background: isUser ? "#0B0F14" : "#EF2B2D",
                            color: "#F4EBDD",
                            padding: "3px 8px",
                            borderRadius: 999,
                          }}
                        >
                          {isUser ? "YOU" : "AI COPILOT ✦"}
                        </span>
                        <span
                          style={{
                            fontFamily: "'DM Mono',monospace",
                            fontSize: 9,
                            color: isUser ? "rgba(11,15,20,.45)" : "rgba(244,235,221,.4)",
                          }}
                        >
                          {m.created_at
                            ? new Date(m.created_at).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : ""}
                        </span>
                      </div>

                      <div
                        style={{
                          fontFamily: "'DM Sans',sans-serif",
                          fontSize: 15,
                          lineHeight: 1.7,
                          color: isUser ? "#0B0F14" : "#F4EBDD",
                        }}
                      >
                        {m.message}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0 }}>
        <div style={{ position: "sticky", top: 96 }}>
          <div
            style={{
              background: "#F4EBDD",
              border: "4px solid #0B0F14",
              borderRadius: 16,
              padding: "1.4rem",
              boxShadow: "6px 6px 0 #0B0F14",
            }}
          >
            <div
              style={{
                fontFamily: "'DM Mono',monospace",
                fontSize: 10,
                letterSpacing: ".2em",
                textTransform: "uppercase",
                color: "rgba(11,15,20,.5)",
                marginBottom: 12,
              }}
            >
              SESSION INFO
            </div>

            {[
              { icon: <Hash size={12} />, label: "Resume", val: data.resume_label },
              { icon: <Calendar size={12} />, label: "Started", val: data.started_at ?? "—" },
              { icon: <Clock size={12} />, label: "Ended", val: data.ended_at ?? "Active" },
              {
                icon: <MessageSquare size={12} />,
                label: "Messages",
                val: String(data.messages.length),
              },
            ].map((row) => (
              <div
                key={row.label}
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  marginBottom: 12,
                  paddingBottom: 12,
                  borderBottom: "1.5px solid rgba(11,15,20,.1)",
                }}
              >
                <div style={{ color: "#EF2B2D", marginTop: 2, flexShrink: 0 }}>{row.icon}</div>
                <div>
                  <div
                    style={{
                      fontFamily: "'DM Mono',monospace",
                      fontSize: 9,
                      letterSpacing: ".2em",
                      textTransform: "uppercase",
                      color: "rgba(11,15,20,.45)",
                      marginBottom: 2,
                    }}
                  >
                    {row.label}
                  </div>
                  <div
                    style={{
                      fontFamily: "'DM Sans',sans-serif",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#0B0F14",
                    }}
                  >
                    {row.val}
                  </div>
                </div>
              </div>
            ))}

            {/* Status pill */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: data.ended_at ? "#0B0F14" : "#EF2B2D",
                color: "#F4EBDD",
                borderRadius: 999,
                padding: "6px 14px",
                border: "2.5px solid #0B0F14",
                fontFamily: "'DM Mono',monospace",
                fontSize: 10,
                letterSpacing: ".2em",
                textTransform: "uppercase",
                boxShadow: "3px 3px 0 #0B0F14",
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: data.ended_at ? "#555" : "#FFC737",
                  display: "inline-block",
                }}
              />
              {data.ended_at ? "Completed" : "Active"}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

/* ════════════════════════════════════════
   MOCK SESSION TURNS
════════════════════════════════════════ */
function MockTurns({ data }: { data: SessionDetailResponse }) {
  return (
    <div>
      {data.mock_interviews.length === 0 ? (
        <div
          style={{
            background: "#F4EBDD",
            border: "4px solid #0B0F14",
            borderRadius: 16,
            padding: "3rem 2rem",
            textAlign: "center",
            boxShadow: "6px 6px 0 #0B0F14",
          }}
        >
          <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>🤖</div>
          <div
            style={{
              fontFamily: "'Black Han Sans',sans-serif",
              fontSize: "1.5rem",
              color: "#0B0F14",
            }}
          >
            NO TURNS YET
          </div>
          <div
            style={{
              fontFamily: "'DM Sans',sans-serif",
              fontSize: ".9rem",
              color: "rgba(11,15,20,.6)",
              marginTop: ".5rem",
            }}
          >
            This mock session hasn't recorded any Q&A turns.
          </div>
        </div>
      ) : (
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          style={{ display: "grid", gap: 20 }}
        >
          {data.mock_interviews.map((turn, i) => (
            <motion.article key={turn.id} variants={fadeUp}>
              {/* Turn header */}
              <div
                style={{
                  background: "#0B0F14",
                  border: "4px solid #0B0F14",
                  borderRadius: "16px 16px 0 0",
                  padding: "12px 20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    style={{
                      fontFamily: "'Black Han Sans',sans-serif",
                      fontSize: "1.1rem",
                      color: "#FFC737",
                      letterSpacing: "-0.5px",
                    }}
                  >
                    TURN #{i + 1}
                  </span>
                  <span
                    style={{
                      background: "#EF2B2D",
                      color: "#F4EBDD",
                      fontFamily: "'DM Mono',monospace",
                      fontSize: 9,
                      letterSpacing: ".2em",
                      textTransform: "uppercase",
                      padding: "3px 10px",
                      borderRadius: 999,
                    }}
                  >
                    MOCK
                  </span>
                </div>

                {/* Score badge */}
                <div
                  style={{
                    background: "#FFC737",
                    border: "3px solid #F4EBDD",
                    borderRadius: 12,
                    padding: "6px 14px",
                    display: "flex",
                    alignItems: "baseline",
                    gap: 3,
                    boxShadow: "3px 3px 0 rgba(244,235,221,.3)",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Black Han Sans',sans-serif",
                      fontSize: "1.6rem",
                      color: scoreColor(turn.score),
                      lineHeight: 1,
                    }}
                  >
                    {turn.score ?? "—"}
                  </span>
                  <span
                    style={{
                      fontFamily: "'DM Mono',monospace",
                      fontSize: 10,
                      color: "rgba(11,15,20,.6)",
                    }}
                  >
                    /100
                  </span>
                </div>
              </div>

              {/* Cards grid */}
              <div
                style={{
                  display: "grid",
                  gap: 0,
                  border: "4px solid #0B0F14",
                  borderTop: "none",
                  borderRadius: "0 0 16px 16px",
                  overflow: "hidden",
                  boxShadow: "6px 6px 0 #0B0F14",
                }}
              >
                {/* Question */}
                <div
                  style={{
                    background: "#F4EBDD",
                    padding: "16px 20px",
                    borderBottom: "3px solid #0B0F14",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'DM Mono',monospace",
                      fontSize: 9,
                      letterSpacing: ".25em",
                      textTransform: "uppercase",
                      color: "rgba(11,15,20,.45)",
                      marginBottom: 8,
                    }}
                  >
                    AI ASKED ✦
                  </div>
                  <div
                    style={{
                      fontFamily: "'DM Sans',sans-serif",
                      fontSize: 15,
                      color: "#0B0F14",
                      lineHeight: 1.6,
                      fontWeight: 600,
                    }}
                  >
                    "{turn.question}"
                  </div>
                </div>

                {/* User answer */}
                <div
                  style={{
                    background: "#fff",
                    padding: "16px 20px",
                    borderBottom: "3px solid #0B0F14",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'DM Mono',monospace",
                      fontSize: 9,
                      letterSpacing: ".25em",
                      textTransform: "uppercase",
                      color: "rgba(11,15,20,.45)",
                      marginBottom: 8,
                    }}
                  >
                    YOUR ANSWER
                  </div>
                  <div
                    style={{
                      fontFamily: "'DM Mono',monospace",
                      fontSize: 13,
                      color: "#0B0F14",
                      lineHeight: 1.7,
                    }}
                  >
                    {turn.user_answer || <span style={{ opacity: 0.4 }}>No answer recorded.</span>}
                  </div>
                </div>

                {/* AI feedback */}
                <div
                  style={{
                    background: "#0B0F14",
                    padding: "16px 20px",
                    display: "flex",
                    gap: 16,
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontFamily: "'DM Mono',monospace",
                        fontSize: 9,
                        letterSpacing: ".25em",
                        textTransform: "uppercase",
                        color: "#FFC737",
                        marginBottom: 8,
                      }}
                    >
                      AI FEEDBACK
                    </div>
                    <div
                      style={{
                        fontFamily: "'DM Sans',sans-serif",
                        fontSize: 14,
                        color: "#F4EBDD",
                        lineHeight: 1.7,
                      }}
                    >
                      {turn.ai_feedback || (
                        <span style={{ opacity: 0.4 }}>No feedback stored.</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════
   MAIN PAGE
════════════════════════════════════════ */
export default function SessionDetailPage() {
  const router = useRouter();
  const params = useParams<{ sessionId: string }>();
  const token = useApp((s) => s.authToken);
  const sessionId = params.sessionId;

  const [data, setData] = useState<SessionDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // enable Lenis smooth scrolling on this page
  useSmoothScroll(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token || !sessionId) {
        setError("Sign in and choose a session to view its history.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const res = await fetchSessionById(token, sessionId);
        if (active) setData(res);
      } catch (e) {
        if (!active) return;
        setError(e instanceof Error ? e.message : "Failed to load session.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token, sessionId]);

  // no-op: page renders according to session type (live/mock)

  const isLive = data?.type === "live";

  const titleLine1 = data ? (isLive ? "LIVE" : "MOCK") : "SESSION";
  // Show fixed session labels: live -> #1, mock -> #2
  const titleLine2 = data ? `SESSION #${data.type === "live" ? "1" : "2"}` : "DETAIL";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: isLive ? "#EF2B2D" : "#F4EBDD",
        overflowX: "hidden",
      }}
    >
      <CustomCursor />
      <Navbar />

      {/* ── HEADER ── */}
      <header
        style={{
          paddingTop: 80,
          padding: "80px clamp(1.5rem,6vw,5rem) 0",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Decorative stars */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          style={{
            position: "absolute",
            top: 100,
            right: "8%",
            fontSize: "4rem",
            color: "#0B0F14",
            opacity: 0.15,
            pointerEvents: "none",
            userSelect: "none",
          }}
        >
          ✦
        </motion.div>
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
          style={{
            position: "absolute",
            bottom: 40,
            right: "20%",
            fontSize: "2rem",
            color: "#0B0F14",
            opacity: 0.1,
            pointerEvents: "none",
            userSelect: "none",
          }}
        >
          ◆
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Back button */}
          <button
            onClick={() => router.push("/chat-history")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "#0B0F14",
              color: "#F4EBDD",
              border: "3px solid #0B0F14",
              boxShadow: "4px 4px 0 " + (isLive ? "#F4EBDD" : "#0B0F14"),
              padding: "10px 20px",
              marginBottom: 24,
              fontFamily: "'DM Mono',monospace",
              fontSize: 11,
              letterSpacing: ".2em",
              textTransform: "uppercase",
              cursor: "none",
              transition: "transform .2s, box-shadow .2s",
              borderRadius: 0,
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.transform = "translate(-2px,-2px)";
              (e.currentTarget as HTMLElement).style.boxShadow =
                "6px 6px 0 " + (isLive ? "#F4EBDD" : "#0B0F14");
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.transform = "";
              (e.currentTarget as HTMLElement).style.boxShadow =
                "4px 4px 0 " + (isLive ? "#F4EBDD" : "#0B0F14");
            }}
          >
            <ArrowLeft size={14} /> ALL SESSIONS
          </button>

          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 24,
              flexWrap: "wrap",
              paddingBottom: 32,
            }}
          >
            {/* Title */}
            <div>
              {/* Scene tag */}
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  background: "#FFC737",
                  color: "#0B0F14",
                  border: "3px solid #0B0F14",
                  borderRadius: 999,
                  padding: "5px 14px",
                  marginBottom: 16,
                  fontFamily: "'DM Sans',sans-serif",
                  fontWeight: 700,
                  fontSize: ".75rem",
                  letterSpacing: "2px",
                  boxShadow: "3px 3px 0 #0B0F14",
                }}
              >
                {isLive ? "🎤 LIVE TRANSCRIPT" : "🤖 MOCK RECAP"}
              </span>

              <h1
                style={{
                  fontFamily: "'Black Han Sans',sans-serif",
                  fontSize: "clamp(3.5rem,10vw,10rem)",
                  lineHeight: 0.88,
                  letterSpacing: "-3px",
                  color: "#0B0F14",
                  WebkitTextStroke: loading || !data ? "0" : "0",
                }}
              >
                {titleLine1}
                <br />
                <span
                  style={{ color: isLive ? "#F4EBDD" : "#EF2B2D", WebkitTextStroke: "3px #0B0F14" }}
                >
                  {titleLine2}
                </span>
              </h1>

              {data && (
                <p
                  style={{
                    fontFamily: "'DM Sans',sans-serif",
                    fontSize: "1rem",
                    color: "rgba(11,15,20,.65)",
                    marginTop: "1rem",
                    maxWidth: 480,
                    lineHeight: 1.6,
                  }}
                >
                  {isLive
                    ? "Live interview session transcript — every question and AI answer."
                    : "Mock interview recap — questions, your answers, and AI scores."}{" "}
                  <strong>{data.resume_label}</strong>
                </p>
              )}
            </div>

            {/* Stats badge */}
            {data && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2, duration: 0.5, ease: "backOut" }}
                style={{
                  background: "#0B0F14",
                  border: "4px solid #0B0F14",
                  borderRadius: 20,
                  padding: "24px 28px",
                  boxShadow: "8px 8px 0 " + (isLive ? "#F4EBDD" : "#0B0F14"),
                  minWidth: 190,
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontFamily: "'DM Mono',monospace",
                    fontSize: 9,
                    letterSpacing: ".25em",
                    textTransform: "uppercase",
                    color: "rgba(244,235,221,.45)",
                    marginBottom: 6,
                  }}
                >
                  {isLive ? "MESSAGES" : "TURNS"}
                </div>
                <div
                  style={{
                    fontFamily: "'Black Han Sans',sans-serif",
                    fontSize: "4rem",
                    color: "#FFC737",
                    lineHeight: 1,
                  }}
                >
                  {isLive ? data.messages.length : data.mock_interviews.length}
                </div>
                <div
                  style={{
                    fontFamily: "'DM Mono',monospace",
                    fontSize: 9,
                    letterSpacing: ".2em",
                    textTransform: "uppercase",
                    color: "rgba(244,235,221,.4)",
                    marginTop: 6,
                  }}
                >
                  {data.ended_at ? "completed" : "active session"}
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Bottom border stripe */}
        <div style={{ height: 5, background: "#0B0F14", margin: "0 -clamp(1.5rem,6vw,5rem)" }} />
      </header>

      {/* ── MAIN CONTENT ── */}
      <main
        style={{
          background: isLive ? "#F4EBDD" : "#F4EBDD",
          padding: "2.5rem clamp(1.5rem,6vw,5rem) 6rem",
        }}
      >
        {/* View: render either the live transcript or mock turns based on session type */}
        {loading ? (
          <div
            style={{
              minHeight: "50vh",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
                style={{ fontSize: "2.5rem" }}
              >
                ✦
              </motion.div>
              <div
                style={{
                  fontFamily: "'DM Mono',monospace",
                  fontSize: 12,
                  letterSpacing: ".2em",
                  textTransform: "uppercase",
                  color: "rgba(11,15,20,.55)",
                }}
              >
                LOADING SESSION...
              </div>
            </div>
          </div>
        ) : error ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: "#F4EBDD",
              border: "4px solid #0B0F14",
              borderRadius: 20,
              padding: "2rem",
              maxWidth: 560,
              boxShadow: "8px 8px 0 #0B0F14",
              marginTop: "2rem",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                background: "#EF2B2D",
                color: "#F4EBDD",
                border: "3px solid #0B0F14",
                borderRadius: 999,
                padding: "5px 14px",
                marginBottom: 16,
                fontFamily: "'DM Mono',monospace",
                fontSize: 10,
                letterSpacing: ".2em",
                textTransform: "uppercase",
                boxShadow: "3px 3px 0 #0B0F14",
              }}
            >
              ❌ ERROR
            </span>
            <p
              style={{
                fontFamily: "'DM Sans',sans-serif",
                fontWeight: 700,
                fontSize: "1.1rem",
                color: "#0B0F14",
                marginTop: 8,
              }}
            >
              {error}
            </p>
          </motion.div>
        ) : // Render based on session type
        isLive ? (
          <LiveTranscript data={data!} />
        ) : (
          <MockTurns data={data!} />
        )}
      </main>
    </div>
  );
}
