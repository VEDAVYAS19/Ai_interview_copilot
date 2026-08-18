"use client";

import { AnimatePresence, motion } from "framer-motion";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { signInWithPopup } from "firebase/auth";
import { Chrome } from "lucide-react";

import { fetchCurrentUser, register, signIn, loginWithFirebase } from "@/lib/api";
import { firebaseAuth, googleProvider } from "@/lib/firebase";
import { useApp } from "@/store/app";

export function Login() {
  const { loginOpen, setLoginOpen, setAuthSession } = useApp();
  const [tab, setTab] = useState<"l" | "r">("l");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (tab === "r") {
        await register(email, password);
      }

      const session = await signIn(email, password);
      const currentUser = await fetchCurrentUser(session.access_token);
      setAuthSession(
        { id: currentUser.user_id || Date.now(), email: currentUser.email || email },
        session.access_token,
      );
      setLoginOpen(false);
      toast.success(tab === "r" ? "Account created and signed in." : "Signed in successfully.");
    } catch (authError) {
      const message = authError instanceof Error ? authError.message : "Authentication failed.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setLoading(true);
    setError("");

    try {
      const result = await signInWithPopup(firebaseAuth, googleProvider);
      const idToken = await result.user.getIdToken();
      const session = await loginWithFirebase(idToken);
      const currentUser = await fetchCurrentUser(session.access_token);
      setAuthSession(
        {
          id: currentUser.user_id,
          email: currentUser.email || result.user.email || "Signed in user",
        },
        session.access_token,
      );
      setLoginOpen(false);
      toast.success("Signed in with Google.");
    } catch (authError) {
      const message = authError instanceof Error ? authError.message : "Google sign-in failed.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {loginOpen && (
        <motion.div
          id="login"
          className="open"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          <button className="l-back" onClick={() => setLoginOpen(false)}>
            ← COPILOT ✦
          </button>
          <div className="l-star-tl">✦</div>
          <div className="l-star-br">✦</div>
          <motion.div
            className="l-card"
            initial={{ y: 40, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="l-toggle">
              <button
                className={"l-tab" + (tab === "l" ? " active" : "")}
                onClick={() => setTab("l")}
              >
                SIGN IN
              </button>
              <button
                className={"l-tab" + (tab === "r" ? " active" : "")}
                onClick={() => setTab("r")}
              >
                REGISTER
              </button>
            </div>
            <AnimatePresence mode="wait">
              <motion.h1
                key={tab}
                className="l-h1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                dangerouslySetInnerHTML={{
                  __html: tab === "l" ? "WELCOME<br/>BACK." : "LET'S<br/>BEGIN.",
                }}
              />
            </AnimatePresence>
            <form onSubmit={handleSubmit}>
              <label className="f-label">EMAIL</label>
              <input
                className="f-input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
              <label className="f-label">PASSWORD</label>
              <input
                className="f-input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
              {error ? (
                <div className="l-error">{error}</div>
              ) : (
                <div className="l-copy">
                  Use your account to upload resumes, launch live interview mode, and start mock
                  sessions.
                </div>
              )}
              <motion.button
                className="l-submit"
                type="submit"
                whileHover={{ x: -2, y: -2 }}
                whileTap={{ scale: 0.97 }}
                disabled={loading}
              >
                {loading ? "PLEASE WAIT..." : tab === "l" ? "SIGN IN →" : "CREATE ACCOUNT →"}
              </motion.button>
              <motion.button
                type="button"
                onClick={handleGoogleLogin}
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                disabled={loading}
                style={{
                  width: "100%",
                  marginTop: 14,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: "2px solid #0B0F14",
                  background: "linear-gradient(180deg, #fff 0%, #f7f7f7 100%)",
                  color: "#0B0F14",
                  fontFamily: "'DM Sans', sans-serif",
                  fontWeight: 700,
                  letterSpacing: ".03em",
                  boxShadow: "4px 4px 0 #0B0F14",
                  cursor: loading ? "wait" : "pointer",
                  opacity: loading ? 0.7 : 1,
                }}
              >
                <Chrome size={18} />
                Continue with Google
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
