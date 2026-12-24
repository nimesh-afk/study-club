import type { MetadataRoute } from "next";

// Lets people add Study Club to their home screen and open it like an app.
// No service worker: the app needs the internet, and nothing is kept offline.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Study Club",
    short_name: "Study Club",
    description: "Daily practice for Year 12 Biology, Chemistry, Physics, Psychology, General Maths, Methods and Specialist Maths.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
