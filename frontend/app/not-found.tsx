import Link from "next/link";

export default function NotFound() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        background: "#fdfbf7",
        fontFamily: "system-ui, sans-serif",
        padding: 24,
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          background: "#ffedd5",
          color: "#ea580c",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.8rem",
          marginBottom: 16,
        }}
      >
        ⚡
      </div>
      <h1 style={{ fontSize: "2rem", fontWeight: 900, color: "#0f172a", margin: "0 0 8px" }}>
        Page Not Found
      </h1>
      <p style={{ color: "#64748b", maxWidth: 420, margin: "0 0 24px" }}>
        The page you are looking for does not exist or has been moved to the AI Creative Studio.
      </p>
      <Link
        href="/dashboard"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          background: "#ea580c",
          color: "#ffffff",
          padding: "10px 20px",
          borderRadius: 10,
          fontWeight: 700,
          textDecoration: "none",
          boxShadow: "0 4px 14px rgba(234, 88, 12, 0.25)",
        }}
      >
        Return to Creative Studio →
      </Link>
    </div>
  );
}
