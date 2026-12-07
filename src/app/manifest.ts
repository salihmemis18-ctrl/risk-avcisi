import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Risk Avcısı",
    short_name: "Risk Avcısı",
    description: "Riski bul. Kapat. Kanıtla. Kurumlar için saha taraması, eylem takibi ve deprem anı yoklaması.",
    lang: "tr",
    dir: "ltr",
    start_url: "/panel",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b0b0b",
    theme_color: "#0b0b0b",
    categories: ["business", "productivity", "education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Nabız", short_name: "Nabız", url: "/nabiz", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Saha taraması", short_name: "Saha", url: "/saha", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
