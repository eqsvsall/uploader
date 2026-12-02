# kirim file

Uploader publik: maks 5 MB per file, link langsung permanen. Next.js 15 + Vercel Blob.

## Deploy
1. Push repo ini (private) ke GitHub, import ke Vercel.
2. Di project Vercel: **Storage → Create → Blob**, hubungkan ke project (token `BLOB_READ_WRITE_TOKEN` terisi otomatis).
3. Redeploy.

## Lokal
```bash
npm install
vercel env pull .env.local   # ambil token blob
npm run dev
```

## Catatan
- File dikirim langsung dari browser ke Blob (tidak lewat fungsi server), jadi 5 MB aman.
- Link berbentuk `domain-kamu/k3x9a0qwzp.jpg`: nama acak 10 karakter, dilayani lewat rewrite di `next.config.js` (tidak bisa ditebak, tidak bisa menimpa file lain).
- Blok ekstensi berbahaya (exe, msi, bat, dll) ada di `app/api/upload/route.js` dan `app/page.js`.
- Pembatas 20 upload / 10 menit per IP bersifat best effort. Kalau mulai disalahgunakan, tambahkan Cloudflare Turnstile.
- Storage gratis Vercel Blob terbatas; pantau pemakaian di dashboard.

## Komponen luar
- `public/vendor/sakuga/`: progress, toast, checkbox dari [sakuga-vfx](https://github.com/finktheartist/sakuga-vfx) (MIT)
- `public/vendor/aura/aura-clash.js`: dropzone, input, dan copy dari [aura-clash-ui](https://github.com/finktheartist/aura-clash-ui) (MIT). Dua perubahan kecil: daftar suara dipersempit ke 9 file (`public/sounds/*.mp3`, hasil konversi dari wav, total sekitar 124 KB) dan lebar bilah copy diperlebar supaya link muat.
- Semua dimuat dari `app/page.js` setelah halaman tampil. Kalau gagal dimuat, halaman memakai kontrol biasa.
