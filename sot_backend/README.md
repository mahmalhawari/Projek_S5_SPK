# LaptopRank IUQI Backend

Backend terpisah berbasis Node.js, Express, dan MySQL 8. Query SQL memakai `mysql2/promise` dengan prepared statements.

## Menyiapkan lingkungan

1. Gunakan Node.js LTS dan MySQL 8.0+.
2. Buat database dan akun MySQL dengan hak minimum di luar aplikasi.
3. Salin `.env.example` menjadi `.env`, lalu isi koneksi database, `JWT_SECRET` acak minimal 32 karakter, dan `CORS_ORIGINS` yang sesuai.
4. Pilih database yang benar dan jalankan `seed.sql`. Seed membuat skema serta data ilustratif secara idempotent; seed tidak membuat akun admin dan tidak memverifikasi data laptop.
5. Provision akun admin secara terpisah sesuai prosedur pengelola sistem (`npm run admin:create`). Simpan hanya hash bcrypt di `admin_users.password_hash`; jangan menaruh password atau secret di repository.
6. Jalankan `npm install`, `npm run check`, `npm test`, lalu `npm start`.

API tersedia di `/api/v1`. Server akan gagal saat konfigurasi wajib tidak tersedia. Endpoint health mengembalikan status aman tanpa rincian koneksi. Skema SQL juga tersedia di `db/migrations/001_initial_schema.sql`.

## Environment

Lihat `.env.example` untuk nama variabel konfigurasi. `CORS_ORIGINS` menerima daftar origin dipisahkan koma. Login admin memakai access token Bearer bertanda tangan HS256.

## Gambar laptop

Jalankan migrasi `db/migrations/002_laptop_image_url.sql` setelah migrasi awal. Atur `IMAGE_STORAGE_DIR` ke sebuah persistent volume pada hosting dan `IMAGE_PUBLIC_BASE_URL` ke origin publik API (tanpa slash di akhir). Direktori gambar disajikan publik melalui `/api/v1/media/laptops/:filename`; pastikan domain API dapat diakses browser frontend. Jangan gunakan disk container tanpa persistent volume untuk deployment.

Upload memerlukan token admin dan menerima JPG, PNG, atau WebP dengan batas 5 MB:

```http
POST /api/v1/admin/laptops/{id}/image
Authorization: Bearer <accessToken>
Content-Type: multipart/form-data; boundary=...
```

Field form bernama `image`. Respons sukses:

```json
{ "data": { "imageUrl": "https://api.example.com/api/v1/media/laptops/<filename>" } }
```

`DELETE /api/v1/admin/laptops/{id}/image` mengembalikan `204`. List dan detail laptop menyertakan `imageUrl`, bernilai `null` bila belum ada gambar. Penghapusan laptop menghapus file gambarnya setelah baris database terhapus. Tambahkan origin frontend persis ke `CORS_ORIGINS`; preflight `OPTIONS` mengizinkan `Authorization`, `Content-Type`, dan metode `POST` serta `DELETE`.

## Pengujian

`npm test` menjalankan tes unit domain, validasi, query, dan endpoint API (dengan mock DB) tanpa membutuhkan MySQL. Untuk menjalankan tes integrasi MySQL nyata, pastikan `.env` mengarah ke database MySQL 8.0+ yang aktif lalu jalankan `RUN_MYSQL_INTEGRATION=1 npm test`.
