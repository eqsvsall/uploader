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
- Nama file diberi akhiran acak sehingga link tidak bisa ditebak.
- Blok ekstensi berbahaya (exe, msi, bat, dll) ada di `app/api/upload/route.js` dan `app/page.js`.
- Pembatas 20 upload / 10 menit per IP bersifat best effort. Kalau mulai disalahgunakan, tambahkan Cloudflare Turnstile.
- Storage gratis Vercel Blob terbatas; pantau pemakaian di dashboard.
