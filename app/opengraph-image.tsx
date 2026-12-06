import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Holiday Atlas — public holidays around the world";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{
      display: "flex", flexDirection: "column", justifyContent: "center",
      width: "100%", height: "100%", padding: 85, color: "#101b37",
      background: "linear-gradient(125deg, #f7f9ff, #dce7ff)",
    }}>
      <div style={{ display: "flex", fontSize: 42, color: "#263db4", marginBottom: 28 }}>Holiday Atlas</div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 92, fontWeight: 700, lineHeight: 1.05 }}>
        <span>Public holidays</span>
        <span>around the world</span>
      </div>
      <div style={{ display: "flex", fontSize: 34, marginTop: 35, color: "#465272" }}>Interactive globe and country calendars</div>
    </div>,
    size,
  );
}
