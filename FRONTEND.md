# My English

## Menjalankan aplikasi

Gunakan PHP 8.3, Composer, Node.js 22.16 atau lebih baru yang kompatibel dengan Vite 8, dan npm. Dari akar proyek Laravel yang sudah dikonfigurasi, jalankan perintah PowerShell berikut. Lewati instalasi bila dependensi sudah tersedia.

```powershell
composer install
npm ci
npm run build
$env:SESSION_DRIVER='array'
php artisan serve --host=127.0.0.1 --port=8000 --no-reload
```

Buka [My English](http://localhost:8000). Saat mengembangkan tampilan, jalankan `npm run dev` di terminal kedua. Server Vite hanya menyediakan aset. Variabel sesi berlaku di terminal tersebut agar Laravel dapat menampilkan halaman tanpa tabel sesi.

## Data dan aturan belajar

Gunakan alamat browser yang sama setiap kali belajar. LocalStorage terpisah menurut protokol, domain, dan port. Data disimpan di `me.state.v1` dan tema awal di `me.theme`. Ekspor JSON mencakup seluruh data lokal. Impor hanya mendukung CSV kosakata. Gunakan file hasil ekspor CSV sebagai templat dengan kolom wajib `English Word` dan `Indonesian Meaning`. Pisahkan arti alternatif dengan koma di dalam satu sel. Kategori menggunakan nilai Inggris seperti Verb dan Noun.

Koleksi awal memuat 48 kata dan tujuh kuis contoh. Di Settings, pilih Remove sample data untuk menghapus contoh. Kata contoh yang diedit disimpan sebagai kata pribadi. Reset learning progress mempertahankan koleksi dan preferensi. Reset all local data mengosongkan koleksi dan mengembalikan preferensi awal.

- Mark as Learned menjadwalkan ulasan tiga hari lagi. Nilai Mastered memerlukan lima jawaban benar beruntun dengan akurasi minimal 80%. Ini indikator latihan dalam aplikasi dan tidak menjamin kemampuan bahasa.
- Jawaban salah atau jadwal yang telah tiba mendapat prioritas Needs Review. Rating Again, Hard, Good dan Easy menjadwalkan 10 menit, satu hari, tiga hari dan tujuh hari.
- Kuis tersimpan saat selesai. Soal dilewati memengaruhi skor sesi tanpa mengubah jumlah percobaan kata. Akurasi ringkasan adalah rata-rata persentase setiap kuis. Durasi ditampilkan dalam menit dan detik.
- Target kosakata menghitung kata unik yang ditambah atau diulas hari ini. Grafik menghitung soal kuis dan aktivitas ulasan. Streak berasal dari hari latihan lokal.

## Peta berkas dan integrasi berikutnya

| Lokasi | Fungsi |
| --- | --- |
| resources/views/welcome.blade.php dan vite.config.js | Halaman awal, favicon asli dan pemuatan aset Vite |
| resources/css/app.css dan summit.svg | Token tema, tata letak responsif, ilustrasi kata harian |
| resources/js/app.js, layout.js, ui.js | Navigasi hash, shell dan komponen bersama |
| resources/js/dashboard.js, vocabulary.js, quiz.js, review.js, settings.js | Enam halaman termasuk Progress di dashboard.js |
| resources/js/sample.js, storage.js, theme.js, language.js | Contoh, persistensi, tema dan bahasa |
| resources/js/quizEngine.js, reviewEngine.js, progress.js | Pembentukan soal, pengulangan dan penghitungan statistik |
| resources/js/csv.js dan validation.js | Transfer dan validasi kosakata |
| tests/frontend.spec.js dan ui-evidence/ | Pengujian browser, konfigurasi dan bukti visual |

Tahap backend perlu menghubungkan identitas pengguna dan preferensi, kepemilikan serta validasi kosakata, penyimpanan sesi dan jawaban, jadwal ulasan, statistik lintas perangkat, serta impor dan ekspor. Migrasikan data lokal dengan persetujuan pengguna. Saat ini seluruh logika belajar berjalan di browser tanpa autentikasi, layanan AI atau endpoint data baru.

## Verifikasi

Dengan server Laravel aktif, jalankan perintah berikut di terminal lain.

```powershell
npx playwright install chromium --only-shell
npx playwright test tests/frontend.spec.js --output=storage/framework/testing/browser
vendor/bin/phpunit tests/Feature/ExampleTest.php
npx ui-evidence doctor --config ./ui-evidence/config.yaml
npx ui-evidence snapshot --config ./ui-evidence/config.yaml --stage primary-flow --base-url http://127.0.0.1:8000 --summary
```

Build Vite, Pint, satu pengujian PHPUnit, sembilan pengujian Playwright dan pemeriksaan git diff --check lulus. npm audit melaporkan nol kerentanan setelah override sharp 0.35.6 untuk ui-evidence. Boost, konfigurasi agen, dan skill lokal berasal dari penyiapan proyek. Dependensi antarmuka meliputi Inter, Lucide, clsx dan tailwind-merge.

[Galeri final](ui-evidence/screenshots/snapshots/20261215-225709/review/index.html) memuat sepuluh tampilan pada dua ukuran, termasuk sesi dan hasil kuis. Lihat juga [laporan](ui-evidence/screenshots/snapshots/20261215-225709/report.en.md) dan [manifest](ui-evidence/screenshots/snapshots/20261215-225709/manifest.json). CLI pada Windows tetap aktif setelah menulis hasil. Bila pesan selesai sudah tampil, proses dapat dihentikan dengan Ctrl+C.

### Audit antarmuka lengkap

Lingkup pemeriksaan mencakup enam halaman, dialog tambah, sesi dan hasil kuis, serta tema gelap pada Blade, JavaScript dan Tailwind 4. Pengujian reflow memakai Chromium pada lebar 320, 375, 390, 430, 768, 1024, 1280, 1440 dan 1920 piksel. Pemeriksaan tambahan mencakup tampilan Indonesia dan lanskap 768 × 390.

| Kategori | Bukti yang diperiksa | Hasil |
| --- | --- | --- |
| Tipografi | Label angka dan daftar kosakata mobile | Dua masalah diperbaiki |
| Permukaan | Kartu, dialog dan posisi tombol setelah validasi | Pergeseran diperbaiki |
| Animasi | Dialog pada kecepatan 10% melalui Chromium dan mode reduced motion | Ukuran tetap 540 × 396 selama perubahan opacity dan transform |
| Ikon | Navigasi, kontrol edit dan hapus, tema | Label tersedia |
| Performa | Build produksi, ukuran aset dan jenis transisi | Tidak ada animasi tata letak pada dialog |

| Tingkat | Lokasi | Sebelum | Sesudah | Dampak |
| --- | --- | --- | --- | --- |
| Sedang | resources/css/app.css baris 534 | Digit sumbu grafik bertumpuk | Label tetap satu baris | Angka terbaca |
| Sedang | resources/css/app.css baris 1145–1177 | Arti dan jenis kata berdempetan | Kolom terpisah dan rata kiri/kanan | Lebih mudah dipindai |
| Tinggi | resources/js/quiz.js baris 60 | Pesan hilang saat fokus berpindah | Validasi diperbarui saat mengetik | Tombol tetap dapat diklik |
| Tinggi | resources/js/validation.js baris 24 | Dua baris impor tanpa ID dianggap sama saat validasi | Duplikat dalam CSV ditolak | Koleksi terhindar dari entri ganda |
| Tinggi | resources/js/review.js | Akses langsung belum menginisialisasi penghitung | Data sesi tersedia saat halaman dibuka | Rating dapat disimpan |

Bayangan yang lebih kuat pada kartu dan animasi pembalikan tiga dimensi tidak digunakan. Batas kartu sudah terlihat dan jawaban dapat langsung dibaca dengan transisi singkat.

**Kesimpulan pemeriksaan visual — Approve.** Axe tidak menemukan pelanggaran pada aturan WCAG yang dijalankan untuk delapan tampilan terang desktop dan delapan tampilan gelap mobile. Ini pemeriksaan otomatis terbatas. Pembaca layar, perangkat fisik, Safari, Firefox, kualitas audio, profil GPU dan audit WCAG 2.2 AA menyeluruh belum diverifikasi.
