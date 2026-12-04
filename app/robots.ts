import type { MetadataRoute } from "next";
import { AI_CRAWLERS, SEARCH_ENGINES } from "@/lib/bots";

/**
 * Search engines may index the public job pages so roles can be found.
 * Every other crawler, AI crawlers by name included, is asked to stay out.
 * The proxy (proxy.ts) enforces this for crawlers that ignore it.
 */
export default function robots(): MetadataRoute.Robots {
  const privatePaths = ["/api/", "/admin", "/me", "/employer", "/candidates/", "/companies", "/signin", "/signup"];
  return {
    rules: [
      { userAgent: [...SEARCH_ENGINES], allow: ["/", "/jobs"], disallow: privatePaths },
      { userAgent: [...AI_CRAWLERS], disallow: "/" },
      { userAgent: "*", disallow: "/" },
    ],
  };
}
