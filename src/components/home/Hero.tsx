"use client";
import { useState } from "react";
import { STYLES, styleBySlug } from "@/data/styles";
import { useWebGL } from "@/lib/hooks";
import { Intro } from "../Intro";
import { LookView } from "../LookView";
import { ButtonLink, Lines } from "../ui";

const PICKS = ["quiff", "burst-fade", "slick-back", "curly-fringe", "curtains", "afro"];
export function Hero() {
  const [slug, setSlug] = useState("quiff"), [light, setLight] = useState(48), [go, setGo] = useState(false), gl = useWebGL();
  const s = styleBySlug(slug) ?? STYLES[0];
  return (
    <section className={`relative isolate min-h-[100svh] overflow-clip bg-ink ${go ? "" : "z-[70]"}`}>
      <Intro onDone={() => setGo(true)} />
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: `radial-gradient(48% 60% at ${70 + Math.sin((light * Math.PI) / 180) * 14}% 38%, #37322b 0%, #17171a 52%, #070708 100%)` }} />
      <LookView slug={slug} beard={slug === "slick-back" ? "short" : "stubble"} colour="espresso" light={light} dist={5.7} y={0.46} parallax paused={!go} alt={`3D head wearing the ${s.name.toLowerCase()} cut. Drag to turn it.`}
        className="h-[58svh] w-full lg:!absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[57%]" />
      <div className="wrap pointer-events-none relative z-10 flex flex-col justify-end pb-8 lg:min-h-[100svh] lg:pb-12">
        <Lines as="h1" start={go} lines={["YOUR HAIR.", "YOUR IDENTITY."]} className="display display-hero max-lg:-mt-6" />
        <p className="mt-5 max-w-[30rem] text-lg text-silver">Precision grooming. Individual expression. Unmatched style.</p>
        <div className="pointer-events-auto mt-7 flex w-fit flex-wrap gap-3 max-sm:w-full">
          <ButtonLink href="/hairstyles" main>EXPLORE HAIRSTYLES</ButtonLink>
          <ButtonLink href="/book" className="max-sm:w-full">BOOK YOUR EXPERIENCE</ButtonLink>
        </div>
        <div className="mt-9 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="rail pointer-events-auto -mx-5 gap-2 px-5 md:mx-0 md:px-0" role="group" aria-label="Change the hairstyle">
            {PICKS.map((p) => <button key={p} type="button" aria-pressed={p === slug} onClick={() => setSlug(p)} className="chip bg-ink/50">{styleBySlug(p)!.name}</button>)}
          </div>
          {gl !== false && <label className="pointer-events-auto flex min-w-72 items-center gap-4 rounded-[3px] bg-ink/70 px-4 text-silver"><span className="whitespace-nowrap">Move the light</span><input type="range" min={-120} max={120} value={light} onChange={(e) => setLight(+e.target.value)} /></label>}
        </div>
      </div>
    </section>
  );
}
