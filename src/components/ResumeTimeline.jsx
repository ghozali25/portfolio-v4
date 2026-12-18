import React, { useEffect, useState } from "react";
import SectionHeading from "./SectionHeading";
import { fetchEducation, fetchExperience } from "../lib/resume";

// Logo perusahaan/university: bentuk asli logo (tanpa circle, tanpa
// latar putih), tinggi sama seperti sebelumnya (h-11 / sm:h-14),
// lebar mengikuti rasio logo. Background PUTIH dihilangkan saat render
// (flood-fill dari tepi, hanya piksel nyaris putih) agar menyatu dengan
// kartu; logo berlatar warna/gelap (mis. FishLog biru) tampil apa adanya.
// Upload di admin tetap tanpa auto-remove (keputusan king 2026-12-18).
function OrgLogo({ src, alt }) {
  const [url, setUrl] = useState(src);
  useEffect(() => {
    let alive = true;
    setUrl(src);
    if (!src || /\.svg($|\?)/i.test(src)) return undefined;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const scale = Math.min(1, 512 / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h), d = data.data;
        // Hanya proses bila sudut-sudutnya nyaris putih & opak.
        const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
        const nearWhite = (i) => d[i] > 232 && d[i + 1] > 232 && d[i + 2] > 232 && d[i + 3] > 200;
        if (!corners.every(nearWhite)) return;
        const seen = new Uint8Array(w * h), stack = [];
        const push = (x, y) => {
          if (x < 0 || y < 0 || x >= w || y >= h) return;
          const k = y * w + x;
          if (seen[k]) return;
          seen[k] = 1;
          const i = k * 4;
          // Lolos flood hanya lewat piksel terang; tepi anti-alias
          // (abu sangat muda) ikut dilunakkan alpha-nya.
          if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) stack.push(k);
        };
        for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
        for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
        while (stack.length) {
          const k = stack.pop(), i = k * 4;
          const m = Math.min(d[i], d[i + 1], d[i + 2]);
          d[i + 3] = m > 245 ? 0 : Math.round(d[i + 3] * Math.max(0, (245 - m) / 45));
          const x = k % w, y = (k / w) | 0;
          push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
        }
        ctx.putImageData(data, 0, 0);
        if (alive) setUrl(canvas.toDataURL("image/png"));
      } catch { /* CORS/gagal: tampilkan logo asli */ }
    };
    img.src = src;
    return () => { alive = false; };
  }, [src]);
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      className="h-11 sm:h-14 w-auto max-w-[7rem] sm:max-w-[9rem] shrink-0 object-contain"
    />
  );
}

// Timeline alternating kiri-kanan, garis di tengah (desktop).
// Mobile: garis di kiri, semua kartu satu sisi.
// Data dinamis dari Supabase; kosong / tabel belum ada = sembunyi.
function Timeline({ title, subtitle, items }) {
  if (!items.length) return null;
  return (
    <div className="mt-16">
      <SectionHeading title={title} subtitle={subtitle} />

      <div className="relative mt-10">
        {/* Garis tengah (desktop) / kiri (mobile) */}
        <div className="absolute top-0 bottom-0 left-5 md:left-1/2 md:-translate-x-1/2 w-[3px] rounded-full bg-gradient-to-b from-[#2563eb] to-[#14b8a6] opacity-70" />

        <div className="space-y-8 md:space-y-0">
          {items.map((item, i) => {
            const left = i % 2 === 0;
            return (
              <div
                key={item.id || i}
                className="relative md:grid md:grid-cols-2 md:gap-12 lg:gap-14 md:mb-10 last:md:mb-0"
              >
                {/* Titik di garis: fade-in dari bawah ke atas saja,
                    sejajar garis — tidak mengikuti animasi border kartu.
                    Wrapper luar yang memposisikan (-translate-x-1/2),
                    span dalam yang dianimasikan AOS fade-up. */}
                <span className="absolute top-6 left-5 md:left-1/2 -translate-x-1/2 z-10">
                  <span
                    className="block w-4 h-4 rounded-full bg-[#14b8a6] border-[3px] border-[#2563eb] shadow-[0_0_0_4px_rgba(20,184,166,0.25)]"
                    data-aos="fade-up"
                    data-aos-duration="800"
                  />
                </span>

                <div
                  className={`ml-12 sm:ml-14 md:ml-0 min-w-0 ${
                    left ? "md:col-start-1 md:text-right" : "md:col-start-2 md:text-left"
                  }`}
                  data-aos={left ? "fade-right" : "fade-left"}
                  data-aos-duration="800"
                >
                  <div className={`w-full min-w-0 h-full bg-gray-900/50 backdrop-blur-lg rounded-2xl p-4 sm:p-6 border border-white/10 transition-all duration-300 hover:scale-[1.01] hover:shadow-2xl text-left ${left ? "md:text-right" : ""}`}>
                    {(item.period || item.gpa) && (
                      <div className={`flex flex-wrap gap-2 mb-3 ${left ? "md:justify-end" : ""}`}>
                        {item.period && (
                          <span className="inline-block px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold text-teal-400 border border-[#14b8a6]/50">
                            {item.period}
                          </span>
                        )}
                        {item.gpa && (
                          <span className="inline-block px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold text-white bg-gradient-to-r from-[#2563eb] to-[#14b8a6]">
                            GPA {item.gpa}
                          </span>
                        )}
                      </div>
                    )}
                    {/* Logo bentuk asli (transparan, tanpa circle) sejajar
                        blok job title + nama perusahaan */}
                    <div className={`flex items-center gap-3 min-w-0 ${left ? "md:flex-row-reverse" : ""}`}>
                      {item.logo && <OrgLogo src={item.logo} alt={item.organization || title} />}
                      <div className="min-w-0 flex-1">
                        <h4 className="text-base sm:text-xl font-bold text-white leading-snug break-words">{item.title}</h4>
                        {item.organization && (
                          <p className="text-sm sm:text-base font-medium text-teal-400 leading-snug break-words">{item.organization}</p>
                        )}
                      </div>
                    </div>
                    {item.description && (
                      <p className="mt-2 text-left text-sm text-gray-400 leading-relaxed whitespace-pre-line break-words">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ResumeTimeline({ showExperience = true, showEducation = true }) {
  const [education, setEducation] = useState([]);
  const [experience, setExperience] = useState([]);

  useEffect(() => {
    let alive = true;
    Promise.all([fetchEducation(), fetchExperience()]).then(([edu, exp]) => {
      if (!alive) return;
      setEducation(edu.items);
      setExperience(exp.items);
    });
    return () => { alive = false; };
  }, []);

  if ((!showExperience || !experience.length) && (!showEducation || !education.length)) return null;

  return (
    <div
      className="w-full mx-auto text-white overflow-hidden px-4 sm:px-6 lg:px-8 pb-[5%]"
      id="Resume"
    >
      {showExperience && <Timeline title="Experience" subtitle="My professional journey and the roles that shaped my expertise." items={experience} />}
      {showEducation && <Timeline title="Education" subtitle="My academic background and formal education." items={education} />}
    </div>
  );
}
