import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./landing.css";
import { AuthProvider } from "../context/AuthContext";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
  themeColor: "#dc5309",
};

export const metadata: Metadata = {
  title: "Zorvyn AI – Autonomous Social Media Agent",
  description:
    "Zorvyn AI finds what’s trending in your niche, writes high-converting captions, generates studio visuals, and publishes across Instagram, Facebook, and LinkedIn.",
  icons: {
    icon: "/zorvyn-logo.svg",
    apple: "/zorvyn-logo.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/svg+xml" href="/zorvyn-logo.svg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=DM+Sans:wght@400;500;700&family=Space+Grotesk:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
