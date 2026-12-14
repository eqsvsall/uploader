import axios from "axios";
import FormData from "form-data";

export const runtime = "nodejs";

// batas aman fungsi serverless vercel (free tier ~4.5mb body)
const MAX = 4.5 * 1024 * 1024;
const BLOCKED = /\.(exe|msi|bat|cmd|com|scr|vbs|ps1|dll|lnk|hta|jar|html?|xhtml|svg|xml|js|mjs)$/i;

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
    if (limited(ip)) {
      return Response.json({ error: "terlalu banyak upload, coba lagi 10 menit lagi" }, { status: 429 });
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") {
      return Response.json({ error: "file tidak ditemukan" }, { status: 400 });
    }
    if (file.size > MAX) {
      return Response.json({ error: "file lebih dari 4.5 mb" }, { status: 400 });
    }
    if (BLOCKED.test(file.name || "")) {
      return Response.json({ error: "tipe file ini tidak diizinkan" }, { status: 400 });
    }

    // cari server gofile yang lagi kosong
    const serverRes = await axios.get("https://api.gofile.io/servers");
    if (serverRes.data.status !== "ok") {
      throw new Error("gagal mendapatkan server gofile");
    }
    const server = serverRes.data.data.servers[0].name;

    // teruskan file ke gofile
    const buffer = Buffer.from(await file.arrayBuffer());
    const upstream = new FormData();
    upstream.append("file", buffer, { filename: file.name || "file", contentType: file.type || "application/octet-stream" });

    const uploadUrl = `https://${server}.gofile.io/contents/uploadfile`;
    const response = await axios.post(uploadUrl, upstream, {
      headers: upstream.getHeaders(),
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });

    if (response.data.status !== "ok") {
      throw new Error("upload ke gofile gagal: " + response.data.status);
    }

    const data = response.data.data;
    return Response.json({
      downloadPage: data.downloadPage,
      fileId: data.fileId,
      name: file.name,
      size: file.size,
    });
  } catch (e) {
    return Response.json({ error: e.message || "upload gagal" }, { status: 500 });
  }
}
