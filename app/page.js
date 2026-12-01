"use client";

import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";

const MAX = 5 * 1024 * 1024;
const BLOCKED = /\.(exe|msi|bat|cmd|com|scr|vbs|ps1|dll|lnk|hta|jar|html?|xhtml|svg|xml|js|mjs)$/i;

function randomName(file) {
  const m = /\.([a-z0-9]{1,8})$/i.exec(file.name);
  const ext = m ? m[1].toLowerCase() : "bin";
  const a = new Uint8Array(10);
  crypto.getRandomValues(a);
  const id = Array.from(a, (x) => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join("");
  return id + "." + ext;
}
const KEY = "uploader-history";

function size(n) {
  if (n < 1024) return n + " b";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " kb";
  return (n / 1024 / 1024).toFixed(1) + " mb";
}

export default function Home() {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(null); // { name, pct }
  const [err, setErr] = useState("");
  const [over, setOver] = useState(false);
  const [copied, setCopied] = useState("");
  const input = useRef(null);

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem(KEY) || "[]"));
    } catch {}
  }, []);

  function save(next) {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next.slice(0, 50)));
    } catch {}
  }

  async function send(file) {
    setErr("");
    if (!file) return;
    if (file.size > MAX) return setErr("file terlalu besar, maksimal 5 mb");
    if (file.size === 0) return setErr("file kosong");
    if (BLOCKED.test(file.name)) return setErr("tipe file ini tidak diizinkan");
    setBusy({ name: file.name, pct: 0 });
    try {
      const b = await upload(randomName(file), file, {
        access: "public",
        handleUploadUrl: "/api/upload",
        onUploadProgress: ({ percentage }) =>
          setBusy({ name: file.name, pct: Math.round(percentage) }),
      });
      save([{ url: window.location.origin + "/" + b.pathname, name: file.name, size: file.size, at: Date.now() }, ...items]);
    } catch (e) {
      setErr(e.message || "upload gagal, coba lagi");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function copy(url) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(""), 1600);
    } catch {
      window.prompt("salin link ini", url);
    }
  }

  function forget(url) {
    save(items.filter((i) => i.url !== url));
  }

  return (
    <main className="wrap">
      <header className="top">
        <span className="logo">kirim file</span>
        <span className="tag">maks 5 mb · link permanen</span>
      </header>

      <section className="hero">
        <h1>upload, salin link, selesai.</h1>
        <p className="lead">tanpa akun. file kamu dapat link langsung yang bisa dibuka siapa saja.</p>
      </section>

      <section
        className={"drop" + (over ? " over" : "") + (busy ? " busy" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          send(e.dataTransfer.files?.[0]);
        }}
      >
        <input
          ref={input}
          id="f"
          type="file"
          hidden
          onChange={(e) => send(e.target.files?.[0])}
        />
        {busy ? (
          <div className="prog" role="status">
            <div className="pname">{busy.name}</div>
            <div className="bar">
              <i style={{ transform: `scaleX(${busy.pct / 100})` }} />
            </div>
            <div className="pnum">{busy.pct}%</div>
          </div>
        ) : (
          <>
            <p className="big">taruh file di sini</p>
            <label htmlFor="f" className="btn" tabIndex={0}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}>
              pilih file
            </label>
          </>
        )}
      </section>

      {err && <p className="err" role="alert">{err}</p>}

      {items.length > 0 && (
        <section className="list">
          <h2>upload kamu</h2>
          <ul>
            {items.map((i) => (
              <li key={i.url} className="row">
                <div className="meta">
                  <a href={i.url} target="_blank" rel="noopener noreferrer" className="name">{i.name}</a>
                  <span className="sub">{size(i.size)}</span>
                </div>
                <button className="btn sm" onClick={() => copy(i.url)}>
                  {copied === i.url ? "tersalin" : "salin link"}
                </button>
                <button className="btn sm ghost" onClick={() => forget(i.url)} aria-label={"hapus " + i.name + " dari riwayat"}>
                  hapus riwayat
                </button>
              </li>
            ))}
          </ul>
          <p className="note">riwayat hanya tersimpan di browser ini. file tetap online walau riwayat dihapus.</p>
        </section>
      )}

      <footer className="foot">
        <p>
          dilarang mengunggah konten ilegal, malware, atau milik orang lain tanpa izin. file yang melanggar akan dihapus.
        </p>
      </footer>
    </main>
  );
}
