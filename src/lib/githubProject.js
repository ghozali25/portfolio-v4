// Proyek contributor GitHub (9router-go, Stashpad, dll.) tampil di tab
// "GitHub Project" tersendiri, terpisah dari tab Projects utama.
//
// Sebuah proyek masuk tab itu bila:
// - Category-nya "GitHub Project" (dipilih dari admin), atau
// - field Github / Link-nya menunjuk repo GitHub milik orang/organisasi
//   lain (github.com/<owner>/<repo>, owner bukan ghozali25) — itu ciri
//   repo tempat king berkontribusi, bukan repo miliknya sendiri.
const GITHUB_CATEGORIES = new Set([
  "github project",
  "github projects",
  "github",
  "contributor",
  "open source",
  "open-source",
]);

const repoParts = (url) => {
  const m = String(url || "").trim().match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s#?]+)/i
  );
  return m ? { owner: m[1], repo: m[2] } : null;
};

export function isGithubProject(project) {
  if (!project) return false;
  const category = String(project.Category || "").trim().toLowerCase();
  if (GITHUB_CATEGORIES.has(category)) return true;
  for (const url of [project.Github, project.Link]) {
    const parts = repoParts(url);
    if (parts && parts.owner.toLowerCase() !== "ghozali25") return true;
  }
  return false;
}

// URL tombol GitHub yang boleh tampil:
// - repo king sendiri (ghozali25) selalu boleh;
// - repo orang lain hanya untuk proyek tab GitHub Project (contributor).
// Selain itu dikosongkan supaya tidak mengarah ke GitHub orang lain
// (aturan king untuk proyek/modulnya sendiri).
export function githubButtonUrl(project) {
  const url = String(project?.Github || "").trim();
  if (!url) return "";
  if (/^https?:\/\/(?:www\.)?github\.com\/ghozali25(\/|$)/i.test(url)) return url;
  if (isGithubProject(project) && repoParts(url)) return url;
  return "";
}
