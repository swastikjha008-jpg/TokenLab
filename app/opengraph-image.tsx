import { ImageResponse } from "next/og";

export const alt = "TokenLab — Every token counts.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const COLORS = ["#78b8f9", "#5667ff", "#9d7bff", "#4fd1a5", "#f5b14a", "#ff7a9c"];
const WORDS = ["Every", " token", " counts", "."];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 96,
          background: "radial-gradient(70% 90% at 50% 0%, #15163a 0%, #000 70%)",
          color: "#fff",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, letterSpacing: 6, color: "#9a9aaa", textTransform: "uppercase" }}>
          TokenLab
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 112, fontWeight: 700, letterSpacing: -4 }}>
          {WORDS.map((w, i) => (
            <span
              key={w}
              style={{
                background: `${COLORS[i]}30`,
                borderBottom: `6px solid ${COLORS[i]}`,
                padding: "0 12px",
                marginRight: 4,
                whiteSpace: "pre",
              }}
            >
              {w}
            </span>
          ))}
        </div>
        <div style={{ marginTop: 40, fontSize: 34, color: "#9a9aaa" }}>
          Visualize tokens. Compare models. Estimate cost.
        </div>
      </div>
    ),
    size,
  );
}
