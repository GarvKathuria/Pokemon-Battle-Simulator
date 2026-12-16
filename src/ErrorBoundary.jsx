import React from "react";

/** Shows a friendly message instead of a blank page if anything crashes while rendering. */
export class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Game crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          padding: 24,
          textAlign: "center",
          fontFamily: "'Press Start 2P', monospace",
          color: "#ccc",
        }}
      >
        <div style={{ fontSize: 40 }}>😵</div>
        <div style={{ fontSize: 14, color: "#FFD54F" }}>Something went wrong</div>
        <code
          style={{ fontSize: 10, color: "#ff8a80", maxWidth: 600, lineHeight: 1.8, wordBreak: "break-word" }}
        >
          {String(this.state.error?.message || this.state.error)}
        </code>
        <button
          onClick={() => location.reload()}
          style={{
            fontFamily: "inherit",
            fontSize: 11,
            padding: "12px 24px",
            borderRadius: 10,
            border: "1.5px solid #FFD54F",
            background: "rgba(255,213,79,0.1)",
            color: "#FFD54F",
            cursor: "pointer",
          }}
        >
          RELOAD
        </button>
      </div>
    );
  }
}
