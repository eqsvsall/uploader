"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";

const MAX = 5 * 1024 * 1024;
const BLOCKED = /\.(exe|msi|bat|cmd|com|scr|vbs|ps1|dll|lnk|hta|jar|html?|xhtml|svg|xml|js|mjs)$/i;
const NAME = /^[a-z0-9]{8,16}\.[a-z0-9]{1,8}$/;
const KEY = "uploader-history";

function size(n) {
  if (!n) return "";
  if (n < 1024) return n + " b";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " kb";
  return (n / 1024 / 1024).toFixed(1) + " mb";
}

function randomName(file) {
  const m = /\.([a-z0-9]{1,8})$/i.exec(file.name);
  const ext = m ? m[1].toLowerCase() : "bin";
  const a = new Uint8Array(10);
  crypto.getRandomValues(a);
  const id = Array.from(a, (x) => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join("");
  return id + "." + ext;
}

// tampilkan tanpa https:// -> uploader-vsall.vercel.app/namaacak.jpg
function shown(url) {
  try {
    const u = new URL(url);
    return u.host + u.pathname;
  } catch (_) {
    return url;
  }
}

function loadScript(src, module) {
  return new Promise((resolve, reject) => {
    const old = document.querySelector('script[data-src="' + src + '"]');
    if (old) return old.dataset.done ? resolve() : (old.addEventListener("load", resolve), old.addEventListener("error", reject));
    const s = document.createElement("script");
    s.src = src;
    s.dataset.src = src;
    if (module) s.type = "module";
    s.onload = () => { s.dataset.done = "1"; resolve(); };
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

export default function Home() {
  const [items, setItems] = useState([]);
  const [latest, setLatest] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [check, setCheck] = useState(null);
  const [fancy, setFancy] = useState(null); // null = memuat, true = aura siap, false = gagal
  const [sound, setSound] = useState(true);

  const dz = useRef(null);
  const prog = useRef(null);
  const toast = useRef(null);
  const inp = useRef(null);
  const snd = useRef(null);
  const cp = useRef(null);
  const queue = useRef(Promise.resolve());
  const itemsRef = useRef([]);
  itemsRef.current = items;

  /* ---------- riwayat ---------- */
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch (_) {}
    try { if (localStorage.getItem("uploader-mute") === "1") setSound(false); } catch (_) {}
  }, []);

  const save = useCallback((next) => {
    setItems(next);
    try { localStorage.setItem(KEY, JSON.stringify(next.slice(0, 50))); } catch (_) {}
  }, []);

  /* ---------- muat sakuga-vfx dan aura-clash-ui ---------- */
  useEffect(() => {
    let dead = false;
    ["button", "checkbox", "progress", "toast"].forEach((n) => loadScript("/vendor/sakuga/" + n + ".js").catch(() => {}));
    loadScript("/vendor/aura/aura-clash.js", true)
      .then(() => {
        if (dead) return;
        const A = window.AuraClash;
        if (A && A.sounds) A.sounds("/sounds/");
        setFancy(true);
      })
      .catch(() => !dead && setFancy(false));
    return () => { dead = true; };
  }, []);

  useEffect(() => {
    if (window.AuraClash) window.AuraClash.muted = !sound;
    try { localStorage.setItem("uploader-mute", sound ? "0" : "1"); } catch (_) {}
  }, [sound, fancy]);

  const say = (m) => { if (toast.current && toast.current.show) toast.current.show(m); };

  /* ---------- upload ---------- */
  const sendOne = useCallback(async (file) => {
    setErr("");
    setCheck(null);
    if (file.size > MAX) return setErr(file.name + " lebih dari 5 mb");
    if (file.size === 0) return setErr(file.name + " kosong");
    if (BLOCKED.test(file.name)) return setErr("tipe file " + file.name + " tidak diizinkan");
    setBusy(true);
    if (prog.current && prog.current.reset) prog.current.reset();
    try {
      const b = await upload(randomName(file), file, {
        access: "public",
        handleUploadUrl: "/api/upload",
        onUploadProgress: ({ percentage }) => { if (prog.current && prog.current.set) prog.current.set(Math.min(0.99, percentage / 100)); },
      });
      if (prog.current && prog.current.set) prog.current.set(1);
      const url = window.location.origin + "/" + b.pathname;
      const row = { url, name: file.name, size: file.size, at: Date.now() };
      setLatest(row);
      save([row, ...itemsRef.current]);
      say("file terupload");
      setTimeout(() => dz.current && dz.current.reset && dz.current.reset(), 2600);
    } catch (e) {
      if (prog.current && prog.current.reset) prog.current.reset();
      setErr(e && e.message ? e.message : "upload gagal, coba lagi");
    } finally {
      setBusy(false);
    }
  }, [save]);

  const enqueue = useCallback((files) => {
    Array.from(files || []).forEach((f) => { queue.current = queue.current.then(() => sendOne(f)); });
  }, [sendOne]);
  const enqueueRef = useRef(enqueue);
  enqueueRef.current = enqueue;

  useEffect(() => {
    const el = dz.current;
    if (!el) return;
    const h = (e) => enqueueRef.current(e.detail);
    el.addEventListener("aura-files", h);
    return () => el.removeEventListener("aura-files", h);
  }, [fancy]);

  // aura-copy membaca atribut text, jadi diisi langsung lewat ref
  useEffect(() => {
    const el = cp.current;
    if (!el || !latest) return;
    const t = shown(latest.url);
    el.setAttribute("text", t);
    try { el.text = t; } catch (_) {}
  }, [latest, fancy]);

  /* ---------- cek link ---------- */
  const doCheck = useCallback(async (text) => {
    setErr("");
    const last = String(text || "").trim().split(/[?#]/)[0].split("/").filter(Boolean).pop() || "";
    if (!NAME.test(last)) {
      setCheck({ ok: false, msg: "bentuk link tidak dikenal, harus seperti namaacak.jpg" });
      return;
    }
    try {
      const r = await fetch("/" + last, { method: "HEAD" });
      if (r.ok) {
        const type = r.headers.get("content-type") || "";
        const len = Number(r.headers.get("content-length")) || 0;
        setCheck({ ok: true, name: last, msg: "file ada" + (type ? ", " + type : "") + (len ? ", " + size(len) : "") });
        say("file ada");
      } else {
        setCheck({ ok: false, msg: "file tidak ditemukan" });
      }
    } catch (_) {
      setCheck({ ok: false, msg: "gagal mengecek, coba lagi" });
    }
  }, []);
  const checkRef = useRef(doCheck);
  checkRef.current = doCheck;

  useEffect(() => {
    const el = inp.current;
    if (!el) return;
    const h = (e) => checkRef.current(e.detail);
    el.addEventListener("aura-submit", h);
    return () => el.removeEventListener("aura-submit", h);
  }, [fancy]);

  useEffect(() => {
    const el = snd.current;
    if (!el) return;
    const h = () => setSound(!!el.checked);
    el.addEventListener("change", h);
    return () => el.removeEventListener("change", h);
  }, []);

  /* ---------- salin ---------- */
  async function copyPlain(url) {
    const text = shown(url);
    try {
      await navigator.clipboard.writeText(text);
      say("link tersalin");
    } catch (_) {
      window.prompt("salin link ini", text);
    }
  }

  return (
    <main className="wrap">
      <header className="top">
        <span className="logo">kirim file</span>
        <label className="snd">
          <sakuga-checkbox ref={snd} checked={sound ? "" : undefined}>suara</sakuga-checkbox>
        </label>
      </header>

      <section className="hero">
        <h1>upload, salin link, selesai.</h1>
        <p className="lead">tanpa akun. maksimal 5 mb. link langsung dan permanen.</p>
      </section>

      <section className="zone" aria-label="upload file">
        {fancy === false ? (
          <label className="plain-drop">
            <input type="file" multiple onChange={(e) => { enqueue(e.target.files); e.target.value = ""; }} />
            <span>pilih file</span>
          </label>
        ) : (
          <aura-dropzone ref={dz} label="taruh file di sini" multiple />
        )}
      </section>

      <div className="prog" hidden={!busy}>
        <sakuga-progress ref={prog} label="mengirim file" />
      </div>

      {err && <p className="err" role="alert">{err}</p>}

      {latest && (
        <section className="latest" aria-live="polite">
          <h2>link kamu</h2>
          {fancy === false ? (
            <p className="linkline">{shown(latest.url)}</p>
          ) : (
            <>
              <aura-copy ref={cp} />
              <p className="linkline">{shown(latest.url)}</p>
            </>
          )}
          <p className="sub">{latest.name} · {size(latest.size)}</p>
          <div className="acts">
            <a className="btn" href={latest.url} target="_blank" rel="noopener noreferrer">buka file</a>
          </div>
        </section>
      )}

      <section className="checker">
        <h2>cek link</h2>
        {fancy === false ? (
          <form onSubmit={(e) => { e.preventDefault(); doCheck(e.currentTarget.elements.c.value); }}>
            <input name="c" type="text" placeholder="tempel link, lalu enter" aria-label="cek link" />
          </form>
        ) : (
          <aura-input ref={inp} placeholder="tempel link, lalu enter" label="cek link" />
        )}
        {check && <p className={"check " + (check.ok ? "ok" : "bad")} role="status">{check.msg}</p>}
      </section>

      {items.length > 0 && (
        <section className="list">
          <h2>upload kamu</h2>
          <ul>
            {items.map((i) => (
              <li key={i.url + i.at} className="row">
                <div className="meta">
                  <a href={i.url} target="_blank" rel="noopener noreferrer" className="name">{shown(i.url)}</a>
                  <span className="sub">{i.name} · {size(i.size)}</span>
                </div>
                <button className="btn sm" onClick={() => copyPlain(i.url)}>salin link</button>
                <button className="btn sm ghost" onClick={() => save(items.filter((x) => x.url !== i.url))} aria-label={"hapus " + i.name + " dari riwayat"}>
                  hapus riwayat
                </button>
              </li>
            ))}
          </ul>
          <p className="note">riwayat hanya tersimpan di browser ini. file tetap online walau riwayat dihapus.</p>
        </section>
      )}

      <footer className="foot">
        <p>dilarang mengunggah konten ilegal, malware, atau milik orang lain tanpa izin. file yang melanggar akan dihapus.</p>
        <p>efek dari sakuga-vfx dan aura-clash-ui (mit).</p>
      </footer>

      <sakuga-toast ref={toast} duration="2.4" />
    </main>
  );
}
