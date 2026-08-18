import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useApp } from "@/store/app";
import {
  LiveInterviewPanel,
  MockInterviewPanel,
  ResumeActionPanel,
} from "@/components/ProtectedPanels";

/* ── Hooks ── */
function useReveal() {
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("vis")),
      { threshold: 0.12 },
    );
    document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);
}

function useTypewriter(text: string, speed: number, start: boolean, isHTML = false) {
  const [out, setOut] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!start) return;
    setOut("");
    setDone(false);
    const plain = isHTML ? text.replace(/<[^>]*>/g, "") : text;
    let i = 0;
    const t = setInterval(() => {
      i++;
      if (isHTML) {
        const ratio = i / plain.length;
        setOut(text.slice(0, Math.floor(text.length * ratio)));
      } else {
        setOut(text.slice(0, i));
      }
      if (i >= plain.length) {
        clearInterval(t);
        setDone(true);
      }
    }, speed);
    return () => clearInterval(t);
  }, [text, speed, start, isHTML]);
  return { out, done };
}

/* ── HERO ── */
export function Hero() {
  return (
    <section id="hero" className="scene">
      <span className="hero-mic" aria-hidden>
        🎤
      </span>
      <div className="mic-ring mr1" />
      <div className="mic-ring mr2" />
      <div className="mic-ring mr3" />
      <span className="h-star-tl">✦</span>
      <span className="h-diamond">◆</span>
      <span className="h-star-br">✦</span>

      <div className="eyebrow" style={{ marginBottom: "1.5rem" }}>
        ✦ AI-POWERED INTERVIEW COACH
      </div>
      <h1 className="hero-h1">
        ACE EVERY
        <br />
        <em>INTERVIEW</em>
        <br />
        IN REAL TIME.
      </h1>
      <p className="hero-sub">
        Speak naturally. Whisper transcribes, RAG retrieves your resume, and LLM generates
        structured answers — all in under 2 seconds.
      </p>
      <div className="hero-cta">
        <a className="btn bk" href="#resume">
          START FOR FREE →
        </a>
        <a href="#resume" className="sec">
          See how it works ↓
        </a>
      </div>
      <div className="hero-stats">
        <div>
          <div className="h-sv">&lt; 2s</div>
          <div className="h-sl">RESPONSE TIME</div>
        </div>
        <div>
          <div className="h-sv">Whisper</div>
          <div className="h-sl">TRANSCRIPTION</div>
        </div>
        <div>
          <div className="h-sv">RAG</div>
          <div className="h-sl">RESUME-GROUNDED</div>
        </div>
        <div>
          <div className="h-sv">LLM</div>
          <div className="h-sl">LLM ENGINE</div>
        </div>
      </div>
      <div className="scroll-hint">
        <span>SCROLL</span>
        <div className="scroll-line" />
      </div>
    </section>
  );
}

/* ── RESUME ── */
const CHUNKS = [
  { t: "Tell me about yourself", top: "8%", left: "5%", bg: "#FFC737" },
  { t: "Why this role?", top: "18%", right: "8%", bg: "#F4EBDD" },
  { t: "A challenge you solved", top: "75%", left: "8%", bg: "#EF2B2D", color: "#F4EBDD" },
  { t: "Your biggest strength", top: "82%", right: "5%", bg: "#F4EBDD" },
  { t: "Teamwork · Ownership", top: "45%", left: "2%", bg: "#0B0F14", color: "#F4EBDD" },
  { t: "Impact · Results", top: "55%", right: "3%", bg: "#FFC737" },
];

