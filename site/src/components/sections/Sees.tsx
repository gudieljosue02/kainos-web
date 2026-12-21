"use client";

import Image from "next/image";
import { useLocale } from "@/lib/i18n/LocaleProvider";

/* An illustrative outline, drawn over the scan in its own 800 by 600 space. */
const SCANS = [
  { src: "/onda/abd.webp", ring: { cx: 485, cy: 331, rx: 232, ry: 150, turn: -20 } },
  { src: "/onda/feto.webp", ring: null },
  { src: "/onda/fast.webp", ring: { cx: 545, cy: 318, rx: 190, ry: 86, turn: -27 } },
];

export function Sees() {
  const s = useLocale().t.sees;
  return (
    <section className="sec sees">
      <div className="in">
        <div className="head">
          <h2>{s.title}</h2>
          <p className="lede">{s.lede}</p>
        </div>
        <div className="g g3" data-w="">
          {SCANS.map(({ src, ring }, i) => (
            <article key={src} className="card">
              <div className="face">
                <div className="pic">
                  <Image src={src} width={800} height={600} alt="" unoptimized />
                  {ring ? (
                    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                      <ellipse pathLength={1} cx={ring.cx} cy={ring.cy} rx={ring.rx} ry={ring.ry} transform={`rotate(${ring.turn} ${ring.cx} ${ring.cy})`} />
                    </svg>
                  ) : null}
                </div>
                <h3>{s.cards[i].title}</h3>
                <p>{s.cards[i].body}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="note">{s.note}</p>
      </div>
    </section>
  );
}
