import { ImageResponse } from "next/og";

// The picture shown when a student shares /try.
export const alt = "Get it wrong. It'll be back.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#ffec80", color: "#18233a" }}>
        <div style={{ fontSize: 40 }}>Study Club</div>
        <div style={{ fontSize: 112, lineHeight: 1.05, letterSpacing: -3, maxWidth: 900 }}>Get it wrong. It&apos;ll be back.</div>
        <div style={{ fontSize: 38 }}>Try three Year 12 questions</div>
      </div>
    ),
    size,
  );
}
