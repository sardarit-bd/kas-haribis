'use client';

import { useEffect, useState } from 'react';
import { renderPdfFirstPageFromUrl } from '../lib/pdf-cover';

export default function EducationalPdfCoverPreview({
  src,
  title,
}: {
  src: string;
  title: string;
}) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!src) return;
    let active = true;
    let objectUrl: string | null = null;

    renderPdfFirstPageFromUrl(src)
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setImageSrc(objectUrl);
      })
      .catch(() => {
        // Keep graceful fallback placeholder when PDF cannot be rendered
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (imageSrc) {
    return (
      <img
        src={imageSrc}
        alt={`${title} preview`}
        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
      />
    );
  }

  return (
    <div className="flex flex-col items-center justify-center text-center p-6 bg-[#102a43] text-white rounded-lg border border-slate-600">
      <span className="font-bold text-2xl tracking-wider text-[#c69b46]">PDF</span>
      <span className="text-xs text-slate-300 mt-1 font-medium">Classroom resource</span>
    </div>
  );
}
