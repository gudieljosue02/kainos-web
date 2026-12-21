"use client";

import Image from "next/image";
import { useLocale } from "@/lib/i18n/LocaleProvider";

const SIZE = { width: 972, height: 728, unoptimized: true } as const;

/* The tablet screen, with the annotations on a layer of their own so they can float over it. */
export function Tablet({ alt, id, layer, eager, children }: { alt: string; id?: string; layer: string; eager?: boolean; children?: React.ReactNode }) {
  const { locale } = useLocale();
  const loading = eager ? "eager" : "lazy";
  return (
    <div className={id ? "tab card" : "tab"} id={id}>
      <div className="face">
        <Image {...SIZE} src={`/onda/tab-${locale}.webp`} alt={alt} loading={loading} />
      </div>
      {children}
      <Image {...SIZE} className="ann" id={layer} src={`/onda/tab-ann-${locale}.webp`} alt="" loading={loading} />
    </div>
  );
}
