import Link from "next/link";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#EF2B2D",
        fontFamily: "'Black Han Sans', sans-serif",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <h1 style={{ fontSize: "7rem", color: "#0B0F14" }}>404</h1>
        <Link
          href="/"
          style={{
            color: "#0B0F14",
            textDecoration: "underline",
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