export function Resume() {
  return (
    <section id="resume" className="scene reveal">
      <div className="resume-in">
        <div className="r-left">
          <span className="scene-tag">SCENE 01</span>
          <h2 className="section-h2">
            UPLOAD
            <br />
            YOUR
            <br />
            <em>RESUME</em>
          </h2>
          <p className="r-desc">
            Drop your PDF. We chunk it into semantic sections, convert each piece into vector
            embeddings, and store them in FAISS — so every answer is grounded in your actual
            experience.
          </p>
          <div>
            <div className="r-step">
              <div className="step-n">1</div>
              <div>
                <div className="step-l">CHUNK</div>
                <div className="step-d">Resume split into semantic sections</div>
              </div>
            </div>
            <div className="r-step">
              <div className="step-n">2</div>
              <div>
                <div className="step-l">EMBED</div>
                <div className="step-d">Each chunk → vector embedding</div>
              </div>
            </div>
            <div className="r-step">
              <div className="step-n">3</div>
              <div>
                <div className="step-l">SEARCH</div>
                <div className="step-d">Questions matched via cosine similarity</div>
              </div>
            </div>
            <ResumeActionPanel />
          </div>
        </div>
        <div className="r-right">
          <div className="r-card">
            <div className="r-card-icon">📄</div>
            <div className="r-card-name">RESUME.PDF</div>
            <div className="r-card-sub">2.4 MB · Indexed ✓</div>
          </div>
          {CHUNKS.map((c, i) => (
            <div
              key={i}
              className="chunk"
              style={{
                top: c.top,
                left: c.left,
                right: c.right,
                background: c.bg,
                color: c.color || "#0B0F14",
                animationDelay: `${i * 0.4}s`,
              }}
            >
              {c.t}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── INTERVIEW ── */
const TRANSCRIPT = "Tell me about yourself and what makes you a strong candidate for this role.";
const ANSWER =
  "I am a product-focused engineer who likes turning ambiguous problems into clear, reliable systems. I care about ownership, communication, and shipping work that improves the user experience. In previous projects, I have built full-stack features, worked across APIs and UI, and focused on measurable impact rather than just implementation details.";
const FUPS = [
  "What is one strength you bring to every team?",
  "Can you share a challenge you solved end to end?",
  "Why are you interested in this kind of role?",
];

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const WAVE_BARS: { h: number; dur: number; delay: number }[] = Array.from(
  { length: 22 },
  (_, i) => {
    const randH = mulberry32(0x1f2e3d4c + i)();
    const randD = mulberry32(0xa1b2c3d4 + i)();
    return {
      h: randH * 28 + 4,
      dur: 0.35 + randD * 0.4,
      delay: i * 0.055,
    };
  },
);

export function Interview() {
  const ref = useRef<HTMLElement>(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setVis(true)),
      { threshold: 0.3 },
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  const transcript = useTypewriter(TRANSCRIPT, 50, vis);
  const answer = useTypewriter(ANSWER, 20, transcript.done);
  const [showFups, setShowFups] = useState(0);
  useEffect(() => {
    if (!answer.done) return;
    let i = 0;
    const id = setInterval(() => {
      i++;
      setShowFups(i);
      if (i >= FUPS.length) clearInterval(id);
    }, 220);
    return () => clearInterval(id);
  }, [answer.done]);

  return (
    <section ref={ref} id="interview" className="scene reveal">
      <div className="int-head">
        <div>
          <span className="scene-tag">SCENE 02</span>
          <h2 className="section-h2">
            LIVE
            <br />
            <em>INTERVIEW</em>
            <br />
            MODE
          </h2>
        </div>
        <div className="mic-widget">
          <div className="mic-btn">
            <span>🎤</span>
            <div className="mbr mbr1" />
            <div className="mbr mbr2" />
            <div className="mbr mbr3" />
          </div>
          <div className="waveform">
            {WAVE_BARS.map((b, i) => (
              <div
                key={i}
                className="wb"
                style={{
                  ["--h" as never]: `${b.h}px`,
                  animation: `wave ${b.dur}s ${b.delay}s ease-in-out infinite`,
                }}
              />
            ))}
          </div>
          <div className="rec-label">
            <span className="rec-dot" />
            RECORDING
          </div>
        </div>
      </div>
      <div className="int-panels">
        <div className="panel panel-dark">
          <div className="p-label y">◉ QUESTION HEARD</div>
          <div className={"p-text" + (!transcript.done ? " tc" : "")}>{transcript.out}</div>
        </div>
        <div className="panel panel-red">
          <div className="p-label c">✦ AI SUGGESTION</div>
          <div className={"p-text" + (transcript.done && !answer.done ? " tc" : "")}>
            {answer.out}
          </div>
        </div>
      </div>
      <div className="fups">
        <div className="fup-label">EXPECT THESE FOLLOW-UPS</div>
        <div className="fup-tags">
          {FUPS.slice(0, showFups).map((q, i) => (
            <button
              key={i}
              className="btn"
              style={{
                padding: ".6rem 1.2rem",
                fontSize: ".82rem",
                opacity: 1,
                transition: "opacity .4s",
              }}
            >
              <span style={{ color: "#EF2B2D", marginRight: 6 }}>{i + 1}</span>
              {q}
            </button>
          ))}
        </div>
      </div>
      <LiveInterviewPanel />
    </section>
  );
}

/* ── AI ── */
const AI_Q = '"Tell me about yourself and your background."';
const AI_ANSWER =
  "I am a full-stack engineer who enjoys building practical products and making them reliable at scale. I have worked on frontend experiences, APIs, and data-driven workflows, and I like to focus on clear ownership, collaboration, and measurable outcomes. My strength is taking a vague business need and turning it into something users can actually rely on.";
const AI_FLOW = [
  "User request",
  "Embedding generation",
  "Vector search",
  "Context assembly",
  "LLM response",
  "Answer returned",
];

export function AI() {
  const ref = useRef<HTMLElement>(null);
  const [vis, setVis] = useState(false);
  const [thinking, setThinking] = useState(true);
  useEffect(() => {
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setVis(true)),
      { threshold: 0.3 },
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    if (!vis) return;
    const t = setTimeout(() => setThinking(false), 1800);
    return () => clearTimeout(t);
  }, [vis]);

  const ans = useTypewriter(AI_ANSWER, 22, !thinking, true);

  return (
    <section ref={ref} id="ai" className="scene reveal">
      <span className="scene-tag" style={{ background: "#FFC737", color: "#0B0F14" }}>
        SCENE 03
      </span>
      <h2 className="ai-h2">
        <span className="c">REAL-TIME</span>
        <br />
        <span className="r">AI</span> <span className="y">MAGIC</span>
      </h2>
      <div className="ai-layout">
        <div className="chat-wrap">
          <div className="bubble bq">
            <div className="bubble-meta">INTERVIEWER</div>
            <div className="bubble-text">{AI_Q}</div>
          </div>
          {thinking ? (
            <div className="thinking">
              <div className="td" />
              <div className="td" />
              <div className="td" />
            </div>
          ) : (
            <div className="bubble ba">
              <div className="bubble-meta">COPILOT AI ✦</div>
              <div
                className={"bubble-text" + (!ans.done ? " tc" : "")}
                dangerouslySetInnerHTML={{ __html: ans.out }}
              />
            </div>
          )}
        </div>
        <div className="workflow-card" aria-label="AI workflow diagram">
          <div className="workflow-head">
            <div className="workflow-kicker">WORKFLOW</div>
            <div className="workflow-title">How the answer is generated</div>
          </div>
          <div className="workflow-track">
            {AI_FLOW.map((step, index) => (
              <div key={step} className="workflow-step">
                <div className="workflow-node">
                  <span>{index + 1}</span>
                </div>
                <div className="workflow-body">
                  <div className="workflow-label">{step}</div>
                  <div className="workflow-arrow">↓</div>
                </div>
              </div>
            ))}
          </div>
          <div className="workflow-footer">
            User(req) → Embedding → Vector Search → Context → LLM → Answer → response
          </div>
        </div>
      </div>
      <div className="ai-stats">
        <div>
          <div className="ai-sv">Whisper</div>
          <div className="ai-sl">Transcription</div>
        </div>
        <div>
          <div className="ai-sv">FAISS</div>
          <div className="ai-sl">Vector Search</div>
        </div>
        <div>
          <div className="ai-sv">LLM</div>
          <div className="ai-sl">Generation</div>
        </div>
        <div>
          <div className="ai-sv">&lt; 2s</div>
          <div className="ai-sl">Total Latency</div>
        </div>
      </div>
    </section>
  );
}

/* ── MOCK ── */
const MD = [
  {
    q: "Tell me about yourself.",
    a: "I am a product-minded engineer who likes solving end-to-end problems. I care about ownership, communication, and shipping work that improves the user experience.",
    fb: "Good structure. Add one concrete example of impact to make it stronger.",
    sc: 90,
  },
  {
    q: "Why do you want this role?",
    a: "Because it matches how I like to work: close to users, solving real problems, and collaborating across teams to ship reliable features.",
    fb: "Strong answer. Mention one thing specifically about the company or team.",
    sc: 92,
  },
  {
    q: "What is your biggest strength?",
    a: "I stay calm with ambiguity and turn it into a clear plan. That helps me move quickly without losing track of quality.",
    fb: "Clear and practical. Add a short story to make it more memorable.",
    sc: 94,
  },
];

export function Mock() {
  const { mockIdx, setMockIdx, nextMock } = useApp();
  const d = MD[mockIdx];
  return (
    <section id="mock" className="scene reveal">
      <div className="mock-in">
        <div className="mock-left">
          <span className="scene-tag" style={{ background: "#FFC737", color: "#0B0F14" }}>
            SCENE 04
          </span>
          <h2 className="mock-h2">
            MOCK
            <br />
            <span className="bl">INTERVIEW</span>
            <br />
            MODE
          </h2>
          <p className="mock-desc">
            AI plays the interviewer. You answer. Copilot scores your response and gives specific,
            actionable feedback — just like a real coaching session.
          </p>
          <div className="mock-btns">
            {MD.map((_, i) => (
              <motion.button
                key={i}
                className={"btn" + (i === mockIdx ? " y" : "")}
                onClick={() => setMockIdx(i)}
                style={{ minWidth: 48 }}
                whileHover={{ x: -2, y: -2 }}
                whileTap={{ scale: 0.95 }}
              >
                {i + 1}
              </motion.button>
            ))}
            <motion.button
              className="btn bk"
              onClick={() => nextMock(MD.length)}
              whileHover={{ x: -2, y: -2 }}
              whileTap={{ scale: 0.95 }}
            >
              Next →
            </motion.button>
          </div>
        </div>
        <div className="mock-right">
          <motion.div
            key={mockIdx + "-q"}
            className="mc mc-q"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="mc-label">AI ASKS ✦</div>
            <div className="mc-text">"{d.q}"</div>
          </motion.div>
          <motion.div
            key={mockIdx + "-a"}
            className="mc mc-a"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <div className="mc-label">YOUR ANSWER</div>
            <div className="mc-text">"{d.a}"</div>
          </motion.div>
          <motion.div
            key={mockIdx + "-f"}
            className="mc mc-fb"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <div className="fb-head">
              <div className="mc-label">AI FEEDBACK</div>
              <div className="score" style={{ color: d.sc >= 90 ? "#EF2B2D" : "#0B0F14" }}>
                {d.sc}/100
              </div>
            </div>
            <div className="mc-text">{d.fb}</div>
          </motion.div>
        </div>
        <MockInterviewPanel />
      </div>
    </section>
  );
}

/* ── ARCHITECTURE ── */
const NODES = [
  { id: "fe", label: "Next.js", sub: "Frontend", color: "#FFC737", x: 80, y: 150 },
  { id: "ws", label: "WebSocket", sub: "Real-time", color: "#F4EBDD", x: 240, y: 150 },
  { id: "api", label: "FastAPI", sub: "Backend", color: "#EF2B2D", x: 420, y: 150 },
  { id: "state", label: "Session State", sub: "Memory", color: "#FFC737", x: 600, y: 60 },
  { id: "pg", label: "PostgreSQL", sub: "Database", color: "#F4EBDD", x: 600, y: 240 },
  { id: "llm", label: "LLM", sub: "Generation", color: "#EF2B2D", x: 780, y: 60 },
  { id: "faiss", label: "FAISS", sub: "Pinecone", color: "#FFC737", x: 780, y: 240 },
];
const EDGES: [string, string][] = [
  ["fe", "ws"],
  ["ws", "api"],
  ["api", "state"],
  ["api", "pg"],
  ["api", "llm"],
  ["api", "faiss"],
];
const STACK = [
  "FastAPI",
  "WebSockets",
  "Whisper",
  "LLM",
  "FAISS",
  "PostgreSQL",
  "Next.js",
  "Docker",
  "LLaMA 3",
  "GitHub Actions",
];

export function Architecture() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [particles, setParticles] = useState<{ x: number; y: number; color: string }[]>(
    EDGES.map(() => ({ x: 0, y: 0, color: "#fff" })),
  );

  useEffect(() => {
    let raf = 0;
    const progress = EDGES.map((_, i) => i / EDGES.length);
    const tick = () => {
      const next = EDGES.map((e, i) => {
        progress[i] = (progress[i] + 0.004) % 1;
        const na = NODES.find((n) => n.id === e[0])!;
        const nb = NODES.find((n) => n.id === e[1])!;
        const t = progress[i];
        return { x: na.x + (nb.x - na.x) * t, y: na.y + (nb.y - na.y) * t, color: na.color };
      });
      setParticles(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section id="architecture" className="scene reveal">
      <span className="scene-tag" style={{ background: "#FFC737", color: "#0B0F14" }}>
        SCENE 05
      </span>
      <h2 className="arch-h2">
        <span className="c">SYSTEM</span>
        <br />
        <span className="y">ARCHITECTURE</span>
      </h2>
      <p className="arch-desc">
        A production-grade system: WebSockets for real-time data flow, session state for
        persistence, FAISS for semantic retrieval, and LLM inference for sub-second responses.
      </p>
      <div className="arch-graph">
        <svg
          ref={svgRef}
          className="arch-svg"
          viewBox="0 0 880 320"
          preserveAspectRatio="xMidYMid meet"
        >
          {EDGES.map((e, i) => {
            const na = NODES.find((n) => n.id === e[0])!;
            const nb = NODES.find((n) => n.id === e[1])!;
            return (
              <line
                key={i}
                x1={na.x}
                y1={na.y}
                x2={nb.x}
                y2={nb.y}
                stroke="#333"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            );
          })}
          {particles.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="5" fill={p.color}>
              <animate
                attributeName="opacity"
                values="0.3;1;0.3"
                dur="2s"
                repeatCount="indefinite"
              />
            </circle>
          ))}
          {NODES.map((n) => (
            <g key={n.id} transform={`translate(${n.x},${n.y})`}>
              <rect
                x="-58"
                y="-30"
                width="116"
                height="56"
                rx="10"
                fill="#111"
                stroke={n.color}
                strokeWidth="2.5"
              />
              <text
                textAnchor="middle"
                y="-4"
                fontFamily="'Black Han Sans',sans-serif"
                fontSize="13"
                fill={n.color}
              >
                {n.label}
              </text>
              <text
                textAnchor="middle"
                y="14"
                fontFamily="'DM Mono',monospace"
                fontSize="9"
                fill="#666"
              >
                {n.sub}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="marquee-outer">
        <div className="marquee-inner">
          {[...STACK, ...STACK, ...STACK].map((s, i) => (
            <span key={i} className="m-tag">
              {s} ✦
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── CTA ── */
export function CTA() {
  return (
    <section id="cta" className="scene reveal">
      <div className="cta-in">
        <h2 className="cta-h2">
          YOUR NEXT
          <br />
          <em>OFFER</em>
          <br />
          STARTS HERE.
        </h2>
        <div className="cta-r">
          <p>Upload your resume. Open a session. Speak. Let Copilot handle the rest.</p>
          <a href="#hero" className="btn bk" style={{ fontSize: "1.1rem", padding: "1rem 2rem" }}>
            GET STARTED ✦
          </a>
        </div>
      </div>
      <footer>
        <div className="logo">COPILOT ✦ 2026</div>
        <div className="stack">FastAPI · Whisper · LLM · Next.js · FAISS</div>
      </footer>
    </section>
  );
}

/* ── ALL ── */
export function AllScenes() {
  useReveal();
  return (
    <>
      <Hero />
      <Resume />
      <Interview />
      <AI />
      <Mock />
      <Architecture />
      <CTA />
    </>
  );
}
