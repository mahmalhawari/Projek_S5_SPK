/**
 * supabase.js — LaptopRank IUQI
 *
 * Supabase tidak digunakan dalam konfigurasi ini.
 * File ini mempertahankan export yang dibutuhkan AuthContext dan AdminLogin
 * agar tidak ada error import, sambil mengarahkan autentikasi ke REST API backend.
 *
 * Jika di masa mendatang Supabase ingin diaktifkan kembali, ganti file ini
 * dengan konfigurasi createClient yang sebenarnya.
 */

export const supabase = null;

export const isSupabaseConfigured = false;

export function requireSupabase() {
  throw new Error(
    'Supabase tidak dikonfigurasi. Autentikasi menggunakan REST API backend.'
  );
}
