import { useState } from 'react';

interface ProductImageProps {
  src: string;
  /** Leave empty when the product's name is already beside the image. */
  alt: string;
}

export function ProductImage({ src, alt }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string>();

  return (
    <div className="relative flex aspect-square shrink-0 items-center justify-center bg-surface">
      {failedSrc === src ? (
        <span className="text-sm text-muted">No image</span>
      ) : (
        <img
          src={src}
          alt={alt}
          // Out of the normal flow, so a tall picture cannot stretch the square.
          className="absolute inset-0 size-full object-contain p-5"
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
