"use client";

/* eslint-disable @next/next/no-img-element -- the photos are positioned by the engine's camera; next/image would fight its transforms */
import { useEffect, useRef } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useLab } from "@/lib/lab";
import { mountHero } from "./engine";
import { HERO_IMAGES, SCENE } from "./scene";

const [IW, IH] = SCENE.size;

export function HeroCine() {
  const { t, locale } = useLocale();
  const { p: style } = useLab();
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgARef = useRef<HTMLImageElement>(null);
  const imgSRef = useRef<HTMLImageElement>(null);
  const imgBRef = useRef<HTMLImageElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const copyARef = useRef<HTMLDivElement>(null);
  const copyBRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = {
      hero: heroRef.current,
      stage: stageRef.current,
      imgA: imgARef.current,
      imgS: imgSRef.current,
      imgB: imgBRef.current,
      fx: fxRef.current,
      copyA: copyARef.current,
      copyB: copyBRef.current,
    };
    if (Object.values(el).some((n) => !n)) return;
    return mountHero(el as Parameters<typeof mountHero>[0], SCENE, style);
  }, [style]);

  const a = t.hero.ayer;
  const b = t.hero.hoy;

  return (
    <section className="hero" id="inicio" aria-label={t.hero.label} ref={heroRef}>
      <div className="stage" ref={stageRef}>
        <img ref={imgARef} id="ayer" className="layer" src={HERO_IMAGES.ayer} alt="" width={IW} height={IH} fetchPriority="high" />
        <img ref={imgSRef} id="ayer-soft" className="layer" src={HERO_IMAGES.ayerSoft} alt="" width={IW} height={IH} decoding="async" />
        <img ref={imgBRef} id="hoy" className="layer" src={HERO_IMAGES.hoy[locale]} alt="" width={IW} height={IH} decoding="async" />
        <canvas id="fx" ref={fxRef} aria-hidden="true" />

        <div className="copy copy-a">
          <div ref={copyARef}>
            <span className="eyebrow">{a.eyebrow}</span>
            <p className="display">{a.statement}</p>
            <p className="lede">{a.lede}</p>
            <span className="src">{a.source}</span>
            <span className="cue">
              {a.cue}{" "}
              <span className="arr" aria-hidden="true">
                &#8595;
              </span>
            </span>
          </div>
        </div>

        <div className="copy copy-b" ref={copyBRef}>
          <span className="eyebrow">{b.eyebrow}</span>
          <h1 className="display">{b.title}</h1>
          <p className="lede">{b.lede}</p>
          <div className="cta-row">
            <a className="btn btn-solid" href="#contacto">
              {b.primary}
            </a>
            <a className="btn btn-line" href="#alethia">
              {b.secondary}{" "}
              <span className="arr" aria-hidden="true">
                &#8594;
              </span>
            </a>
          </div>
        </div>

        <p className="visually-hidden">{t.hero.description}</p>
      </div>
    </section>
  );
}
