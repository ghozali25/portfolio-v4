import React, { memo, useEffect, useRef, useState } from "react";

// Gambar hero (GIF/SVG/PNG/JPG/WebP) dengan background putih/terang
// dihilangkan saat render agar menyatu di dark maupun light mode
// (tidak belang). GIF didecode per-frame (ImageDecoder) lalu tiap
// frame dibersihkan background-nya di canvas dan diputar ulang,
// jadi animasinya tetap bergerak. Bila decode/CORS gagal, fallback
// <img> mix-blend-multiply: putih menyatu dengan latar gelap/terang.
function keyOutWhiteBackground(ctx, w, h) {
  const data = ctx.getImageData(0, 0, w, h);
  const d = data.data;
  const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
  const nearWhite = (i) => d[i] > 232 && d[i + 1] > 232 && d[i + 2] > 232 && d[i + 3] > 200;
  if (!corners.every(nearWhite)) return false;
  const seen = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const k = y * w + x;
    if (seen[k]) return;
    seen[k] = 1;
    const i = k * 4;
    if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) stack.push(k);
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const k = stack.pop();
    const i = k * 4;
    const m = Math.min(d[i], d[i + 1], d[i + 2]);
    d[i + 3] = m > 245 ? 0 : Math.round(d[i + 3] * Math.max(0, (245 - m) / 45));
    const x = k % w;
    const y = (k / w) | 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  ctx.putImageData(data, 0, 0);
  return true;
}

const HeroMediaImage = memo(({ src, alt, className = "w-full h-auto max-h-[560px] object-contain bg-transparent" }) => {
  const canvasRef = useRef(null);
  const [mode, setMode] = useState("img"); // img | canvas
  const [url, setUrl] = useState(src);
  const isGif = /\.gif($|\?)/i.test(src || "");
  const isSvg = /\.svg($|\?)/i.test(src || "");

  // GIF: decode frame, bersihkan background putih, putar di canvas.
  useEffect(() => {
    setMode("img");
    setUrl(src);
    if (!src || !isGif || typeof window === "undefined" || !("ImageDecoder" in window)) return undefined;
    let alive = true;
    let raf = 0;
    (async () => {
      try {
        const res = await fetch(src, { mode: "cors" });
        if (!res.ok) return;
        const buf = await res.arrayBuffer();
        const decoder = new window.ImageDecoder({ data: buf, type: "image/gif" });
        await decoder.tracks.ready;
        const track = decoder.tracks.selectedTrack;
        const count = track?.frameCount || 0;
        if (!count) return;
        const frames = [];
        for (let i = 0; i < count && alive; i++) {
          const { image } = await decoder.decode({ frameIndex: i });
          const scale = Math.min(1, 720 / Math.max(image.displayWidth, image.displayHeight));
          const w = Math.max(1, Math.round(image.displayWidth * scale));
          const h = Math.max(1, Math.round(image.displayHeight * scale));
          const c = document.createElement("canvas");
          c.width = w; c.height = h;
          const ctx = c.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(image, 0, 0, w, h);
          keyOutWhiteBackground(ctx, w, h);
          frames.push({ canvas: c, duration: Math.max(20, (image.duration || 100000) / 1000) });
          image.close();
        }
        decoder.close();
        if (!alive || !frames.length) return;
        setMode("canvas");
        requestAnimationFrame(() => {
          const canvas = canvasRef.current;
          if (!canvas || !alive) return;
          canvas.width = frames[0].canvas.width;
          canvas.height = frames[0].canvas.height;
          const ctx = canvas.getContext("2d");
          let idx = 0;
          let last = performance.now();
          const tick = (now) => {
            if (!alive) return;
            if (now - last >= frames[idx].duration) {
              last = now;
              idx = (idx + 1) % frames.length;
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(frames[idx].canvas, 0, 0);
            }
            raf = requestAnimationFrame(tick);
          };
          ctx.drawImage(frames[0].canvas, 0, 0);
          raf = requestAnimationFrame(tick);
        });
      } catch { /* CORS/decode gagal: fallback img blend di bawah */ }
    })();
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [src, isGif]);

  // Gambar statis raster: flood-fill background putih sekali.
  useEffect(() => {
    if (!src || isGif || isSvg) return undefined;
    let alive = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        if (keyOutWhiteBackground(ctx, w, h) && alive) setUrl(canvas.toDataURL("image/png"));
      } catch { /* tampilkan gambar asli */ }
    };
    img.src = src;
    return () => { alive = false; };
  }, [src, isGif, isSvg]);

  if (mode === "canvas") {
    return <canvas ref={canvasRef} role="img" aria-label={alt} className={className} />;
  }
  // GIF fallback / SVG / raster: multiply membuat putih menyatu
  // dengan latar dark maupun light.
  return (
    <img
      src={url}
      alt={alt}
      loading="eager"
      className={`${className} ${isGif ? "mix-blend-multiply" : ""}`}
    />
  );
});

export default HeroMediaImage;
