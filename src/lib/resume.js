import { supabase } from "./supabaseClient";

// Education & Experience dinamis dari Supabase (tabel education /
// experience). Tanpa seed: sebelum SQL dijalankan / masih kosong,
// halaman publik menyembunyikan seksinya, admin menampilkan
// pemberitahuan setup. King mengisi riwayatnya sendiri di admin.
export async function fetchResume(table) {
  try {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) return { items: [], missing: true };
    return { items: data || [], missing: false };
  } catch (_) {
    return { items: [], missing: true };
  }
}

export const fetchEducation = () => fetchResume("education");
export const fetchExperience = () => fetchResume("experience");
