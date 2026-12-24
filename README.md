# KartuKrek

Game mesin vending kartu 3D bergaya klasik **KartuKrek** yang terintegrasi dengan ekosistem **`sgun-core`** (Google SSO, username permanen, waktu GMT+7, & Saweria webhook terpusat).

## Fitur Utama
- **Mesin Vending KartuKrek 3D interaktif** (tanpa Rapier WASM — sangat ringan di HP low-end).
- **Alur autentik:** Masukkan koin → putar knob putih **5× suara "KREK!"** → kartu meluncur keluar dari slot.
- **50 kartu Seri 1 (`Retro Arcana`)** dengan 5 tier: Common (22), Uncommon (14), Rare (9), SS (4), SSR (1).
- **Sistem Pity server-authoritative:** Rare+ tiap 10×, SS+ tiap 30×, SSR tiap 80×.
- **Audio Web Audio API** murni tanpa file mp3 eksternal.
- **Album Koleksi** dengan filter tier & fitur tukar duplikat jadi Koin Free.

## Menjalankan Lokal
```bash
cp .env.example .env
npm install
npm run dev
```

## Integrasi Supabase & `sgun-core`
1. Pastikan `sgun-core/supabase/schema_core.sql` sudah dijalankan.
2. Jalankan `supabase/schema.sql` di Supabase SQL Editor untuk membuat schema `kartukrek`.
3. Di `sgun-core/supabase/functions/saweria-webhook/index.ts`, tambahkan routing prefix `KARTU:<username>` → `kartukrek.credit_paid_coins(user_id, floor(amount / 500))`.

## Mengganti Gambar Kartu Placeholder
Cukup isi properti `imageUrl` (misal `/cards/retro-arcana/001.webp`) pada setiap kartu di `src/data/cards.ts`.
