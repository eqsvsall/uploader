import { handleUpload } from "@vercel/blob/client";

const MAX = 5 * 1024 * 1024;
const BLOCKED = /\.(exe|msi|bat|cmd|com|scr|vbs|ps1|dll|lnk|hta|jar)$/i;

// pembatas sederhana per ip (best effort, per instance)
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > 20;
}

export async function POST(req) {
  const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim();
  try {
    const body = await req.json();
    const res = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (limited(ip)) throw new Error("terlalu banyak upload, coba lagi 10 menit lagi");
        if (BLOCKED.test(pathname)) throw new Error("tipe file ini tidak diizinkan");
        return {
          maximumSizeInBytes: MAX,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(res);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}
