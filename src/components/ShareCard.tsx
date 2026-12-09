/**
 * Share Card — generates a "My Shake Stats" image card.
 * Uses html2canvas dynamically on click to keep initial bundle small.
 */

import { useRef, useState } from "react";
import type { ShakeStats, Achievement } from "../lib/storage";

interface Props {
  stats: ShakeStats;
  achievements: Achievement[];
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

export function ShareCard({ stats, achievements }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);

  const unlockedCount = achievements.filter((a) => a.unlockedAt !== null).length;

  async function handleShare() {
    if (!cardRef.current) return;
    setGenerating(true);

    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: "#000000",
        scale: 2,
      });

      /* Try native share first, fall back to download */
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );

      if (blob && navigator.share) {
        const file = new File([blob], "shake-stats.png", { type: "image/png" });
        await navigator.share({
          title: "My Shake Stats",
          text: "I shook my device " + stats.totalShakes + " times. Beat that.",
          files: [file],
        });
      } else {
        /* Download fallback */
        const url = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.download = "shake-stats.png";
        link.href = url;
        link.click();
      }
    } catch {
      /* User cancelled share or error */
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div>
      {/* The card to be captured */}
      <div
        ref={cardRef}
        style={{
          background: "#000",
          border: "1px solid #00ff4144",
          padding: "1.2rem",
          fontFamily: "monospace",
          color: "#00ff41",
        }}
      >
        <div style={{
          textAlign: "center",
          fontSize: "0.55rem",
          letterSpacing: "4px",
          color: "#24cc52",
          marginBottom: "0.6rem",
        }}>
          SHAKE TO UNMUTE -- MY STATS
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0.5rem",
          marginBottom: "0.8rem",
        }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
              {stats.totalShakes.toLocaleString()}
            </div>
            <div style={{ fontSize: "0.5rem", color: "#38d968", letterSpacing: "2px" }}>
              TOTAL SHAKES
            </div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
              {Math.round(stats.maxVolume)}%
            </div>
            <div style={{ fontSize: "0.5rem", color: "#38d968", letterSpacing: "2px" }}>
              MAX VOLUME
            </div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
              {formatDuration(stats.longestStreakMs)}
            </div>
            <div style={{ fontSize: "0.5rem", color: "#38d968", letterSpacing: "2px" }}>
              LONGEST STREAK
            </div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
              {unlockedCount}/{achievements.length}
            </div>
            <div style={{ fontSize: "0.5rem", color: "#38d968", letterSpacing: "2px" }}>
              ACHIEVEMENTS
            </div>
          </div>
        </div>

        {/* Show unlocked achievement icons */}
        {unlockedCount > 0 && (
          <div style={{
            textAlign: "center",
            fontSize: "1.2rem",
            letterSpacing: "4px",
            marginBottom: "0.5rem",
          }}>
            {achievements.filter((a) => a.unlockedAt).map((a) => a.icon).join(" ")}
          </div>
        )}

        <div style={{
          textAlign: "center",
          fontSize: "0.45rem",
          color: "#24cc52",
          letterSpacing: "3px",
        }}>
          BUILT BY ARNOLD WENDER -- SHAKE TO UNMUTE v6.6.6
        </div>
      </div>

      {/* Share button */}
      <button
        type="button"
        onClick={handleShare}
        disabled={generating}
        style={{
          width: "100%",
          marginTop: "0.5rem",
          background: "transparent",
          border: "1px solid #00ff4155",
          color: "#38d968",
          fontFamily: "monospace",
          fontSize: "0.65rem",
          padding: "0.6rem",
          cursor: "pointer",
          letterSpacing: "2px",
        }}
      >
        {generating ? "CAPTURING STATS..." : "DOWNLOAD / SHARE STATS CARD"}
      </button>
    </div>
  );
}
