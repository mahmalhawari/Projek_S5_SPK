# Implementation Plan Backend — LaptopRank IUQI

**Status:** Rencana SOT, belum merupakan otorisasi implementasi  
**Stack:** Node.js LTS, Express.js, MySQL 8.0+, `mysql2/promise`  
**Akses data:** SQL manual dengan prepared statements; tanpa ORM

## 1. Batas kerja

Backend berada di folder mandiri `sot_backend/`, menggunakan package dan konfigurasi sendiri, serta berkomunikasi dengan frontend melalui API HTTP. Jangan mengubah kode atau SOT frontend sebagai bagian dari implementasi backend tanpa permintaan terpisah.

Permintaan saat ini mengotorisasi pembuatan dokumen SOT dan `seed.sql` saja. Pembuatan server/API tetap menunggu otorisasi implementasi tersendiri.

## 2. Arsitektur

1. **Routes:** deklarasi path, method, middleware, dan controller.
2. **Controllers:** pemetaan request/response HTTP; tidak berisi SQL atau SAW.
3. **Services:** use case, transaksi, autentikasi, dan orkestrasi.
4. **Domain:** validasi kriteria, aturan bobot, normalisasi, skor, ranking.
5. **Repositories:** query MySQL dengan `mysql2/promise`; semua input memakai placeholder.
6. **Database:** migrasi SQL eksplisit dan seed idempotent.
7. **Middleware:** autentikasi, validasi, error handler, dan request ID.

Repository mengembalikan objek JavaScript dengan nama properti camelCase. Kolom SQL menggunakan snake_case.

## 3. Struktur yang disarankan

```text
sot_backend/
├── agent.md
├── seed.sql
├── docs/
│   ├── prd.md
│   ├── implementation_plan.md
│   └── API_SPECH.md
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── domain/
│   ├── repositories/
│   ├── middleware/
│   └── validators/
├── db/
│   └── migrations/
└── tests/
```

Folder `src/`, `db/`, dan `tests/` adalah rencana struktur, bukan file implementasi yang dibuat pada tugas ini.

## 4. Skema data

- `laptops`: atribut katalog, nilai tujuh kriteria, metadata display, status demo/kelayakan, dan `source_order`.
- `criteria`: ID, kode, nama, arah, unit, bobot default, urutan, dan deskripsi.
- `criterion_weights`: bobot aktif untuk setiap kriteria; update ketujuh nilai harus satu transaksi.
- `admin_users`: email unik, hash password, status aktif, dan peran admin; tidak ada admin/password default di seed.

Detail kolom serta constraint final ditetapkan pada migrasi SQL saat fase implementasi. `seed.sql` merupakan bootstrap awal untuk tabel laptop, kriteria, bobot, dan tabel akun kosong.

## 5. Langkah implementasi

1. **Konfirmasi kontrak dan lingkungan:** versi Node/MySQL yang tersedia, origin frontend, format konfigurasi deployment, serta cara provisioning akun admin.
2. **Scaffold backend mandiri:** package manifest, Express app, server, konfigurasi env, dan health check.
3. **Bootstrap database:** migrasi schema SQL; gunakan pool `mysql2/promise`; jalankan seed di database pengembangan.
4. **Repository dan validasi:** query terparameterisasi, mapping SQL ke domain, pagination serta filter.
5. **Domain SAW:** satu fungsi murni dengan aturan pada PRD dan unit test.
6. **API publik:** katalog, detail, kriteria, bobot, ranking.
7. **Autentikasi/admin:** login, middleware bearer token, CRUD laptop, update bobot atomik.
8. **Hardening:** error response, CORS allowlist, rate limit login, batas body, dan log tanpa secret.
9. **Verifikasi integrasi:** kontrak API, validasi SQL, tes integrasi terhadap MySQL, lalu uji dengan frontend tanpa mengubah kontraknya diam-diam.

## 6. Kebijakan SQL dan transaksi

- ORM dan query builder tidak digunakan.
- Query gunakan `?` placeholder dari `mysql2`; nilai request tidak digabung ke string SQL.
- Nama kolom, tabel, dan arah sort yang dinamis harus berasal dari allowlist kode, bukan input bebas.
- Update bobot: validasi lengkap dan jumlah 100 sebelum transaksi; update seluruh baris dalam transaksi; rollback bila satu langkah gagal.
- Create/update/delete laptop menggunakan transaksi bila memengaruhi lebih dari satu tabel.
- Gunakan migrasi maju yang dapat ditinjau; jangan menghapus data atau menjalankan reset destruktif otomatis.
- Seed menggunakan ID stabil dan dapat dijalankan berulang tanpa membuat duplikat.

## 7. Pengujian

### Unit

- Validasi field laptop dan total bobot.
- Normalisasi cost/benefit dan perhitungan kontribusi.
- Skor penuh, sorting, tie rank, dan urutan stabil.
- Filter gabungan dan pembentukan pagination.

### Integrasi

- Repository MySQL dan migrasi pada versi MySQL target.
- API sukses, input invalid, ID tidak ditemukan, dan error database.
- Endpoint admin menolak token tidak valid.
- Update bobot gagal/berhasil secara atomik.
- Seed dapat dijalankan dua kali dan menghasilkan jumlah record yang sama.

### Quality gate

- Tes unit dan integrasi lulus.
- Lint/build backend lulus.
- Tidak ada secret dalam source, test output, atau SQL seed.
- Tidak ada query dengan interpolasi input pengguna.
- API diuji terhadap contoh kontrak pada [API_SPECH.md](./API_SPECH.md).

## 8. Dependencies yang direncanakan

Dependencies runtime untuk fase implementasi: Express, `mysql2`, konfigurasi env, validasi request, hashing password, JWT, dan rate limiting login. Pilihan serta versi paket harus ditinjau sebelum ditambahkan ke package backend. Jangan menambah dependency ke package frontend.

## 9. Risiko dan keputusan yang harus dikonfirmasi sebelum coding

- Asal dan masa berlaku akun admin serta proses reset password.
- URL/origin frontend untuk CORS.
- Apakah autentikasi backend menggantikan Supabase Auth di frontend atau menjadi adapter terpisah.
- Apakah perubahan katalog perlu audit trail/soft delete.
- Apakah data local saat ini akan diverifikasi sebelum dipakai sebagai data penelitian.

Keputusan ini tidak boleh ditebak saat coding. Kontrak perubahan wajib diperbarui di SOT backend sebelum implementasi terkait.
