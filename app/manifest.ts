import type { MetadataRoute } from "next";

/** What a phone needs to keep the library on its home screen as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", start_url: "/", scope: "/", display: "standalone",
    name: "VBF x Judo Video Library", short_name: "VBF Judo", description: "Match videos of the VBF judoka.",
    background_color: "#0a2566", theme_color: "#0a2566",
    icons: [
      { src: "/app/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app/icon-512.png", sizes: "512x512", type: "image/png" },
      // Android cuts this one into a circle or a rounded square, so the logo keeps clear of the edge.
      { src: "/app/icon-round.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
