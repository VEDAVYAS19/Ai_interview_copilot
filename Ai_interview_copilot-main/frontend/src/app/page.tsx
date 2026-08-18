"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { CustomCursor } from "@/components/CustomCursor";
import { Login } from "@/components/Login";
import { Navbar } from "@/components/Navbar";
import { AllScenes } from "@/components/Scenes";
import { StartScreen } from "@/components/StartScreen";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { fetchCurrentUser } from "@/lib/api";
import { initFirebaseAnalytics } from "@/lib/firebase";
import { useApp } from "@/store/app";
import { Toaster } from "@/components/ui/sonner";

export default function HomePage() {
  const started = useApp((s) => s.started);
  const authToken = useApp((s) => s.authToken);
  const authUser = useApp((s) => s.authUser);
  const setAuthSession = useApp((s) => s.setAuthSession);
  const clearAuthSession = useApp((s) => s.clearAuthSession);

  useSmoothScroll(started);

  useEffect(() => {
    void initFirebaseAnalytics();
  }, []);

  useEffect(() => {
    // If a token is present in the URL (after Google OAuth), use it to sign-in
    const search =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const tokenFromUrl = search ? search.get("token") : null;
    const errorFromUrl = search ? search.get("error") : null;
    if (tokenFromUrl) {
      // remove token from URL
      const url = new URL(window.location.href);
      url.searchParams.delete("token");
      window.history.replaceState({}, document.title, url.toString());
      setAuthSession({ id: 0, email: "Signing in..." }, tokenFromUrl);
    }

    if (errorFromUrl) {
      const url = new URL(window.location.href);
      url.searchParams.delete("error");
      window.history.replaceState({}, document.title, url.toString());
      if (errorFromUrl === "oauth_not_configured") {
        toast.error("Google OAuth is not configured on the server.");
      } else if (errorFromUrl === "invalid_email_domain") {
        toast.error("Only @gmail.com accounts are allowed for Google sign-in.");
      } else {
        toast.error("Google sign-in failed.");
      }
    }

    if (!authToken) return;

    let active = true;

    fetchCurrentUser(authToken)
      .then((currentUser) => {
        if (!active) return;
        setAuthSession(
          {
            id: currentUser.user_id,
            email: currentUser.email || authUser?.email || "Signed in user",
          },
          authToken,
        );
      })
      .catch(() => {
        if (active) {
          clearAuthSession();
        }
      });

    return () => {
      active = false;
    };
  }, [authToken, authUser?.email, clearAuthSession, setAuthSession]);

  return (
    <>
      <CustomCursor />
      <StartScreen />
      <div id="wrap" className={started ? "on" : ""}>
        <Navbar />
        <AllScenes />
      </div>
      <Login />
      <Toaster position="top-right" richColors closeButton />
    </>
  );
}
