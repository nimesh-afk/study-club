import { ImageResponse } from "next/og";

// The picture shown when someone shares the front page.
export const alt = "Study Club: know how study is really going, every week";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffffff", color: "#18233a", position: "relative" }}>
        <div style={{ position: "absolute", left: 130, top: 0, width: 3, height: 630, background: "#d9434f" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 80px 60px 180px" }}>
          <div style={{ fontSize: 40, color: "#1d3c9e" }}>Study Club</div>
          <div style={{ fontSize: 84, lineHeight: 1.1, letterSpacing: -2 }}>Know how study is really going, every week</div>
          <div style={{ fontSize: 34 }}>Year 12 practice, and a waitlist for a real mentor</div>
        </div>
      </div>
    ),
    size,
  );
}
