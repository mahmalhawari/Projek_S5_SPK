# PRD Backend — LaptopRank IUQI

**Status:** Draft SOT for the separate backend  
**Version:** 1.0  
**Date:** 2026-11-30  
**Stack:** Node.js LTS, Express.js, MySQL 8.0+, `mysql2`  
**Database access:** SQL langsung dengan prepared statements; tanpa ORM

## 1. Tujuan

Backend menyediakan API untuk data laptop, kriteria, bobot, hasil perhitungan SAW, dan pengelolaan oleh admin. Backend ini merupakan proyek terpisah dari frontend Vite/React yang sudah ada.

Dokumen ini hanya berlaku untuk folder `sot_backend/`. Dokumen ini tidak mengubah SOT frontend pada folder `docs/` di root. Permintaan ini mencakup pembuatan dokumen SOT dan file bootstrap/seed SQL, bukan implementasi server.

## 2. Pengguna dan kebutuhan

- **Mahasiswa:** melihat katalog, detail laptop, kriteria, bobot aktif, dan pemeringkatan.
- **Admin:** masuk, mengelola alternatif laptop, dan memperbarui bobot resmi.
- **Frontend:** mengonsumsi API JSON dengan kontrak konsisten dan dapat menampilkan pesan validasi yang jelas.

## 3. Ruang lingkup

### Termasuk

- REST API berprefix `/api/v1`.
- Koneksi MySQL melalui `mysql2/promise`.
- Katalog laptop dengan pencarian, filter gabungan, dan pagination.
- Kriteria serta bobot aktif.
- Kalkulasi SAW terpusat di domain backend.
- Login admin dan proteksi endpoint perubahan data.
- CRUD alternatif laptop untuk admin.
- Validasi input, penanganan error, konfigurasi melalui environment, serta tes.
- SQL bootstrap yang memuat tabel minimum dan snapshot data lokal saat ini.

### Tidak termasuk

- Mengubah atau menghapus implementasi frontend.
- Scraping, sinkronisasi cloud tambahan, live price, checkout, pembayaran, atau affiliate.
- Registrasi admin publik, role selain admin, multi-tenant, dan dashboard analitik baru.
- Klaim bahwa data seed telah diverifikasi atau merupakan harga pasar terkini.
- ORM, query builder, atau akses SQL dengan interpolasi input pengguna.

## 4. Kebutuhan fungsional

### FR-01 — Health check

API menyediakan pemeriksaan kesiapan proses dan koneksi database tanpa membocorkan kredensial atau detail internal.

### FR-02 — Katalog laptop

- Pengunjung dapat membaca daftar laptop dan detail berdasarkan ID.
- Pencarian nama, model, SKU, atau brand dan semua filter numerik bersifat konjungtif.
- Hasil daftar memiliki pagination dengan batas ukuran halaman.
- Data demo boleh terlihat di katalog, tetapi wajib diberi penanda.
- Data dummy tidak ditampilkan sebagai data pasar terverifikasi.

### FR-03 — Kriteria dan bobot

- Menyediakan tujuh kriteria stabil: `price`, `processorScore`, `ram`, `ssd`, `batteryMah`, `weight`, dan `displayScore`.
- Arah kriteria: harga dan berat adalah `cost`; lima kriteria lain adalah `benefit`.
- Bobot disimpan sebagai persentase; bobot aktif harus berjumlah tepat 100%.
- Tidak ada normalisasi bobot otomatis.
- Pembaruan bobot dilakukan atomik; jika validasi gagal, bobot lama tetap aktif.

### FR-04 — Perhitungan dan ranking SAW

