import React, { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";

// Live Preview embed (iframe) dipakai Quick View + detail project.
// Di mobile iframe dibuat tinggi (68dvh) supaya demo Odoo benar-benar
// terlihat dan bisa dioperasikan, bukan kotak kecil di bawah lipatan.
const LivePreview = ({ embed, title, dark = false }) => {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const rawUrl = /^https:\/\//i.test(embed || "") ? embed.trim() : "";
  // Spreadsheet/Excel: file .xlsx/.xls/.csv tidak render di iframe,
  // tampilkan lewat Office viewer. Google Sheets: ubah /edit jadi /preview.
  let embedUrl = rawUrl;
  try {
    const u = new URL(rawUrl);
    if (/\.(xlsx|xls|csv|ods)(\?|$)/i.test(u.pathname + u.search)) {
      embedUrl = `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(rawUrl)}`;
    } else if (u.hostname.endsWith("powerbi.com") && u.pathname.includes("/reportEmbed")) {
      embedUrl = rawUrl;
    } else if ((u.hostname === "lookerstudio.google.com" || u.hostname === "datastudio.google.com") && u.pathname.includes("/reporting/") && !u.pathname.includes("/embed/")) {
      embedUrl = rawUrl.replace("/reporting/", "/embed/reporting/");
    } else if (u.hostname === "docs.google.com" && u.pathname.includes("/spreadsheets/")) {
      embedUrl = rawUrl.replace(/\/edit.*$/, "/preview");
    }
  } catch { embedUrl = rawUrl; }
  // Odoo multi-DB (14: HLB + datatest): route /web/auto-login 404 bila
  // session belum punya db (nodb routing). Prime dulu lewat
  // /web/login?db=<db> di iframe yang sama supaya session db ter-set,
  // baru muat URL auto-login. Terverifikasi: fresh 404, sesudah prime 302.
  // Fix permanen di server: server_wide_modules += ag_auto_login.
  let primeUrl = "";
  try {
    const u = new URL(embedUrl);
    const db = u.searchParams.get("db");
    if (db && u.pathname.includes("/web/auto-login")) {
      primeUrl = `${u.origin}/web/login?db=${encodeURIComponent(db)}`;
    }
  } catch { primeUrl = ""; }
  const [src, setSrc] = useState(primeUrl || embedUrl);

  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    setSrc(primeUrl || embedUrl);
    if (!embedUrl) return undefined;
    const t = setTimeout(() => setSlow(true), 8000);
    // Jaga-jaga event load prime tidak datang: tetap lanjut ke embed.
    const p = primeUrl ? setTimeout(() => setSrc(embedUrl), 4000) : undefined;
    return () => { clearTimeout(t); if (p) clearTimeout(p); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [embedUrl]);

  if (!embedUrl) return null;

  return (
    <div className="mt-6">
      <h4 className={`text-sm font-semibold ${dark ? "text-teal-300" : "text-teal-700 dark:text-teal-300"}`}>
        Live Preview
      </h4>
      <div className={`relative mt-2 overflow-hidden rounded-xl border ${dark ? "border-white/10 bg-slate-800" : "border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800"}`}>
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center" role="status" aria-label="Loading live preview">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
          </div>
        )}
        <iframe
          src={src}
          title={`Live preview: ${title || "project"}`}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
          onLoad={() => { if (src !== embedUrl) setSrc(embedUrl); else setLoaded(true); }}
          className="relative block h-[68dvh] max-h-[640px] min-h-[420px] w-full bg-white sm:h-[480px]"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <a
          href={embedUrl} target="_blank" rel="noopener noreferrer"
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition hover:border-teal-400/50 active:scale-95 ${dark ? "border-white/15 text-slate-100" : "border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-100"}`}
        >
          Open live preview <ExternalLink className="h-4 w-4" />
        </a>
        {slow && !loaded && (
          <p className={`text-xs ${dark ? "text-slate-400" : "text-slate-500 dark:text-slate-400"}`}>
            Preview is taking long — the site may block embedding. Use "Open live preview" instead.
          </p>
        )}
      </div>
    </div>
  );
};

export default LivePreview;
