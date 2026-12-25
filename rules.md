=== ATURAN GAME KARTUKREK (SALIN BAGIAN INI KE NOTEPAD) ===

(Catatan: Aturan akun bersama Google SSO, username, waktu GMT+7, & webhook Saweria terpusat ada di repo sgun-core/rules.md)

[A. MODE TAMU / NON-LOGIN]
A1. User belum login mendapat 3 Koin Free per hari untuk maksimal 3x percobaan putar mesin.
A2. Kuota tamu reset setiap jam 00:00 AM GMT+7 (Asia/Jakarta) dan maksimal 3 Koin Free.
A3. Kartu yang didapat pada mode tamu hanya preview dan TIDAK disimpan meskipun user mendaftar akun baru setelahnya.
A4. Setelah 3x percobaan habis, user wajib login Google untuk lanjut bermain dan menyimpan koleksi.

[B. MATA UANG KHUSUS KARTUKREK (KKCOIN)]
B1. Mata uang khusus KartuKrek bernama **KKCoin** (disimpan terisolasi di schema `kartukrek.wallets`).
B2. **KKCoin Free** berwarna biru, **KKCoin Paid** berwarna kuning, selalu ditampilkan bersamaan atas-bawah (atas: Free, bawah: Paid).
B3. User login mendapat **+5 KKCoin Free** per hari (reset 00:00 AM GMT+7) dan dapat terakumulasi tanpa batas, hanya jika user login di hari tersebut.
B4. Perhitungan KKCoin Free dan KKCoin Paid dipisahkan. Saat bermain, sistem selalu memotong **KKCoin Free** terlebih dahulu sampai habis, baru memakai **KKCoin Paid**.
B5. Biaya putar bersifat **dinamis per seri/mesin** (`coin_cost` di `kartukrek.series` & `coinCost` di `src/data/cards.ts`): Seri 1 (`RA1`) menggunakan **1 KKCoin / putar**, dan seri berikutnya dapat memakai **2 / 3 / 5 KKCoin / putar**.

[C. TAMPILAN & MEKANIK MESIN VENDING KARTUKREK 3D]
C1. Mesin 3D mengikuti desain klasik **KartuKrek** berwarna merah glossy dengan kaki stand logam putih/abu-abu, lubang kunci krom di atas, frame poster seri depan dengan lis emas/krim di atasnya, pelat slot koin krom di sisi kanan, slot keluar kartu horizontal di kiri bawah, knob putih bergerigi besar berpanah hitam searah jarum jam di kanan bawah, serta stiker panduan 3 langkah di bagian bawah.
C2. Alur permainan sangat sederhana (interaksi langsung di mesin 3D tanpa tombol aksi besar di bawah):
    1) **Masukkan KKCoin:** saat awal mulai main muncul tooltip **`Tap/Klik untuk Masukkan KKCoin (1)`** tepat di atas lubang koin krom. Klik/tap lubang koin atau tooltip tersebut (atau Spasi/Enter). Muncul suara gemerincing koin logam & animasi koin masuk ke slot.
    2) **Putar Knob Putih (5× KREK = 15× putaran animasi):** setelah KKCoin masuk, muncul tooltip **`Tap/Klik untuk Putar`** tepat di atas knob putih. Tap/klik knob atau tooltip (atau drag searah jarum jam / tekan Spasi/Enter) sebanyak **5 kali**. Setiap 1× tap memutar knob **3 putaran penuh** (`15×` putaran animasi setelah 5× tap) sambil memutar suara rekaman **`public/audio/krek.mp3`** + getar haptic ringan di HP.
    3) **Kartu Keluar:** tepat setelah **KREK ke-5**, terdengar suara gesekan kartu dan kartu 3D meluncur keluar dari slot kartu dengan tooltip **`Tap/Klik untuk Ambil Kartu`**. Klik/tap kartu atau tooltip untuk membuka popup reveal; **kartu langsung menghilang** tanpa animasi masuk kembali ke mesin.
C3. Poster di bagian depan mesin berubah otomatis mengikuti seri kartu yang sedang aktif.
C4. Mesin dioptimalkan agar ringan di HP low-end: **tanpa engine fisika (no Rapier WASM)**, tanpa HDRI/PMREM berat, tanpa `backdrop-blur` di mobile, mendukung 3 tingkat kualitas grafis (**Rendah**, **Normal**, **Tinggi**) dengan fallback otomatis bila WebGL context lost.

[D. PROPORSI SERI 1 (50 KARTU) & PELUANG GACHA]
D1. Seri perdana: **Retro Arcana** (id: `retro-arcana`, kode: `RA1`, total **50 kartu** placeholder acak yang mudah diganti artwork asli di kemudian hari).
D2. Komposisi 50 kartu dan peluang gacha dasar (total = 50 kartu, 100%):
    - **Common (`C`)** — **22 kartu** (`#029`–`#050`) — peluang **50%**
    - **Uncommon (`U`)** — **14 kartu** (`#015`–`#028`) — peluang **30%**
    - **Rare (`R`)** — **9 kartu** (`#006`–`#014`) — peluang **14%**
    - **SS (`SS`)** — **4 kartu** (`#002`–`#005`) — peluang **4,8%**
    - **SSR (`SSR`)** — **1 kartu** (`#001`) — peluang **1,2%**
