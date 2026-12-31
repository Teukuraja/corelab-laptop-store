"use client";

import Image from "next/image";
import { useState } from "react";
import { Laptop } from "lucide-react";

import { cn } from "@/lib/utils";

interface ProductImageProps {
  src?: string | undefined;
  alt: string;
  className?: string;
  /** Gambar pertama yang terlihat: muat dengan prioritas tinggi. */
  priority?: boolean;
  sizes?: string;
}

function isNextOptimizableUrl(url: string): boolean {
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".public.blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

/** Bingkai 4:3 konsisten dengan placeholder gelap bila gambar gagal dimuat. */
export function ProductImage({
  src,
  alt,
  className,
  priority = false,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === src;

  return (
    <div className={cn("relative aspect-[4/3] w-full overflow-hidden bg-media", className)}>
      {src && !failed ? (
        isNextOptimizableUrl(src) ? (
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            onError={() => setFailedSrc(src)}
            className="object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            onError={() => setFailedSrc(src)}
            className="h-full w-full object-cover"
          />
        )
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/40"
        >
          <Laptop className="size-8" strokeWidth={1.25} />
          <span className="text-[11px] tracking-wide">Gambar belum tersedia</span>
        </div>
      )}
    </div>
  );
}
