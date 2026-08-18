"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { exchangeGoogleCode, fetchCurrentUser } from "@/lib/api";
import { useApp } from "@/store/app";

function GoogleOAuthCallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const setAuthSession = useApp((s) => s.setAuthSession);
  const [status, setStatus] = useState("Completing Google sign-in...");

  useEffect(() => {
    const code = params.get("code");
    const error = params.get("error");

    async function complete() {
      if (error) {
        toast.error(
          error === "invalid_email_domain"
            ? "Only @gmail.com accounts are allowed for Google sign-in."
            : "Google sign-in failed.",
        );
        router.replace("/");
        return;
      }

      if (!code) {
        toast.error("Missing Google authorization code.");
        router.replace("/");
        return;
      }

      try {
        setStatus("Exchanging code...");
        const tokenResp = await exchangeGoogleCode(code);
        setStatus("Loading profile...");
        const currentUser = await fetchCurrentUser(tokenResp.access_token);
        setAuthSession(
          {
            id: currentUser.user_id,
            email: currentUser.email,
          },
          tokenResp.access_token,
        );
        toast.success("Signed in with Google.");
        router.replace("/");
      } catch (err) {
        const message = err instanceof Error ? err.message : "Google sign-in failed.";
        toast.error(message);
        router.replace("/");
      }
    }

    complete();
  }, [params, router, setAuthSession]);

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#EF2B2D",
        color: "#0B0F14",
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      <div
        style={{
          background: "#F4EBDD",
          border: "4px solid #0B0F14",
          padding: "2rem 2.5rem",
          boxShadow: "8px 8px 0 #0B0F14",
        }}
      >
        <h1
          style={{
            fontFamily: "'Black Han Sans', sans-serif",
            fontSize: "2rem",
            marginBottom: "0.75rem",
          }}
        >
          Google Sign-In
        </h1>
        <p>{status}</p>
      </div>
    </main>
  );
}

export default function GoogleOAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            background: "#EF2B2D",
            color: "#0B0F14",
          }}
        >
          Completing Google sign-in...
        </main>
      }
    >
      <GoogleOAuthCallbackInner />
    </Suspense>
  );
}
