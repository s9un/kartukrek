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
B5. Biaya putar bersifat **dinamis per seri/mesin** (`coin_cost` di `kartukrek.series` & `coinCost` di `src/data/cards.ts`): Seri 1 (`AP1`) menggunakan **1 KKCoin / putar**, dan seri berikutnya (`AP2`, dst.) dapat memakai **2 / 3 / 5 KKCoin / putar**.

[C. TAMPILAN & MEKANIK MESIN VENDING KARTUKREK 3D]
C1. Mesin 3D mengikuti desain klasik **KartuKrek** berwarna merah glossy dengan kaki stand logam putih/abu-abu, lubang kunci krom di atas, frame poster seri depan dengan lis emas/krim di atasnya, pelat slot koin krom di sisi kanan, slot keluar kartu horizontal di kiri bawah, knob putih bergerigi besar berpanah hitam searah jarum jam di kanan bawah, serta stiker panduan 3 langkah di bagian bawah.
C2. Alur permainan sangat sederhana (interaksi langsung di mesin 3D tanpa tombol aksi besar di bawah):
    1) **Masukkan KKCoin:** saat awal mulai main muncul tooltip **`Tap/Klik untuk Masukkan KKCoin (1)`** tepat di atas lubang koin krom. Klik/tap lubang koin atau tooltip tersebut (atau Spasi/Enter). Muncul suara gemerincing koin logam & animasi koin masuk ke slot.
    2) **Putar Knob Putih (5× KREK = 15× putaran animasi):** setelah KKCoin masuk, muncul tooltip **`Tap/Klik untuk Putar`** tepat di atas knob putih. Tap/klik knob atau tooltip (atau drag searah jarum jam / tekan Spasi/Enter) sebanyak **5 kali**. Setiap 1× tap memutar knob **3 putaran penuh** (`15×` putaran animasi setelah 5× tap) sambil memutar suara rekaman **`public/audio/krek.mp3`** + getar haptic ringan di HP.
    3) **Kartu Keluar:** tepat setelah **KREK ke-5**, terdengar suara gesekan kartu dan kartu 3D meluncur keluar dari slot kartu dengan tooltip **`Tap/Klik untuk Ambil Kartu`**. Klik/tap kartu atau tooltip untuk membuka popup reveal; **kartu langsung menghilang** tanpa animasi masuk kembali ke mesin.
C3. Poster di bagian depan mesin berubah otomatis mengikuti seri kartu yang sedang aktif.
C4. Mesin dioptimalkan agar ringan di HP low-end: **tanpa engine fisika (no Rapier WASM)**, tanpa HDRI/PMREM berat, tanpa `backdrop-blur` di mobile, mendukung 3 tingkat kualitas grafis (**Rendah**, **Normal**, **Tinggi**) dengan fallback otomatis bila WebGL context lost.

[D. PROPORSI SERI 1 (50 KARTU) & PELUANG GACHA]
D1. Seri perdana: **Aegis Prime** (id: `aegis-prime`, kode: `AP1`, tema: **Ancient Mecha murni tanpa unsur hewan**, total **50 unit** dengan desain kartu **Super Battle (pita hitam miring kiri atas)** — kiri atas pita hitam **nama unit** (putih bersih `#f8fafc`), kanan atas badge tier `SSR/SS/R/U/C` (SSR *rainbow*), tengah artwork penuh berbingkai ganda, kiri bawah **`AEGIS PRIME`** (putih bersih), kanan bawah nomor **`AP1 • 001`** s.d. **`AP1 • 050`** sesuai warna tier / SSR *rainbow*). Penamaan file artwork fleksibel lintas seri menggunakan pola `public/cards/{seriesId}/{tierCode}-{3-digit}.webp` (misal `c-001.webp` s.d. `ssr-050.webp`, siap untuk seri 30/50/100+ kartu hingga `999`).
D2. Komposisi 50 kartu (urutan klasik makin tinggi makin langka) dan peluang gacha dasar (total = 50 kartu, 100%):
    - **Common (`C`)** — **22 kartu** (`#001`–`#022`) — peluang **50%**
    - **Uncommon (`U`)** — **14 kartu** (`#023`–`#036`) — peluang **30%**
    - **Rare (`R`)** — **9 kartu** (`#037`–`#045`) — peluang **14%**
    - **SS (`SS`)** — **4 kartu** (`#046`–`#049`) — peluang **4,8%**
    - **SSR (`SSR`)** — **1 kartu** (`#050`) — peluang **1,2%**
D3. **Sistem Pity (Soft/Hard Guarantee, server-authoritative):**
    - **Pity Rare+ (`10×`):** jika 9 kali berturut-turut tidak mendapat Rare/SS/SSR, putaran ke-10 **pasti Rare+** (peluang Rare 88%, SS 10%, SSR 2%).
    - **Pity SS+ (`30×`):** jika 29 kali berturut-turut tidak mendapat SS/SSR, putaran ke-30 **pasti SS+** (peluang SS 92%, SSR 8%).
    - **Pity SSR (`80×`):** jika 79 kali berturut-turut tidak mendapat SSR, putaran ke-80 **pasti SSR (100%)**.
    - Counter pity masing-masing otomatis di-reset ke `0` saat tier tersebut (atau lebih tinggi) berhasil didapat.
D4. Efek reveal, hologram & inspect 3D:
    - **Common / Uncommon / Rare:** frame gradien tier (slate / emerald / sky) + pantulan *glare* halus saat kartu dimiringkan.
    - **SS:** frame emas + sapuan *gold foil* interaktif mengikuti sudut tilt/putar.
    - **SSR:** frame pelangi prismatik + **layer hologram Laser-Prism khusus (di dalam kartu, tanpa glow luar)** + **ConfettiBurst** + fanfare SSR.
    - **Inspect 3D 360° (`Card3DModal`):** kartu utuh depan/belakang (belakang motif merah klasik **KartuKrek**) dengan **GLSL shader hologram** yang berubah mengikuti sudut pandang kamera.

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

