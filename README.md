# kirim file

Uploader publik: maks 4.5 MB per file, diteruskan ke Gofile. Next.js 15 + App Router.

## Deploy
1. Push repo ini (private) ke GitHub, import ke Vercel.
2. Tidak perlu env/token tambahan, upload ke Gofile bersifat anonim.
3. Redeploy.

## Lokal
```bash
npm install
npm run dev
```

## Catatan
- File dikirim lewat fungsi server (`app/api/upload/route.js`) ke Gofile, jadi dibatasi ~4.5 MB (limit body fungsi serverless Vercel free tier).
- Link hasil upload ada di domain `gofile.io`, bukan domain sendiri lagi, dan masa simpannya ikut kebijakan retensi Gofile (bukan permanen seperti storage sebelumnya).
- Blok ekstensi berbahaya (exe, msi, bat, dll) tetap ada di `app/api/upload/route.js` dan `app/page.js`.
- Pembatas 20 upload / 10 menit per IP bersifat best effort. Kalau mulai disalahgunakan, tambahkan Cloudflare Turnstile.

## Komponen luar
- `public/vendor/sakuga/`: progress, toast, checkbox dari [sakuga-vfx](https://github.com/finktheartist/sakuga-vfx) (MIT)
- `public/vendor/aura/aura-clash.js`: dropzone, input, dan copy dari [aura-clash-ui](https://github.com/finktheartist/aura-clash-ui) (MIT). Dua perubahan kecil: daftar suara dipersempit ke 9 file (`public/sounds/*.mp3`, hasil konversi dari wav, total sekitar 124 KB) dan lebar bilah copy diperlebar supaya link muat.
- Semua dimuat dari `app/page.js` setelah halaman tampil. Kalau gagal dimuat, halaman memakai kontrol biasa.
