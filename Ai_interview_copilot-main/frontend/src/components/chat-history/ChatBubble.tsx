"use client";

import { motion } from "framer-motion";

export function ChatBubble({
  role,
  message,
  createdAt,
}: {
  role: "user" | "ai";
  message: string;
  createdAt?: string | null;
}) {
  const isUser = role === "user";

  return (
    <motion.div
      className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
    >
      <div
        className={`max-w-[min(88%,46rem)] rounded-[22px] border-[3px] px-4 py-3 shadow-[6px_6px_0_#0B0F14] transition-transform duration-200 hover:-translate-y-1 ${
          isUser ? "border-cream bg-red text-cream" : "border-black bg-cream text-black"
        }`}
      >
        <div
          className={`font-mono text-[10px] uppercase tracking-[0.28em] ${isUser ? "text-cream/70" : "text-black/55"}`}
        >
          {role === "user" ? "User" : "AI"}
          {createdAt ? ` · ${new Date(createdAt).toLocaleString()}` : ""}
        </div>
        <p
          className={`mt-2 whitespace-pre-wrap font-sans text-sm leading-6 ${isUser ? "text-cream" : "text-black"}`}
        >
          {message}
        </p>
      </div>
    </motion.div>
  );
}