- Perhitungan menggunakan satu domain service bersama.
- Kandidat ranking adalah laptop yang `isDemo = false`, `researchEligible = true`, dan mempunyai seluruh nilai kriteria valid.
- Filter katalog tidak mengubah candidate set ranking.
- Benefit: `r_ij = x_ij / max(x_j)`.
- Cost: `r_ij = min(x_j) / x_ij`.
- Skor: `V_i = sum(weight_percent / 100 * r_ij)`.
- Harga dan berat untuk cost harus positif. Semua nilai dan hasil antara harus finite.
- Urutkan dengan skor penuh, bukan skor tampilan. Skor sama berbagi rank; urutan tampilan mengikuti `sourceOrder` yang stabil.
- Respons detail menyertakan nilai mentah, normalisasi, bobot, kontribusi, skor, dan rank dari hasil kalkulasi yang sama.

### FR-05 — Admin

- Admin dapat login menggunakan kredensial yang sudah diprovisikan secara terpisah.
- Tidak ada endpoint registrasi publik.
- Endpoint tulis hanya dapat dipanggil oleh admin terautentikasi.
- Admin dapat membuat, membaca, memperbarui, dan menghapus laptop.
- Admin dapat mengganti seluruh bobot aktif melalui satu request tervalidasi.

### FR-06 — Validasi dan error

- Validasi dilakukan pada batas API dan domain.
- Input invalid menghasilkan respons 4xx yang konsisten dan tidak mengubah data.
- Error internal tidak mengirim stack trace atau kredensial ke klien.
- Query database menggunakan parameter binding, bukan interpolasi nilai input.

## 5. Kontrak data kriteria

| ID | Nama | Arah | Unit / ketentuan |
|---|---|---|---|
| `price` | Harga Laptop | Cost | IDR, positif |
| `processorScore` | Performa Prosesor | Benefit | Skala rubrik 1–5 |
| `ram` | Kapasitas RAM | Benefit | GB, positif |
| `ssd` | Kapasitas SSD | Benefit | GB, positif |
| `batteryMah` | Kapasitas Baterai | Benefit | mAh, positif |
| `weight` | Berat Laptop | Cost | kg, positif |
| `displayScore` | Kualitas Layar | Benefit | Komposit rubrik 1–5 |

Nilai rubrik dan asumsi kapasitas adalah model penelitian yang perlu diverifikasi oleh pemilik proyek. Metrik baterai mAh tidak sepenuhnya menggambarkan energi tanpa voltase/Wh. Seed mempertahankan metadata sumber dari aplikasi, tetapi metadata tersebut bukan hasil verifikasi backend.

## 6. Keamanan minimum

- Kredensial database, secret token, dan konfigurasi CORS berasal dari environment.
- Simpan hash password admin; jangan simpan atau log password teks biasa.
- Token akses admin bersifat terbatas waktu dan hanya dikirim melalui header `Authorization: Bearer`.
- Batasi CORS ke origin yang diizinkan.
- Validasi dan batasi panjang input, ukuran body, pagination, serta pencarian.
- Gunakan akun database dengan hak minimum dan transaksi untuk perubahan multi-row.
- Jangan menaruh secret, akun admin, atau password contoh dalam seed SQL atau repository.

## 7. Kriteria penerimaan

- Semua endpoint dalam [API_SPECH.md](./API_SPECH.md) tersedia dengan bentuk request/response yang ditetapkan.
- Server dapat berjalan tanpa konfigurasi frontend dan gagal dengan pesan aman bila konfigurasi wajib tidak tersedia.
- Tidak ada akses database melalui ORM.
- Query baca/tulis menggunakan prepared statements.
- Bobot tidak valid tidak pernah mengubah bobot aktif.
- Katalog dapat difilter bersama-sama tanpa mengubah perhitungan ranking.
- Tes mencakup normalisasi benefit/cost, weight total, input tidak valid, tie, akses admin, dan transaksi update bobot.
- SQL seed dapat dijalankan pada MySQL 8.0+ terpilih dan aman dijalankan ulang.
- Tidak ada klaim bahwa record seed merupakan listing/harga yang terverifikasi.

## 8. Batas perubahan

Perubahan pada endpoint, arah kriteria, konvensi bobot, autentikasi, atau skema database harus diperbarui pada SOT backend terlebih dahulu. Implementasi server merupakan fase terpisah yang memerlukan otorisasi eksplisit.
