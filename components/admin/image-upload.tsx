"use client";
import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, Trash2, UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Upload an image (drag & drop or click) - or paste an image URL.
 * `value` is the stored URL (/uploads/... for uploaded files).
 */
export function ImageUpload({ value, onChange, name, compact = false, aspect = "aspect-[16/7]" }: { value: string; onChange: (v: string) => void; name?: string; compact?: boolean; aspect?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [showUrl, setShowUrl] = useState(false);

  const upload = async (file?: File | null) => {
    if (!file) return;
    setError("");
    if (file.size > 8 * 1024 * 1024) return setError("Image is too large (max 8 MB).");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed.");
      onChange(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      {name && <input type="hidden" name={name} value={value} />}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files?.[0]); }}
        className={cn("group relative overflow-hidden rounded-xl border-2 border-dashed transition", compact ? "aspect-square w-24 shrink-0" : aspect,
          drag ? "border-fuchsia-500 bg-fuchsia-500/10" : value ? "border-transparent" : "border-white/15 hover:border-white/30")}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/55 opacity-0 transition group-hover:opacity-100">
              <button type="button" onClick={() => input.current?.click()} className="btn btn-sm border border-white/30 bg-white/15 text-snow" title="Replace"><ImagePlus className="size-3.5" />{!compact && "Replace"}</button>
              <button type="button" onClick={() => onChange("")} className="btn btn-sm border border-white/30 bg-white/15 text-snow" title="Remove"><Trash2 className="size-3.5" /></button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400 transition hover:text-white">
            {busy ? <Loader2 className="size-6 animate-spin text-fuchsia-300" /> : <UploadCloud className="size-6" />}
            {!compact && <span className="text-sm font-medium">{busy ? "Uploading…" : "Click or drop an image"}</span>}
            {!compact && !busy && <span className="text-xs text-slate-500">JPG, PNG, WebP · max 8 MB</span>}
          </button>
        )}
        {busy && value && <div className="absolute inset-0 grid place-items-center bg-black/50"><Loader2 className="size-6 animate-spin text-snow" /></div>}
      </div>
      {!compact && (
        showUrl ? (
          <input className="input py-2 sm:text-xs" placeholder="https://… (paste an image link instead)" value={value.startsWith("/uploads/") ? "" : value} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <button type="button" onClick={() => setShowUrl(true)} className="flex items-center gap-1 text-xs text-slate-500 hover:text-white"><Link2 className="size-3" />Use an image link instead</button>
        )
      )}
      {error && <p className="animate-pop text-xs text-red-300">{error}</p>}
    </div>
  );
}
