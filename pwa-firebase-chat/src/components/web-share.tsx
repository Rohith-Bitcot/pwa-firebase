"use client";
import React, { useState } from "react";
import Link from "next/link";

const WebShare: React.FC = () => {
  const [shareStatus, setShareStatus] = useState<string>("");

  const handleShare = async (type: "text" | "url" | "custom") => {
    if (!navigator.share) {
      setShareStatus("❌ Web Share API not supported on this browser.");
      return;
    }

    let shareData: ShareData = {};

    switch (type) {
      case "text":
        shareData = {
          title: "PWA Demo",
          text: "Check out this cool PWA feature!",
          url: window.location.href,
        };
        break;
      case "url":
        shareData = {
          title: "My PWA App",
          url: window.location.href,
        };
        break;
      case "custom":
        shareData = {
          title: "Amazing PWA Features",
          text: "I just discovered this Progressive Web App with awesome features like geolocation, Bluetooth, audio/video recording, and more!",
          url: window.location.origin,
        };
        break;
      default:
        shareData = {
          title: "PWA Demo",
          text: "Check out this app!",
          url: window.location.href,
        };
    }

    try {
      await navigator.share(shareData);
      setShareStatus("✅ Shared successfully!");
      setTimeout(() => setShareStatus(""), 3000);
    } catch (err: any) {
      if (err?.name === "AbortError") {
        setShareStatus("Share cancelled");
      } else {
        setShareStatus("❌ Error sharing content");
      }
      setTimeout(() => setShareStatus(""), 3000);
    }
  };

  return (
    <div
      style={{
        padding: "20px",
        maxWidth: "800px",
        margin: "0 auto",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Header with back button */}
      <div style={{ marginBottom: "30px" }}>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            color: "#4facfe",
            textDecoration: "none",
            fontSize: "16px",
            marginBottom: "20px",
          }}
        >
          <svg
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
            style={{ marginRight: "8px" }}
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back to Home
        </Link>
        <h1
          style={{
            fontSize: "32px",
            marginBottom: "10px",
            background: "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          Web Share API
        </h1>
        <p style={{ color: "#666", fontSize: "16px" }}>
          Share content from your app using the native share dialog on your
          device.
        </p>
      </div>

      {/* Share buttons */}
      <div style={{ marginBottom: "30px" }}>
        <h2 style={{ fontSize: "20px", marginBottom: "15px" }}>
          Try Different Share Options
        </h2>
        <div style={{ display: "grid", gap: "15px" }}>
          <button
            onClick={() => handleShare("text")}
            style={{
              padding: "16px 24px",
              fontSize: "16px",
              background: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
              color: "white",
              border: "none",
              borderRadius: "12px",
              cursor: "pointer",
              fontWeight: "600",
              boxShadow: "0 4px 15px rgba(79, 172, 254, 0.3)",
              transition: "transform 0.2s, box-shadow 0.2s",
              textAlign: "left",
            }}
            onMouseOver={(e) => {
              (e.target as HTMLButtonElement).style.transform =
                "translateY(-2px)";
              (e.target as HTMLButtonElement).style.boxShadow =
                "0 6px 20px rgba(79, 172, 254, 0.4)";
            }}
            onMouseOut={(e) => {
              (e.target as HTMLButtonElement).style.transform = "translateY(0)";
              (e.target as HTMLButtonElement).style.boxShadow =
                "0 4px 15px rgba(79, 172, 254, 0.3)";
            }}
          >
            📱 Share Text & URL
          </button>
          <button
            onClick={() => handleShare("url")}
            style={{
              padding: "16px 24px",
              fontSize: "16px",
              background: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
              color: "white",
              border: "none",
              borderRadius: "12px",
              cursor: "pointer",
              fontWeight: "600",
              boxShadow: "0 4px 15px rgba(67, 233, 123, 0.3)",
              transition: "transform 0.2s, box-shadow 0.2s",
              textAlign: "left",
            }}
            onMouseOver={(e) => {
              (e.target as HTMLButtonElement).style.transform =
                "translateY(-2px)";
              (e.target as HTMLButtonElement).style.boxShadow =
                "0 6px 20px rgba(67, 233, 123, 0.4)";
            }}
            onMouseOut={(e) => {
              (e.target as HTMLButtonElement).style.transform = "translateY(0)";
              (e.target as HTMLButtonElement).style.boxShadow =
                "0 4px 15px rgba(67, 233, 123, 0.3)";
            }}
          >
            🔗 Share Just URL
          </button>
          <button
            onClick={() => handleShare("custom")}
            style={{
              padding: "16px 24px",
              fontSize: "16px",
              background: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
              color: "white",
              border: "none",
              borderRadius: "12px",
              cursor: "pointer",
              fontWeight: "600",
              boxShadow: "0 4px 15px rgba(250, 112, 154, 0.3)",
              transition: "transform 0.2s, box-shadow 0.2s",
              textAlign: "left",
            }}
            onMouseOver={(e) => {
              (e.target as HTMLButtonElement).style.transform =
                "translateY(-2px)";
              (e.target as HTMLButtonElement).style.boxShadow =
                "0 6px 20px rgba(250, 112, 154, 0.4)";
            }}
            onMouseOut={(e) => {
              (e.target as HTMLButtonElement).style.transform = "translateY(0)";
              (e.target as HTMLButtonElement).style.boxShadow =
                "0 4px 15px rgba(250, 112, 154, 0.3)";
            }}
          >
            ✨ Share Custom Message
          </button>
        </div>
      </div>

      {/* Status message */}
      {shareStatus && (
        <div
          style={{
            padding: "16px",
            borderRadius: "12px",
            backgroundColor: shareStatus.includes("✅")
              ? "#d4edda"
              : shareStatus.includes("❌")
              ? "#f8d7da"
              : "#fff3cd",
            color: shareStatus.includes("✅")
              ? "#155724"
              : shareStatus.includes("❌")
              ? "#721c24"
              : "#856404",
            marginBottom: "30px",
            fontSize: "16px",
            fontWeight: "500",
          }}
        >
          {shareStatus}
        </div>
      )}

      {/* Info section */}
      <div
        style={{
          padding: "20px",
          borderRadius: "12px",
          backgroundColor: "#f8f9fa",
          marginTop: "30px",
        }}
      >
        <h3 style={{ fontSize: "18px", marginBottom: "10px" }}>
          ℹ️ About Web Share API
        </h3>
        <ul style={{ color: "#666", lineHeight: "1.8", paddingLeft: "20px" }}>
          <li>Works on mobile devices and some desktop browsers</li>
          <li>Uses the native share dialog of your operating system</li>
          <li>Requires HTTPS or localhost</li>
          <li>Can share text, URLs, and files</li>
          <li>
            User can choose their preferred sharing method (Messages, Email,
            Social Media, etc.)
          </li>
        </ul>
      </div>
    </div>
  );
};

export default WebShare;
