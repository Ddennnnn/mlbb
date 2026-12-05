# MLBB Team Randomizer

Aplikasi web statis untuk mengundi 2–20 tim Mobile Legends: Bang Bang. Setiap tim berisi satu pemain Explane, Midlane, Jungler, Goldlane, dan Roamer.

## Jalankan melalui XAMPP

1. Letakkan folder `mlbb-team-randomizer` di dalam `C:\xampp\htdocs`.
2. Mulai Apache di XAMPP Control Panel.
3. Buka [MLBB Team Randomizer](http://localhost/mlbb-team-randomizer/). Sesuaikan port pada URL jika konfigurasi Apache memakai port selain 80.

Aplikasi berjalan dengan HTML, CSS, JavaScript, dan aset lokal. Apache menyajikan file statis. Daftar pemain, metode pengumuman, dan hasil undian tersimpan di `localStorage` pada browser dan origin yang sama.

## Alur

1. Tentukan jumlah tim lalu buat form pemain.
2. Isi nama untuk setiap role. Nama kosong dan duplikat dalam satu role mencegah undian. Nama yang sama di role berbeda perlu dikonfirmasi.
3. Pilih Per Tim atau Per Lane. Per Lane menampilkan sampai lima pemain per bagian dan menyelesaikan semua bagian sebelum berpindah ke role berikutnya.
4. Mulai pengumuman. Pengguna dapat menjeda, melanjutkan, mengulang, atau langsung ke hasil. Jika halaman panggung dimuat ulang, pengumuman dimulai dari pembuka dengan roster dan metode tersimpan.
5. Salin hasil sebagai teks, putar ulang roster dengan metode terakhir, ganti metode untuk roster yang sama, acak ulang, atau reset data aplikasi.

Acak Ulang menjalankan Fisher–Yates kembali secara independen untuk setiap role. Secara statistik, pengacakan baru bisa menghasilkan susunan yang sama.

## Struktur

| File atau folder | Isi |
| --- | --- |
| `index.html` | Halaman dan struktur dasar aplikasi |
| `credits.html` | Atribusi aset dan lisensi |
| `assets/css/` | Tata letak responsif, gaya panggung, dan animasi |
| `assets/js/app.js`, `ui.js` | Navigasi, interaksi, validasi form, dan tampilan |
| `assets/js/randomizer.mjs`, `storage.mjs` | Algoritma, format roster, dan penyimpanan |
| `assets/js/announcement.js` | Urutan adegan dan kontrol pengumuman |
| `assets/images/`, `assets/fonts/`, `assets/licenses/` | Aset lokal dan lisensinya |
| `tests/` | Pengujian logika dan alur browser |

## Pengujian

Jalankan pengujian logika dengan Node.js.

```powershell
node --test tests/randomizer.test.mjs
```

Pengujian browser memakai Playwright dengan Chromium. Dengan Playwright tersedia dan Apache berjalan, gunakan perintah berikut. Playwright hanya diperlukan untuk pengujian otomatis.

```powershell
$env:MLBB_TEST_URL = 'http://localhost/mlbb-team-randomizer/'
node tests/browser.mjs
```

Untuk memakai Edge atau pemasangan Playwright di luar folder proyek, set `MLBB_BROWSER_PATH` ke executable browser dan `MLBB_PLAYWRIGHT_MODULE` ke berkas modul Playwright `index.mjs`.

## Sumber aset

- Lima ikon role karya Lorc dari Game-icons.net, diadaptasi warna, CC BY 3.0. [Atribusi per ikon](credits.html).
- Ikon antarmuka SVG dari Lucide 0.468.0, diunduh melalui jsDelivr. [Lucide 0.468.0](https://github.com/lucide-icons/lucide/tree/0.468.0).
- Barlow Condensed dan Manrope dari Fontsource 5.1.0, diunduh melalui jsDelivr. [Barlow Condensed](https://cdn.jsdelivr.net/npm/@fontsource/barlow-condensed@5.1.0/LICENSE) · [Manrope](https://cdn.jsdelivr.net/npm/@fontsource/manrope@5.1.0/LICENSE).
- Ilustrasi arena dibuat menggunakan ImageGen bawaan dan disimpan sebagai `assets/images/arena.jpg`. Lambang antarmuka `assets/images/mark.svg` dibuat khusus untuk aplikasi.

Prompt ilustrasi arena yang digunakan

> Create a wide 3:2 cinematic key art background for an original premium esports team draw website, no text, no logos, no people, no recognizable game designs. A monumental three-dimensional floating golden arena insignia is centered, fully visible with margins on all sides: nested aggressively angular geometric chevrons and two broad tapered wing shapes, loosely forming a sharp stylized crown/letter V, perfectly symmetric, art deco beveled bronze and brushed gold metal catching bright amber edge light. An intensely luminous restrained gold rim, blackened metal side facets, rich physical detail. Hovering above a dark wet black esports stage floor with a subtle amber reflection, sparse orange sparks, ring-rig stadium floodlights along left and right edges, atmospheric charcoal-blue shadows, a few diagonal smoke shafts. Matte near-black surroundings soften into black at perimeter. Make the golden emblem immediately recognizable at small size, occupy 63% image width and 65% height. Strong contrast, dramatic studio lighting with restrained bloom, premium competitive gaming broadcast direction, filmic CG production design with precise metallic sculptural forms. Clean composition. No lettering or typography.
