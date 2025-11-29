import React, { useMemo, useRef, useState } from "react";
import api from "@/api/client";
import { resolveImageUrl } from "@/utils/urls";

type Props = {
  value?: string | null;
  onChange: (url: string | null) => void;
  maxSize?: number; // default 2MB
  label?: string;
};

export default function PhotoUploader({
  value,
  onChange,
  maxSize = 2 * 1024 * 1024,
  label = "Photo",
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [version, setVersion] = useState(0); // cache-buster

  const openPicker = () => inputRef.current?.click();

  const validate = (file: File) => {
    if (!file.type.startsWith("image/")) return "Please choose an image file.";
    if (file.size > maxSize)
      return `Max size is ${(maxSize / 1024 / 1024).toFixed(0)}MB.`;
    return null;
  };

  async function upload(file: File) {
    const err = validate(file);
    if (err) {
      setError(err);
      return;
    }

    setError(null);
    setUploading(true);
    setProgress(10);
    setImgLoaded(false);

    const fd = new FormData();
    fd.append("file", file);

    // আগের ইমেজ থাকলে ব্যাকএন্ডকে জানাই যাতে সে delete করতে পারে
    if (value) {
      fd.append("previousUrl", value);
    }

    try {
      const res = await api.post("/files/photo", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (!e.total) return;
          setProgress(Math.min(95, Math.round((e.loaded / e.total) * 100)));
        },
      });

      const url: string | undefined =
        res.data?.data?.url ?? res.data?.url ?? undefined;

      if (!url) throw new Error("No URL in response");

      setProgress(100);
      setVersion((v) => v + 1);
      onChange(url);
      setError(null);
    } catch (e) {
      console.error("Upload failed", e);
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) upload(f);
    e.currentTarget.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) upload(f);
  }

  // final src (absolute) + cache-buster
  const imgSrc = useMemo(() => {
    if (!value) return "";
    const abs = resolveImageUrl(value);
    return version ? `${abs}${abs.includes("?") ? "&" : "?"}v=${version}` : abs;
  }, [value, version]);

  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`relative rounded-2xl border border-dashed p-4 sm:p-5 transition
          ${
            dragOver
              ? "border-emerald-500 bg-emerald-50/30"
              : "border-slate-300/70 bg-white"
          }`}
      >
        {value ? (
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20">
              {!imgLoaded && (
                <div className="absolute inset-0 rounded-full bg-slate-100 animate-pulse grid place-items-center text-xs text-slate-500">
                  Loading…
                </div>
              )}

              <img
                src={imgSrc}
                alt="Logo"
                className="h-20 w-20 rounded-full object-cover ring-2 ring-white shadow"
                onLoad={() => setImgLoaded(true)}
                onError={() => {
                  setImgLoaded(true);
                  setError("Could not load image.");
                }}
                loading="lazy"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openPicker}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-sm hover:bg-slate-800"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  setImgLoaded(false);
                  setError(null);
                  onChange(null);
                }}
                className="px-3 py-1.5 rounded-lg border text-sm hover:bg-slate-50"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={openPicker}
            className="w-full flex flex-col items-center justify-center gap-2 py-8"
          >
            <div className="h-12 w-12 rounded-full bg-slate-100 grid place-items-center">
              <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-500">
                <path
                  fill="currentColor"
                  d="M12 5v8m0 0l-3-3m3 3l3-3M5 19h14a2 2 0 002-2V9a2 2 0 00-2-2h-3l-2-2H10L8 7H5a2 2 0 00-2 2v6a4 4 0 004 4z"
                />
              </svg>
            </div>
            <div className="text-sm">
              <span className="font-medium text-slate-900">
                Click to upload
              </span>
              <span className="text-slate-500"> or drag & drop</span>
            </div>
            <div className="text-xs text-slate-500">PNG, JPG — up to 2MB</div>
          </button>
        )}

        {uploading && (
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-slate-100 rounded-b-2xl overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onFile}
        />
      </div>

      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
    </div>
  );
}
