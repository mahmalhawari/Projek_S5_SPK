# API Specification — LaptopRank IUQI

**Status:** Draft SOT API backend  
**Base path:** `/api/v1`  
**Transport:** HTTPS di deployment; JSON UTF-8  
**Database:** MySQL; akses langsung melalui prepared statements, tanpa ORM

## 1. Aturan umum

- Semua field JSON menggunakan `camelCase`; nama kolom MySQL menggunakan `snake_case`.
- Timestamp API menggunakan ISO 8601 UTC. Harga berupa integer Rupiah; skor/bobot berupa angka JSON.
- Resource laptop di katalog dapat memuat record demo. Ranking selalu mengecualikan record demo dan alternatif yang tidak layak.
- Filter katalog tidak membatasi kandidat kalkulasi SAW.
- Jangan mengirim stack trace, SQL, token, hash password, atau konfigurasi rahasia pada response.

## 2. Bentuk respons

### Sukses

```json
{
  "data": {},
  "meta": {}
}
```

`meta` boleh dihilangkan jika tidak relevan.

### Error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Permintaan tidak valid.",
    "details": [
      {
        "field": "weights.price",
        "message": "Total bobot harus tepat 100."
      }
    ],
    "requestId": "..."
  }
}
```

`details` hanya berisi informasi aman yang membantu memperbaiki input.

## 3. Autentikasi

Endpoint bertanda **Admin** memerlukan `Authorization: Bearer <accessToken>`. Login mengembalikan access token dengan masa berlaku terbatas. Akun dibuat/provisioning oleh pengelola sistem; API tidak menyediakan registrasi publik.

## 4. Endpoint publik

### `GET /api/v1/health`

Pemeriksaan proses dan database. Kembalikan `200` jika siap, `503` bila dependency database tidak siap.

```json
{
  "data": {
    "status": "ok",
    "database": "ok"
  }
}
```

Jangan menyertakan hostname, user, password, atau stack trace.

### `GET /api/v1/laptops`

Parameter query opsional:

| Parameter | Tipe | Arti |
|---|---|---|
| `q` | string | Cari nama/model/SKU/brand |
| `brand` | string | Brand exact match |
| `minPrice` | integer | Harga minimum inklusif |
| `maxPrice` | integer | Harga maksimum inklusif |
| `ram` | integer | Kapasitas RAM dalam GB |
| `ssd` | integer | Kapasitas SSD dalam GB |
| `page` | integer | Default `1` |
| `pageSize` | integer | Default `20`, maksimum `100` |

Semua filter harus diterapkan bersama-sama. Sorting default mengikuti `sourceOrder` lalu ID; input sort dari pengguna tidak didukung pada versi awal.

```json
{
  "data": [
    {
      "id": "r-01",
      "brand": "Asus",
      "model": "VivoBook Go 14 E1404FA-NK521WS",
      "price": 5299000,
      "processorScore": 4,
      "ram": 8,
      "ssd": 512,
      "batteryMah": 5000,
      "weight": 1.38,
      "displayScore": 2.67,
      "isDemo": false,
      "researchEligible": true
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 7,
    "totalPages": 1
  }
}
```

### `GET /api/v1/laptops/:id`

Kembalikan semua data spesifikasi publik untuk satu alternatif. Bila ID tidak dikenal, `404 NOT_FOUND`. Respons tidak menyatakan data terverifikasi.

### `GET /api/v1/criteria`

Kembalikan tujuh definisi kriteria dalam urutan C1–C7, termasuk tipe, unit, deskripsi, skala/rubrik yang tersedia, dan bobot default. Bobot aktif dibaca dari endpoint bobot.

### `GET /api/v1/weights`

Kembalikan bobot aktif dalam persen dan total:

```json
{
  "data": {
    "weights": {
      "price": 25,
      "processorScore": 15,
      "ram": 15,
      "ssd": 10,
      "batteryMah": 15,
      "weight": 5,
      "displayScore": 15
    },
    "totalWeight": 100
  }
}
```

### `GET /api/v1/rankings`

Hitung hasil menggunakan data kandidat penelitian dan bobot aktif. Tidak menerima filter katalog.

```json
{
  "data": {
    "weightsUsed": {},
    "alternativeCount": 6,
    "rankings": [
      {
        "rank": 1,
        "id": "r-01",
        "name": "Asus VivoBook Go 14 E1404FA-NK521WS",
        "score": 0.95,
        "displayScore": 0.95,
        "rawValues": {},
        "normalizedValues": {},
        "contributions": {}
      }
    ]
  }
}
```

Contoh skor hanya menjelaskan bentuk respons; nilainya tidak boleh di-hard-code. Score sort memakai nilai penuh. Nilai display boleh dibulatkan secara terpisah.

## 5. Endpoint admin

### `POST /api/v1/auth/login`

Request:

```json
{
  "email": "admin@example.test",
  "password": "provided-out-of-band"
}
```

Response sukses `200` berisi `accessToken`, `tokenType: "Bearer"`, `expiresIn`, dan profil admin minimal `{ id, email, name, role }`. Kredensial contoh di atas bukan akun nyata. Password salah atau akun nonaktif menghasilkan `401 INVALID_CREDENTIALS` tanpa membedakan penyebabnya.

Logout dilakukan dengan menghapus token di klien karena versi awal memakai access token stateless. Jangan menaruh token di URL atau log.

### `POST /api/v1/admin/laptops`

**Admin.** Buat laptop. Request menerima field data laptop yang dapat ditulis; ID dibuat server bila tidak diberikan melalui mekanisme seed/admin. Field kriteria wajib finite dan positif untuk alternatif yang ditandai layak penelitian. Response `201` berisi record hasil tersimpan.

### `PUT /api/v1/admin/laptops/:id`

**Admin.** Perbarui field laptop. Validasi keseluruhan record sebelum menyimpan. `404` jika ID tidak ada; `409` bila SKU unik bertabrakan.

### `DELETE /api/v1/admin/laptops/:id`

**Admin.** Hapus alternatif. Response `204` tanpa body. Tidak ada hard delete melalui route publik.

### `PUT /api/v1/admin/weights`

**Admin.** Mengganti tujuh bobot aktif sekaligus.

```json
{
  "weights": {
    "price": 25,
    "processorScore": 15,
    "ram": 15,
    "ssd": 10,
    "batteryMah": 15,
    "weight": 5,
    "displayScore": 15
  }
}
```

Semua key wajib hadir satu kali; nilainya finite dan non-negatif; total harus tepat 100. Simpan atomik. Jika tidak valid, `422 VALIDATION_ERROR` dan bobot aktif tidak berubah.

### `GET /api/v1/admin/calculations/current`

**Admin.** Kembalikan matriks keputusan, matriks normalisasi, kontribusi tertimbang, skor, rank, dan bobot yang sama dengan hasil `GET /api/v1/rankings`. Endpoint ini tidak menyimpan snapshot historis pada versi awal.

## 6. Status dan kode error

| HTTP | Kode umum | Keterangan |
|---|---|---|
| `400` | `BAD_REQUEST` | Format atau query parameter tidak valid |
| `401` | `UNAUTHENTICATED` / `INVALID_CREDENTIALS` | Token/kredensial tidak valid |
| `403` | `FORBIDDEN` | Identitas tidak memiliki akses admin |
| `404` | `NOT_FOUND` | Resource tidak ada |
| `409` | `CONFLICT` | Konflik unique key atau state |
| `422` | `VALIDATION_ERROR` | Field/domain rule gagal |
| `429` | `RATE_LIMITED` | Batas request terlampaui |
| `500` | `INTERNAL_ERROR` | Error tak terduga, detail internal tidak dibocorkan |
| `503` | `SERVICE_UNAVAILABLE` | Database/dependency belum siap |

## 7. Validasi dan keamanan API

- Batasi `q`, page, pageSize, nilai harga, dan ukuran body.
- Nama sort/kolom tidak boleh berasal dari query mentah; gunakan allowlist.
- Semua query MySQL harus memakai prepared statements.
- Endpoint login perlu rate limit.
- CORS hanya mengizinkan origin dari konfigurasi.
- Login dan semua akses admin harus melalui HTTPS di luar localhost.
- Jangan expose hash password atau field internal akun melalui query katalog.
