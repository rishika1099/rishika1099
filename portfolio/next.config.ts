import type { NextConfig } from "next";

// Sent with every response. None of these touch how the site's own scripts or
// styles load, so none of them can break a page; each closes one door.
const securityHeaders = [
  // Nobody else can put the site in a frame, which is how clickjacking works:
  // an invisible atelier laid over a button on someone else's page. The site's
  // own frames (a PDF attachment opened in the lightbox) are same-origin and
  // still allowed.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // The same rule for browsers that read the newer header, plus three
  // directives that only ever matter to injected markup: no <base> pointing
  // links elsewhere, no plugins, no form posting its contents to another site.
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
  // other sites see that a visitor came from rishika-m.com, never the full
  // address of the page they were on
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // the site uses none of these, so no page on it (or anything injected into
  // one) can ask for them
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

// The public pages, served from Netlify's cache rather than rendered for every
// visit. Every page was rendered on each request, and with a handful of
// visitors a day the function was usually asleep: a first visit waited 3 to 5
// seconds for it to wake before any HTML arrived, and the home page then woke
// more of them prefetching the other pages. Nothing on these pages depends on
// who is asking (the guestbook, reactions and view counts load in the browser),
// so one cached copy serves everyone. Fresh for a minute, then served as it is
// while a new copy renders in the background. A save in the atelier or any
// edit room purges the tag (lib/adminAuth.ts), so edits still show at once,
// and every deploy starts the cache empty.
const PAGES_CACHE_TAG = "pages";
const pageCache = [
  { key: "Netlify-CDN-Cache-Control", value: "public, max-age=60, stale-while-revalidate=604800, durable" },
  { key: "Netlify-Cache-Tag", value: PAGES_CACHE_TAG },
];
const PUBLIC_PAGES = [
  "/",
  "/about",
  "/work",
  "/contact",
  "/now",
  "/recruiter",
  "/resume/print",
  "/blog",
  "/blog/photography",
  "/blog/poems",
  "/blog/technical",
  "/blog/technical/under-the-hood",
  // a post, but not the edit room that shares its place in the path
  "/blog/technical/:slug((?!edit$)[^/]+)",
  "/blog/technical/p/:slug",
];

const nextConfig: NextConfig = {
  // no "X-Powered-By: Next.js", which only helps someone matching the site to
  // a published vulnerability
  poweredByHeader: false,
  // The embedding model (lib/minilm.ts) finds its WebAssembly file beside its own
  // code, so it stays a package, and that file and the model go along with every
  // route that can search.
  serverExternalPackages: ["onnxruntime-web"],
  outputFileTracingIncludes: Object.fromEntries(
    ["/api/search-projects", "/api/related-projects", "/api/project-map", "/api/search-articles", "/api/tailor"].map((route) => [
      route,
      [
        "./models/minilm/*",
        "./node_modules/onnxruntime-web/dist/ort.node.min.mjs",
        "./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs",
        "./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm",
      ],
    ]),
  ),
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.dog.ceo" },
      { protocol: "https", hostname: "cataas.com" },
      { protocol: "https", hostname: "img.icons8.com", pathname: "/color-pixels/**" },
    ],
    minimumCacheTTL: 86400,
    formats: ["image/webp"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/photos/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      ...PUBLIC_PAGES.map((source) => ({ source, headers: pageCache })),
      // Netlify leaves the query out of its cache key unless told, so every role
      // link got whichever role was saved first. The one page the server renders
      // differently by query; the others read theirs in the browser.
      { source: "/recruiter", headers: [{ key: "Netlify-Vary", value: "query=role" }] },
    ];
  },
};

export default nextConfig;
