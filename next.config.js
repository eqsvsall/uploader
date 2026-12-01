// host publik blob: <storeId>.public.blob.vercel-storage.com
function blobHost() {
  const t = process.env.BLOB_READ_WRITE_TOKEN || "";
  const id = t.split("_")[3] || (process.env.BLOB_STORE_ID || "").replace(/^store_/, "");
  return id ? `${id.toLowerCase()}.public.blob.vercel-storage.com` : "";
}

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  async rewrites() {
    const host = blobHost();
    if (!host) return [];
    // domain sendiri: /abc123.jpg -> file di blob
    return [{ source: "/:file([a-z0-9]{8,16}\\.[a-z0-9]{1,8})", destination: `https://${host}/:file` }];
  },
  async headers() {
    return [
      {
        source: "/:file([a-z0-9]{8,16}\\.[a-z0-9]{1,8})",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Content-Security-Policy", value: "sandbox; default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};
