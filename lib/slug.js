// Short shop links like /ravi-tea. Words used by the website's own pages can't be shop links.
export const RESERVED = new Set([
  "about", "admin", "autopay", "poster", "shop-agreement", "api", "contact", "dashboard", "features", "login", "pricing", "privacy", "refer", "refund-policy",
  "roadmap", "s", "t", "terms", "welcome", "why-paytoken", "paytoken", "help", "support", "demo", "shop", "shops", "static", "public",
]);

export function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

export const validSlug = (s) => typeof s === "string" && /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(s) && !s.includes("--") && !RESERVED.has(s);