[G. FITUR PEMICU KOLEKSI, RETENSI & GACHA IP ORIGINAL (SUDAH AKTIF)]
1. **Teaser kilau di slot kartu** saat KREK ke-4/5 sebelum kartu **SS** (emas) atau **SSR** (magenta/pelangi) keluar.
2. **Hadiah milestone & bar progres Album** (`10 → +2`, `25 → +5`, `40 → +10`, `50 → +20 KKCoin Free` + badge **`AP1 Master`**).
3. **Lore / *flavor text* 1–2 kalimat** di sisi belakang kartu **Inspect 3D 360°** & caption bawah canvas.
4. **Leaderboard kolektor (`get_leaderboard`) & Share Poster 9:16** (tie-breaker: kartu unik terbanyak → SSR terbanyak → `MAX(first_obtained_at)` paling awal → total putaran; poster ber-tag `1st Edition • AP1`, lore, & watermark `@username`).
5. **Preview `SSR AP1 • 050`** berbingkai emas langsung di poster depan mesin vending 3D.
6. **Pity transparan** dengan progress bar mini (`R x/10`, `SS x/30`, `SSR x/80`) & pengingat login harian (`+5 KKCoin Free • reset 00:00 WIB`).
7. **Misi & Play Streak 7 Hari** *(nilai bonus bersifat sementara dan dapat di-adjust menjelang rilis)*:
   - Play Streak 7 Hari: Hari ke-3 bonus `+1 KKCoin Free`, Hari ke-7 bonus `+3 KKCoin Free`.
   - 3 Misi Harian (`+1 KKCoin Free` masing-masing): *Putar Mesin 3×*, *Tarik Kartu U+/R+ 1×*, *Share Poster 1×*.
   - Target Mingguan (reset Senin 00:00 WIB): *Putar Mesin 5×* → `+3 KKCoin Free`.


=== REFERENSI TEKNIS (TIDAK PERLU DISALIN KE NOTEPAD) ===

- Stack: Vite + React + TypeScript + Three.js (`@react-three/fiber`, `@react-three/drei`) + Tailwind CSS + Supabase (`public` core + `kartukrek` schema)
- Sengaja **tidak memakai Rapier** agar ukuran bundle jauh lebih ringan (~2,2 MB lebih hemat) dan lancar di HP low-end.
- File utama:
  - `src/App.tsx` — State utama mesin vending, auth/wallet/pity/milestone/retensi `sgun-core`, leaderboard, indikator Online/Offline, MenuDrawer, shortcut keyboard, HUD & bar pity mini
  - `src/hooks/usePwaInstall.ts` — Hook install prompt PWA
  - `src/types/retention.ts` — Tipe & konfigurasi reward Misi & Play Streak (`MISSION_CONFIG`)
  - `src/utils/analytics.ts` — Helper event GA4/GTM ringan (`trackEvent`, container `GTM-KPZC7FX5`)
  - `src/components/KartuKrekMachineScene.tsx` — Model 3D mesin vending KartuKrek merah interaktif (overlay artwork WebP asli, preview `SSR AP1 • 050` di poster, teaser kilau slot KREK 4/5) + CanvasErrorBoundary + 3 mode grafis
  - `src/utils/machineTextures.ts` — Generator procedural `CanvasTexture` (poster seri, panduan 3 langkah, panah knob, label slot koin, frame Desain B berpelat bawah rounded & teks rainbow SSR, belakang kartu ber-lore)
  - `src/utils/sharePoster.ts` — Generator poster vertikal 9:16 (`1080×1920`) untuk Reveal, Album, & Leaderboard (tag `1st Edition • AP1` & watermark `@username`)
  - `src/utils/sound.ts` — Audio engine Web Audio API + pemutar rekaman `public/audio/krek.mp3` (preload buffer nol-delay, fallback synth bila offline)
  - `src/data/cards.ts` — Katalog 50 kartu Seri 1 (`Aegis Prime`, `AP1`), config tier, `ALBUM_MILESTONES`, `getCardLore`, proporsi & roll gacha lokal/tamu
  - `public/cards/aegis-prime/` — 50 artwork WebP `512×683` `q90` (`c-001.webp` s.d. `ssr-050.webp`, total `5,24 MB`)
  - `public/` — `icon.png` (`512×512`), `icon.webp` (`512×512` `q90`), `manifest.webmanifest`, `sw.js` (`kartukrek-pwa-v2`), `ads.txt`, `privacy.html`, `terms.html`, `robots.txt`, `sitemap.xml`
  - `src/components/MenuDrawer.tsx`, `MissionsModal.tsx`, `SeriesPickerModal.tsx`, `CardFace.tsx`, `Card3DModal.tsx`, `CardRevealModal.tsx`, `AlbumModal.tsx`, `LeaderboardModal.tsx`, `ConfettiBurst.tsx`, `AuthModal.tsx`, `UsernameModal.tsx`, `SaweriaModal.tsx`
  - `src/lib/supabase.ts` — Client `supabase` (`public`) & `supabaseKartukrek` (`kartukrek`)
  - `supabase/schema.sql` — Schema terisolasi `kartukrek` lengkap dengan RLS, anti-cheat trigger, milestone claims, retention/missions atomik di dalam `pull_card()`, `salvage_card()` berbasis `rec.tier` DB, public leaderboard (tie-breaker `MAX first_obtained_at`), serta `revoke/grant` eksplisit per RPC
