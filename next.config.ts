const headers = [
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // YouTube's player needs the site's origin as referrer; invite tokens in paths must not leak.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];
export default {
  redirects: async () => [{ source: "/people", destination: "/staff", permanent: false }],
  poweredByHeader: false, headers: async () => [
    { source: "/:path*", headers },
    { source: "/app/:file.apk", headers: [{ key: "Content-Type", value: "application/vnd.android.package-archive" }] },
  ] };
