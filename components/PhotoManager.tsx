"use client";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { PropertyDTO } from "@/contracts";
import { api } from "@/lib/api";
import { Button, ErrorText } from "./ui";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

/** Uploads straight to storage with a presigned URL, then confirms with the server. */
export function PhotoManager({ property }: { property: PropertyDTO }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const set = (p: PropertyDTO) => qc.setQueryData(["property", property.id], p);

  async function upload(files: FileList) {
    setErr(null);
    try {
      let n = 0;
      for (const file of Array.from(files)) {
        n += 1;
        setBusy(`Uploading ${n} of ${files.length}…`);
        if (!ALLOWED.includes(file.type)) throw new Error(`${file.name}: only JPEG, PNG or WebP`);
        const { photoId, upload } = await api<{ photoId: string; upload: { url: string; method: string; headers: Record<string, string> } }>(
          `/properties/${property.id}/photos/upload-url`,
          { method: "POST", json: { contentType: file.type, sizeBytes: file.size } },
        );
        const put = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: file });
        if (!put.ok) throw new Error(`${file.name}: upload failed (${put.status})`);
        set(await api<PropertyDTO>(`/properties/${property.id}/photos/${photoId}/confirm`, { method: "POST" }));
      }
    } catch (e) {
      setErr(e);
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function remove(photoId: string) {
    await api(`/properties/${property.id}/photos/${photoId}`, { method: "DELETE" });
    set({ ...property, photos: property.photos.filter((p) => p.id !== photoId) });
  }

  async function makeCover(photoId: string) {
    const ids = [photoId, ...property.photos.map((p) => p.id).filter((id) => id !== photoId)];
    set(await api<PropertyDTO>(`/properties/${property.id}/photos/order`, { method: "PUT", json: { photoIds: ids } }));
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
        {property.photos.map((p, i) => (
          <div key={p.id} className="group relative overflow-hidden rounded-xl border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" className="aspect-[4/3] w-full object-cover" />
            {i === 0 && <span className="absolute left-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">Cover</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 px-2 py-1 text-xs text-white">
              {i > 0 ? <button onClick={() => makeCover(p.id)}>Make cover</button> : <span />}
              <button onClick={() => remove(p.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <input ref={input} type="file" accept={ALLOWED.join(",")} multiple hidden onChange={(e) => e.target.files?.length && upload(e.target.files)} />
      <Button variant="secondary" disabled={!!busy} onClick={() => input.current?.click()}>{busy ?? "Add photos"}</Button>
      <ErrorText error={err} />
    </div>
  );
}
