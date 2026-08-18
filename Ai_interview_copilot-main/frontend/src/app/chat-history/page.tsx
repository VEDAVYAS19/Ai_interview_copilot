"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, CircleDashed, History, Loader2, Sparkles } from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Lenis from "lenis";

import { CustomCursor } from "@/components/CustomCursor";
import { Navbar } from "@/components/Navbar";
import { ResumeGroup } from "@/components/chat-history/ResumeGroup";
import { fetchSessions, type ResumeSessionGroup, type SessionListResponse } from "@/lib/api";
import { useApp } from "@/store/app";

function Star({ style }: { style?: CSSProperties }) {
  return (
    <motion.span
      style={{
        position: "absolute",
        fontSize: 28,
        color: "#0B0F14",
        pointerEvents: "none",
        ...style,
      }}
      animate={{ y: [0, -10, 0], rotate: [0, 15, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
    >
      ✦
    </motion.span>
  );
}

export default function ChatHistoryPage() {
  const router = useRouter();
  const authToken = useApp((state) => state.authToken);
  const [data, setData] = useState<SessionListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: true,
      touchMultiplier: 1.2,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };

    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!authToken) {
        setError("Sign in to view your chat history.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await fetchSessions(authToken);
        if (active) setData(response);
      } catch (fetchError) {
        if (!active) return;
        setError(fetchError instanceof Error ? fetchError.message : "Failed to load chat history.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [authToken]);

  const groups: ResumeSessionGroup[] = data?.resumes ?? [];
  const totalSessions = useMemo(
    () => groups.reduce((count, group) => count + (group.sessions?.length ?? 0), 0),
    [groups],
  );

  return (
    <div
      style={{ minHeight: "100vh", background: "#EF2B2D", color: "#0B0F14", overflowX: "hidden" }}
    >
      <CustomCursor />
      <Navbar />

      <header
        style={{
          paddingTop: 100,
          paddingBottom: 0,
          paddingLeft: "clamp(1.5rem,6vw,5rem)",
          paddingRight: "clamp(1.5rem,6vw,5rem)",
          position: "relative",
          borderBottom: "3px solid #0B0F14",
        }}
      >
        <Star style={{ top: 110, right: "8%" }} />
        <Star style={{ top: 160, left: "3%", fontSize: 18, animationDelay: ".6s" }} />
        <Star style={{ bottom: 20, right: "22%", fontSize: 22, animationDelay: "1.2s" }} />

        <motion.button
          onClick={() => router.back()}
          whileHover={{ x: -3, y: -3 }}
          whileTap={{ scale: 0.95 }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: "#0B0F14",
            color: "#F4EBDD",
            border: "2.5px solid #0B0F14",
            boxShadow: "4px 4px 0 #F4EBDD",
            padding: "10px 22px",
            fontFamily: "'DM Mono', monospace",
            fontSize: 11,
            letterSpacing: ".18em",
            textTransform: "uppercase",
            cursor: "pointer",
            marginBottom: 36,
          }}
        >
          <ArrowLeft size={14} />
          Back
        </motion.button>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 32,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                letterSpacing: ".22em",
                textTransform: "uppercase",
                background: "#FFC737",
                color: "#0B0F14",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 16px",
                border: "2px solid #0B0F14",
                boxShadow: "3px 3px 0 #0B0F14",
                marginBottom: 20,
              }}
            >
              <History size={12} />
              Chat History
            </div>

            <h1
              style={{
                fontFamily: "'Black Han Sans', sans-serif",
                fontSize: "clamp(72px, 13vw, 160px)",
                lineHeight: 0.88,
                letterSpacing: "-.02em",
                color: "#0B0F14",
                WebkitTextStroke: "2px #0B0F14",
                marginBottom: 24,
                maxWidth: 920,
              }}
            >
              PAST
              <br />
              <span style={{ color: "#F4EBDD", WebkitTextStroke: "2px #0B0F14" }}>SESSIONS</span>
            </h1>

            <p
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: 16,
                lineHeight: 1.75,
                color: "rgba(11,15,20,.7)",
                maxWidth: 520,
                marginBottom: 40,
              }}
            >
              Every live interview and mock session grouped by resume. Older conversations stay
              intact - nothing is lost.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            style={{
              background: "#0B0F14",
              border: "3px solid #0B0F14",
              boxShadow: "6px 6px 0 #F4EBDD",
              padding: "28px 36px",
              minWidth: 220,
              marginBottom: 40,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                letterSpacing: ".2em",
                textTransform: "uppercase",
                color: "rgba(244,235,221,.45)",
                marginBottom: 8,
              }}
            >
              Resume Groups
            </div>
            <div
              style={{
                fontFamily: "'Black Han Sans', sans-serif",
                fontSize: 80,
                lineHeight: 1,
                color: "#FFC737",
              }}
            >
              {loading ? "—" : groups.length}
            </div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                color: "rgba(244,235,221,.5)",
                marginTop: 4,
              }}
            >
              {groups.length === 1 ? "resume uploaded" : "resumes uploaded"}
            </div>
            <div
              style={{
                marginTop: 18,
                paddingTop: 14,
                borderTop: "1px dashed rgba(244,235,221,.22)",
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                color: "rgba(244,235,221,.62)",
                lineHeight: 1.8,
              }}
            >
              <div>Sessions: {totalSessions}</div>
              <div>Live + mock archive</div>
            </div>
          </motion.div>
        </div>

        <div
          style={{
            overflow: "hidden",
            background: "#FFC737",
            borderTop: "3px solid #0B0F14",
            borderBottom: "3px solid #0B0F14",
            padding: "12px 0",
            marginLeft: "clamp(-1.5rem,-6vw,-5rem)",
            marginRight: "clamp(-1.5rem,-6vw,-5rem)",
          }}
        >
          <motion.div
            style={{ display: "flex", width: "max-content", gap: 0 }}
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
          >
            {[
              "Live Interview Mode",
              "✦",
              "Mock Interview Mode",
              "✦",
              "Resume Intelligence",
              "✦",
              "RAG Pipeline",
              "✦",
              "Chat History",
              "✦",
              "AI Suggestions",
              "✦",
              "Live Interview Mode",
              "✦",
              "Mock Interview Mode",
              "✦",
              "Resume Intelligence",
              "✦",
              "RAG Pipeline",
              "✦",
              "Chat History",
              "✦",
              "AI Suggestions",
              "✦",
            ].map((item, i) => (
              <span
                key={i}
                style={{
                  fontFamily: "'Black Han Sans', sans-serif",
                  fontSize: 28,
                  color: item === "✦" ? "#EF2B2D" : "#0B0F14",
                  padding: "0 28px",
                  whiteSpace: "nowrap",
                  letterSpacing: ".03em",
                }}
              >
                {item}
              </span>
            ))}
          </motion.div>
        </div>
      </header>

      <main
        style={{
          padding: "64px clamp(1.5rem,6vw,5rem)",
          background: "#F4EBDD",
          borderTop: "none",
          minHeight: "60vh",
        }}
      >
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "45vh",
              background: "#0B0F14",
              border: "3px solid #0B0F14",
              boxShadow: "8px 8px 0 #EF2B2D",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                fontFamily: "'DM Mono', monospace",
                fontSize: 13,
                letterSpacing: ".18em",
                textTransform: "uppercase",
                color: "#F4EBDD",
              }}
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <Loader2 size={18} color="#FFC737" />
              </motion.div>
              Loading sessions...
            </div>
          </motion.div>
        )}

        {!loading && error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0,1fr) auto",
              gap: 24,
              alignItems: "start",
            }}
          >
            <div
              style={{
                background: "#0B0F14",
                border: "3px solid #0B0F14",
                boxShadow: "6px 6px 0 #EF2B2D",
                padding: "2rem 2.5rem",
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  background: "#EF2B2D",
                  color: "#fff",
                  border: "2px solid #fff",
                  padding: "6px 16px",
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 10,
                  letterSpacing: ".2em",
                  textTransform: "uppercase",
                  marginBottom: 20,
                }}
              >
                <CircleDashed size={12} />
                Unable to load
              </div>
              <p
                style={{
                  fontFamily: "'Black Han Sans', sans-serif",
                  fontSize: 36,
                  color: "#F4EBDD",
                  marginBottom: 12,
                  lineHeight: 1,
                }}
              >
                {error}
              </p>
              <p
                style={{
                  fontSize: 14,
                  color: "rgba(244,235,221,.6)",
                  lineHeight: 1.75,
                  maxWidth: 480,
                }}
              >
                If you just added the new session tables, restart the backend so it can create them,
                then reload this page.
              </p>
            </div>

            <div
              style={{
                background: "#FFC737",
                border: "3px solid #0B0F14",
                boxShadow: "5px 5px 0 #0B0F14",
                padding: "1.5rem",
                minWidth: 220,
              }}
            >
              <div
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 10,
                  letterSpacing: ".2em",
                  textTransform: "uppercase",
                  color: "rgba(11,15,20,.55)",
                  marginBottom: 10,
                }}
              >
                ✦ Tip
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.7, color: "#0B0F14" }}>
                Make sure you are signed in with the same account that uploaded the resume.
              </div>
            </div>
          </motion.div>
        )}

        {!loading && !error && groups.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0,1fr) 280px",
              gap: 24,
            }}
          >
            <div
              style={{
                background: "#0B0F14",
                border: "3px solid #0B0F14",
                boxShadow: "6px 6px 0 #EF2B2D",
                padding: "3rem",
              }}
            >
              <div
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 10,
                  letterSpacing: ".2em",
                  textTransform: "uppercase",
                  color: "rgba(244,235,221,.4)",
                  marginBottom: 20,
                }}
              >
                Nothing here yet
              </div>
              <h2
                style={{
                  fontFamily: "'Black Han Sans', sans-serif",
                  fontSize: "clamp(48px,8vw,96px)",
                  lineHeight: 0.9,
                  color: "#F4EBDD",
                  marginBottom: 20,
                }}
              >
                NO
                <br />
                <span style={{ color: "#EF2B2D" }}>SESSIONS</span>
                <br />
                YET.
              </h2>
              <p
                style={{
                  fontSize: 15,
                  lineHeight: 1.75,
                  color: "rgba(244,235,221,.6)",
                  maxWidth: 420,
                }}
              >
                Upload a resume and start a live or mock interview to populate your history.
              </p>
              <motion.button
                onClick={() => router.push("/#resume")}
                whileHover={{ x: -3, y: -3 }}
                whileTap={{ scale: 0.95 }}
                style={{
                  marginTop: 32,
                  background: "#FFC737",
                  color: "#0B0F14",
                  border: "2.5px solid #0B0F14",
                  boxShadow: "4px 4px 0 #F4EBDD",
                  padding: "14px 32px",
                  fontFamily: "'Black Han Sans', sans-serif",
                  fontSize: 20,
                  letterSpacing: ".06em",
                  cursor: "pointer",
                }}
              >
                UPLOAD RESUME →
              </motion.button>
            </div>

            <div
              style={{
                background: "#EF2B2D",
                border: "3px solid #0B0F14",
                boxShadow: "6px 6px 0 #0B0F14",
                padding: "2rem",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 10,
                  letterSpacing: ".2em",
                  textTransform: "uppercase",
                  color: "rgba(244,235,221,.55)",
                  marginBottom: 20,
                }}
              >
                What appears here
              </div>
              {[
                "Resume groups with filenames",
                "Live interview transcripts",
                "Mock question, answer & feedback",
                "Session timestamps",
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    marginBottom: 16,
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Black Han Sans', sans-serif",
                      fontSize: 22,
                      color: "#FFC737",
                      lineHeight: 1,
                      minWidth: 28,
                    }}
                  >
                    0{i + 1}
                  </span>
                  <span style={{ fontSize: 13, color: "#F4EBDD", lineHeight: 1.6 }}>{item}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {!loading && !error && groups.length > 0 && (
          <AnimatePresence mode="popLayout">
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 16,
                  marginBottom: 4,
                }}
              >
                <div
                  style={{
                    fontFamily: "'Black Han Sans', sans-serif",
                    fontSize: "clamp(36px,6vw,72px)",
                    lineHeight: 0.92,
                    color: "#0B0F14",
                  }}
                >
                  {groups.length} RESUME{groups.length !== 1 ? "S" : ""}
                  <span style={{ color: "#EF2B2D" }}> FOUND.</span>
                </div>
                <div
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 11,
                    letterSpacing: ".15em",
                    textTransform: "uppercase",
                    color: "rgba(11,15,20,.5)",
                  }}
                >
                  Sorted by most recent ↓
                </div>
              </motion.div>

              {groups.map((group, index) => (
                <ResumeGroup key={group.resume_id} group={group} index={index} />
              ))}
            </div>
          </AnimatePresence>
        )}
      </main>

      <footer
        style={{
          background: "#0B0F14",
          borderTop: "3px solid #0B0F14",
          padding: "48px clamp(1.5rem,6vw,5rem)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 24,
        }}
      >
        <div
          style={{
            fontFamily: "'Black Han Sans', sans-serif",
            fontSize: "clamp(32px,5vw,64px)",
            lineHeight: 0.88,
            color: "#F4EBDD",
          }}
        >
          COPILOT <span style={{ color: "#EF2B2D" }}>✦</span>
        </div>
        <div
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "rgba(244,235,221,.3)",
          }}
        >
          FastAPI · Whisper · LLM · Pinecone · Next.js
        </div>
      </footer>
    </div>
  );
}
