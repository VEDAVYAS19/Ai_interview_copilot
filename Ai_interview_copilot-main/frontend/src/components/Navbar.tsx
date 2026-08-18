"use client";

import { useEffect, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, History, LogOut, UserCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { useApp } from "@/store/app";

const secBgs: Record<string, string> = {
  hero: "#EF2B2D",
  resume: "#FFC737",
  interview: "#F4EBDD",
  ai: "#0B0F14",
  mock: "#EF2B2D",
  architecture: "#0B0F14",
  cta: "#EF2B2D",
};

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [bg, setBg] = useState("#EF2B2D");
  const [dark, setDark] = useState(false);
  const { authUser, setLoginOpen, clearAuthSession } = useApp();
  const router = useRouter();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 60);
      const ids = Object.keys(secBgs);
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= 80 && r.bottom >= 80) {
          setBg(secBgs[id]);
          setDark(id === "ai" || id === "architecture");
          break;
        }
      }
    };
    window.addEventListener("scroll", onScroll);
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const fg = dark ? "#F4EBDD" : "#0B0F14";

  return (
    <nav
      id="nav"
      className={scrolled ? "scrolled" : ""}
      style={{ background: scrolled ? bg : "transparent", borderColor: fg }}
    >
      <div
        className="nav-logo"
        style={{ color: fg, cursor: "pointer" }}
        onClick={() => router.push("/")}
      >
        COPILOT ✦
      </div>
      <div className="nav-links">
        <button
          onClick={() => router.push("/#resume")}
          style={{ background: "none", border: "none", color: fg, cursor: "pointer" }}
        >
          How it works
        </button>
        <button
          onClick={() => router.push("/#interview")}
          style={{ background: "none", border: "none", color: fg, cursor: "pointer" }}
        >
          Live Interview
        </button>
        <button
          onClick={() => router.push("/#architecture")}
          style={{ background: "none", border: "none", color: fg, cursor: "pointer" }}
        >
          Architecture
        </button>
      </div>
      {authUser ? (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className="nav-profile" style={{ color: fg, borderColor: fg }}>
              <UserCircle2 size={18} />
              <span>{authUser.email}</span>
              <ChevronDown size={15} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="nav-menu" sideOffset={10} align="end">
              <DropdownMenu.Label className="nav-menu-label">Signed in</DropdownMenu.Label>
              <DropdownMenu.Item
                className="nav-menu-item"
                onSelect={(event) => {
                  event.preventDefault();
                  router.push("/chat-history");
                }}
              >
                <History size={16} />
                Chat History
              </DropdownMenu.Item>
              <DropdownMenu.Item className="nav-menu-item" onSelect={() => clearAuthSession()}>
                <LogOut size={16} />
                Log out
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      ) : (
        <button
          className="nav-btn"
          onClick={() => setLoginOpen(true)}
          style={{
            background: dark ? "#F4EBDD" : "#F4EBDD",
            color: "#0B0F14",
            borderColor: "#0B0F14",
          }}
        >
          Sign In
        </button>
      )}
    </nav>
  );
}
