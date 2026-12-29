"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";
import { removeKudoImageAction, uploadKudoImageAction } from "@/app/(protected)/kudos/actions";
import { checkImageFile, KUDO_IMAGE_TYPES, KUDO_LIMITS } from "@/lib/kudo-form";
import { CloseIcon, PlusIcon } from "./icons";

export type KudoImage = { key: string; name: string; preview: string; path: string | null; kept?: boolean };

type ImageFieldProps = {
  images: KudoImage[];
  onChange(update: (current: KudoImage[]) => KudoImage[]): void;
  discarded: RefObject<boolean>;
  labels: { title: string; add: string; max: string; uploading: string; remove(name: string): string; type: string; size: string; failed: string };
};

export function ImageField({ images, onChange, discarded, labels }: ImageFieldProps) {
  const [problem, setProblem] = useState<"type" | "size" | "failed" | null>(null);
  const previews = useRef(new Set<string>());
  const removed = useRef(new Set<string>());
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const created = previews.current;
    return () => created.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const add = (files: File[]) => {
    setProblem(null);
    for (const file of files.slice(0, KUDO_LIMITS.images - images.length)) {
      const issue = checkImageFile(file);
      if (issue) {
        setProblem(issue);
        continue;
      }
      const key = crypto.randomUUID();
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      onChange((current) => [...current, { key, name: file.name, preview, path: null }]);
      const form = new FormData();
      form.set("file", file);
      uploadKudoImageAction(form).then(
        (result) => {
          if (result.ok && (discarded.current || removed.current.has(key))) {
            void removeKudoImageAction(result.path);
          } else if (result.ok) {
            onChange((current) => current.map((image) => (image.key === key ? { ...image, path: result.path } : image)));
          } else {
            setProblem(result.error);
            onChange((current) => current.filter((image) => image.key !== key));
          }
        },
        () => {
          setProblem("failed");
          onChange((current) => current.filter((image) => image.key !== key));
        },
      );
    }
  };

  const remove = (image: KudoImage) => {
    removed.current.add(image.key);
    onChange((current) => current.filter((item) => item.key !== image.key));
    if (image.path && !image.kept) {
      void removeKudoImageAction(image.path);
    }
    requestAnimationFrame(() => input.current?.focus());
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-4">
        {images.map((image) => (
          <span key={image.key} className="relative size-20">
            <Image
              src={image.preview}
              alt={image.name}
              width={80}
              height={80}
              unoptimized
              className={`size-20 rounded border border-gold object-cover ${image.path ? "" : "opacity-50"}`}
            />
            {image.path ? null : <span className="sr-only">{labels.uploading}</span>}
            <button
              type="button"
              aria-label={labels.remove(image.name)}
              onClick={() => remove(image)}
              className="absolute -top-2 -right-2 flex size-5 cursor-pointer items-center justify-center rounded-full bg-danger text-white hover:brightness-90 focus-visible:outline-2 focus-visible:outline-ink"
            >
              <CloseIcon className="size-3.5" />
            </button>
          </span>
        ))}
        {images.length >= KUDO_LIMITS.images ? null : (
          <label className="flex h-12 cursor-pointer items-center gap-1 rounded-lg border border-gold-line bg-white px-2 hover:bg-gold/30 has-focus-visible:outline-2 has-focus-visible:outline-gold-line">
            <PlusIcon className="text-gold-line" />
            <span className="flex flex-col">
              <span className="text-base leading-5 font-bold tracking-[0.15px]">{labels.title}</span>
              <span className="text-[11px] leading-4 font-bold tracking-[0.5px] text-[#999]">{labels.max}</span>
            </span>
            <input
              ref={input}
              type="file"
              multiple
              accept={KUDO_IMAGE_TYPES.join(",")}
              aria-label={labels.add}
              className="sr-only"
              onChange={(event) => {
                add([...(event.target.files ?? [])]);
                event.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {problem ? (
        <p role="status" className="text-sm leading-5 font-bold text-danger">
          {labels[problem]}
        </p>
      ) : null}
    </div>
  );
}
