import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Study Club",
  description: "Daily practice for Year 12 Biology, Chemistry, Physics, Psychology, General Maths, Methods and Specialist Maths.",
  // Opens without the browser's bars from an iPhone or iPad home screen.
  appleWebApp: { capable: true, title: "Study Club", statusBarStyle: "default" },
};

// "cover" lets the page reach the bottom edge of the phone; the tab bar and buttons there
// leave room for the home bar themselves (env(safe-area-inset-bottom)). Zooming stays on.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-AU"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