D3. **Sistem Pity (Soft/Hard Guarantee, server-authoritative):**
    - **Pity Rare+ (`10×`):** jika 9 kali berturut-turut tidak mendapat Rare/SS/SSR, putaran ke-10 **pasti Rare+** (peluang Rare 88%, SS 10%, SSR 2%).
    - **Pity SS+ (`30×`):** jika 29 kali berturut-turut tidak mendapat SS/SSR, putaran ke-30 **pasti SS+** (peluang SS 92%, SSR 8%).
    - **Pity SSR (`80×`):** jika 79 kali berturut-turut tidak mendapat SSR, putaran ke-80 **pasti SSR (100%)**.
    - Counter pity masing-masing otomatis di-reset ke `0` saat tier tersebut (atau lebih tinggi) berhasil didapat.
D4. Efek reveal & visual:
    - **Common / Uncommon / Rare:** bingkai warna tier (slate / emerald / sky) + fanfare audio meningkat.
    - **SS:** bingkai emas bercahaya + sapuan kilau foil holografik.
    - **SSR:** bingkai diamond-gold berkilau + sapuan kilau pelangi + **ConfettiBurst** + fanfare SSR.

[E. ALBUM KOLEKSI & TUKAR DUPLIKAT]
E1. Semua kartu unik tersimpan di Album Koleksi (filter berdasarkan tier `Semua` / `SSR` / `SS` / `Rare` / `Uncommon` / `Common`). Kartu yang belum dimiliki tampil sebagai siluet terkunci.
E2. Duplikat kartu ditumpuk (`×2`, `×3`, dst.) dan **1 kartu asli terakhir wajib selalu tersimpan** (tidak bisa ditukar).
E3. Nilai tukar duplikat ke **KKCoin Free**:
    - **Common:** 4 duplikat sama (min. `×5`) → **+1 KKCoin Free**
    - **Uncommon:** 1 duplikat (min. `×2`) → **+1 KKCoin Free**
    - **Rare:** 1 duplikat (min. `×2`) → **+2 KKCoin Free**
    - **SS:** 1 duplikat (min. `×2`) → **+5 KKCoin Free**
    - **SSR:** 1 duplikat (min. `×2`) → **+10 KKCoin Free**

[F. TOP-UP KKCOIN PAID (SAWERIA / SGUN-CORE)]
F1. Harga per **1 KKCoin Paid** adalah **Rp 500** (misal Rp 1.000 = 2 KKCoin Paid, Rp 10.000 = 20 KKCoin Paid).
F2. Routing prefix pesan Saweria pada webhook terpusat `sgun-core`: **`KKCoin:<username>`** → schema `kartukrek` (`kartukrek.wallets.paid_coins`).
F3. Nominal yang tidak kelipatan Rp 500 dibulatkan ke bawah; pembelian bersifat non-refundable.

[G. RENCANA PENGEMBANGAN / IDE BARU]
- (tulis ide baru di sini...)


=== REFERENSI TEKNIS (TIDAK PERLU DISALIN KE NOTEPAD) ===

- Stack: Vite + React + TypeScript + Three.js (`@react-three/fiber`, `@react-three/drei`) + Tailwind CSS + Supabase (`public` core + `kartukrek` schema)
- Sengaja **tidak memakai Rapier** agar ukuran bundle jauh lebih ringan (~2,2 MB lebih hemat) dan lancar di HP low-end.
- File utama:
  - `src/App.tsx` — State utama mesin vending, auth/wallet/pity `sgun-core`, shortcut keyboard, HUD & action dock
  - `src/components/KartuKrekMachineScene.tsx` — Model 3D mesin vending KartuKrek merah interaktif + CanvasErrorBoundary + 3 mode grafis
  - `src/utils/machineTextures.ts` — Generator procedural `CanvasTexture` (poster seri, panduan 3 langkah, panah knob, label slot koin, wajah kartu 3D)
  - `src/utils/sound.ts` — Audio engine Web Audio API + pemutar rekaman `public/audio/krek.mp3` (preload buffer nol-delay, fallback synth bila offline)
  - `src/data/cards.ts` — Katalog 50 kartu Seri 1 (`Retro Arcana`), config tier, proporsi & roll gacha lokal/tamu (tinggal isi `imageUrl` saat artwork siap)
  - `src/components/CardFace.tsx`, `CardRevealModal.tsx`, `AlbumModal.tsx`, `ConfettiBurst.tsx`, `AuthModal.tsx`, `UsernameModal.tsx`, `SaweriaModal.tsx`
  - `src/lib/supabase.ts` — Client `supabase` (`public`) & `supabaseKartukrek` (`kartukrek`)
  - `supabase/schema.sql` — Schema terisolasi `kartukrek` lengkap dengan RLS, anti-cheat trigger, & RPC server-authoritative
