// Lets shop owners "Add to home screen" (KOT screen, dashboard) with the Paytoken icon.
export default function manifest() {
  return {
    name: "Paytoken",
    short_name: "Paytoken",
    description: "Pay first. Collect with a token. No more khata.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#FFF8EF",
    theme_color: "#E8344F",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
