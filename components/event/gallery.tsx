"use client";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

type Img = { src: string; thumb: string; full: string };

export function Gallery({ images }: { images: Img[] }) {
  const [idx, setIdx] = useState<number | null>(null);
  const go = useCallback((d: number) => setIdx((i) => (i === null ? i : (i + d + images.length) % images.length)), [images.length]);
  useEffect(() => {
    if (idx === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIdx(null); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [idx, go]);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img, i) => (
          <button key={img.src + i} type="button" onClick={() => setIdx(i)}
            className={`group relative overflow-hidden rounded-xl border border-white/10 ${i === 0 && images.length > 2 ? "col-span-2 row-span-2 aspect-square sm:aspect-auto" : "aspect-square"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.thumb} alt={`Gallery image ${i + 1}`} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
            <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/20" />
          </button>
        ))}
      </div>
      {idx !== null && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="animate-fade-in fixed inset-0 z-[100] grid place-items-center bg-black/90 p-4 backdrop-blur" onClick={() => setIdx(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={idx} src={images[idx].full} alt="" className="animate-pop max-h-[85vh] max-w-[min(100%,1200px)] rounded-2xl object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
          <button className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/10 text-snow hover:bg-white/20" style={{ color: "#fff" }} onClick={() => setIdx(null)}><X className="size-6" /></button>
          {images.length > 1 && <>
            <button className="absolute left-4 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" style={{ color: "#fff" }} onClick={(e) => { e.stopPropagation(); go(-1); }}><ChevronLeft className="size-6" /></button>
            <button className="absolute right-4 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" style={{ color: "#fff" }} onClick={(e) => { e.stopPropagation(); go(1); }}><ChevronRight className="size-6" /></button>
          </>}
          <p className="absolute bottom-5 text-sm" style={{ color: "#fff" }}>{idx + 1} / {images.length}</p>
        </div>,
        document.body,
      )}
    </>
  );
}
