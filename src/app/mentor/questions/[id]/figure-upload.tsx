"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { recordFigure } from "./figure-actions";

const ALLOWED = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024; // also set on the bucket
const MAX_SIDE = 2000; // bigger images are shrunk before upload

// Shrinks an image (or converts an unusual type) to a PNG no wider/taller
// than MAX_SIDE. Small PNG/JPEG/WebP files are uploaded as they are.
async function prepare(file: File): Promise<Blob> {
  if (ALLOWED.includes(file.type) && file.size <= MAX_BYTES / 2) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/png"));
}

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

// Upload a figure for a question: choose a file, or paste a screenshot
// (e.g. a snip of the diagram from the exam PDF). The image goes straight
// from the browser to the private "figures" bucket, then the server records it.
export function FigureUpload({ questionId, hasFigure }: { questionId: string; hasFigure: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ message: string; isError: boolean } | null>(null);

  async function upload(file: File | null) {
    if (!file || !file.type.startsWith("image/")) return setStatus({ message: "Please choose an image.", isError: true });
    setBusy(true);
    setStatus({ message: "Uploading…", isError: false });
    try {
      const blob = await prepare(file);
      if (blob.size > MAX_BYTES) return setStatus({ message: "That image is too big (over 5 MB). Crop it smaller.", isError: true });
      const type = ALLOWED.includes(blob.type) ? blob.type : "image/png";
      const path = `${questionId}/${crypto.randomUUID()}.${EXT[type]}`;
      const { error } = await createClient().storage.from("figures").upload(path, blob, { contentType: type, upsert: false });
      if (error) return setStatus({ message: "Upload failed. Please try again.", isError: true });
      const result = await recordFigure(questionId, path);
      setStatus(result);
      if (!result.isError) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      onPaste={(e) => {
        const item = [...e.clipboardData.items].find((i) => i.type.startsWith("image/"));
        if (item) {
          e.preventDefault();
          void upload(item.getAsFile());
        }
      }}
      tabIndex={0}
      className="rounded-lg border-2 border-dashed border-zinc-300 p-4 outline-none focus:border-zinc-900"
    >
      <p className="text-sm">
        {hasFigure ? "Replace the figure: " : "Add the figure: "}
        choose an image, or click here and paste a screenshot (⌘V / Ctrl+V). Crop it to just the
        diagram, graph or table.
      </p>
      <input
        type="file"
        accept="image/*"
        disabled={busy}
        onChange={(e) => {
          void upload(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
        className="mt-3 block text-sm"
      />
      {status && (
        <p role="status" className={`mt-2 text-sm ${status.isError ? "text-red-700" : "text-green-700"}`}>
          {status.message}
        </p>
      )}
    </div>
  );
}
