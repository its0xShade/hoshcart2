import { ImageResponse } from "next/og";

export const alt = "HooshCard — Instant AI Accounts & OTP Vault";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #060812 0%, #0d1630 52%, #070b18 100%)",
          position: "relative",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 560,
            height: 560,
            borderRadius: "999px",
            background: "radial-gradient(circle, rgba(0,113,227,0.42) 0%, rgba(0,113,227,0) 70%)",
            top: -120,
            right: -60,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 480,
            height: 480,
            borderRadius: "999px",
            background: "radial-gradient(circle, rgba(88,86,214,0.38) 0%, rgba(88,86,214,0) 70%)",
            bottom: -140,
            left: -40,
            display: "flex",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "56px 72px",
            borderRadius: 44,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.16)",
            boxShadow: "0 30px 90px rgba(0,0,0,0.45)",
          }}
        >
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: 24,
              background: "linear-gradient(145deg, #3aa0ff 0%, #0071e3 48%, #5856d6 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 18px 40px rgba(0,113,227,0.5)",
              marginBottom: 28,
            }}
          >
            <svg width="46" height="46" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3.2c.5 3.9 2.1 5.5 6 6-3.9.5-5.5 2.1-6 6-.5-3.9-2.1-5.5-6-6 3.9-.5 5.5-2.1 6-6Z"
                fill="#ffffff"
              />
              <circle cx="18.2" cy="17.4" r="1.7" fill="#ffffff" opacity="0.88" />
            </svg>
          </div>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
              marginBottom: 18,
              display: "flex",
            }}
          >
            HooshCard
          </div>
          <div
            style={{
              fontSize: 28,
              fontWeight: 500,
              color: "rgba(235,235,245,0.78)",
              marginBottom: 34,
              display: "flex",
            }}
          >
            Instant AI Accounts · Live OTP Vault · Warranty
          </div>
          <div style={{ display: "flex", gap: 14 }}>
            {["ChatGPT Plus", "Claude Pro", "Cursor Pro", "Perplexity Pro"].map((name) => (
              <div
                key={name}
                style={{
                  padding: "10px 22px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.18)",
                  fontSize: 18,
                  fontWeight: 600,
                  color: "#e8f2ff",
                  display: "flex",
                }}
              >
                {name}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
