import { COMPANY } from "@/lib/site";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/api", "/autopay", "/welcome"] }],
    sitemap: `${COMPANY.site}/sitemap.xml`,
  };
}
