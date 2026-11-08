"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX = 4.5 * 1024 * 1024;

export function Avatar({
  url,
  size = 32,
  name,
  ring = true,
  className,
}: {
  url?: string;
  size?: number;
  name?: string;
  ring?: boolean;
  className?: string;
}) {
  const initial = (name || "B").trim().charAt(0).toUpperCase() || "B";
  const style = { width: size, height: size };
  return (
    <span
      style={style}
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full",
        ring ? "border border-gold/30 bg-gold/10" : "border border-white/10 bg-white/[.05]",
        className,
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={name || "avatar"} className="h-full w-full object-cover" />
      ) : (
        <span
          className="font-display font-bold text-gold"
          style={{ fontSize: Math.max(9, Math.round(size * 0.42)) }}
        >
          {initial}
        </span>
      )}
    </span>
  );
}

/** Uploader used on the Profile page. */
export function AvatarUploader({
  currentUrl,
  name,
  onSaved,
}: {
  currentUrl?: string;
  name?: string;
  onSaved: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [preview, setPreview] = useState<string | null>(currentUrl || null);

  useEffect(() => {
    setPreview(currentUrl || null);
  }, [currentUrl]);

  async function pick(file: File) {
    setErr("");
    if (!file.type.startsWith("image/")) {
      setErr("that is not an image");
      return;
    }
    if (file.size > MAX) {
      setErr(`${(file.size / 1024 / 1024).toFixed(1)}MB — keep it under 4.5MB`);
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("could not read the file"));
        r.readAsDataURL(file);
      });
      // shrink to 512px max so uploads stay quick and inside the bucket limit
      const small = await shrink(dataUrl, 512);
      setPreview(small);
      const res = await fetch("/api/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: small }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      onSaved(data.avatar_url);
    } catch (e) {
      setErr((e as Error).message);
      setPreview(currentUrl || null);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/avatar", { method: "DELETE" });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setPreview(null);
      onSaved("");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative">
        <Avatar url={preview || undefined} name={name} size={92} />
        {preview ? (
          <span className="absolute -bottom-1 -right-1 rounded-full border border-ink bg-gold px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-ink">
            live
          </span>
        ) : null}
      </div>

      <div className="min-w-[220px]">
        <div className="kicker mb-2">Profile picture</div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => inputRef.current?.click()}
            className="btn-gold"
            disabled={busy}
          >
            <Upload className="h-4 w-4" /> {busy ? "Uploading…" : preview ? "Replace" : "Upload picture"}
          </button>
          {preview ? (
            <button onClick={remove} className="btn-ghost" disabled={busy}>
              <Trash2 className="h-4 w-4" /> Remove
            </button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) pick(f);
            e.target.value = "";
          }}
        />
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-white/30">
          <Camera className="h-3.5 w-3.5" />
          JPG, PNG, WebP or GIF · under 4.5MB · resized to 512px automatically
        </p>
        {err ? <p className="mt-2 text-[12px] text-signal-red">{err}</p> : null}
      </div>
    </div>
  );
}

function shrink(dataUrl: string, max: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0, w, h);
      const isPng = dataUrl.startsWith("data:image/png");
      resolve(canvas.toDataURL(isPng ? "image/png" : "image/jpeg", 0.9));
    };
    img.onerror = () => reject(new Error("could not decode that image"));
    img.src = dataUrl;
  });
}
