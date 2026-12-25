"use client";
import { useState } from "react";
import { BEARDS, STYLES, styleBySlug, type BeardId } from "@/data/styles";
import { LookView } from "./LookView";
import { Facts, StyleCard, Swatches } from "./StyleBits";
import { ButtonLink, Heart, Lines, Notice } from "./ui";
import { useWebGL } from "@/lib/hooks";
export function StyleDetail({ slug }: { slug: string }) {
  const s = styleBySlug(slug)!, [beard, setBeard] = useState<BeardId>(s.beards[0]), [colour, setColour] = useState("espresso"), [light, setLight] = useState(48), flat = useWebGL() === false;
  const more = STYLES.filter((x) => x.slug !== slug && (x.collection === s.collection || x.faces.filter((f) => s.faces.includes(f)).length > 3)).slice(0, 4);
  return (
    <>
      <section className="relative overflow-clip pt-[4.5rem]" style={{ background: "radial-gradient(50% 60% at 34% 40%, #37322b, #17171a 55%, #070708)" }}>
        <div className="grid lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-12">
          <LookView slug={slug} beard={beard} colour={colour} light={light} dist={slug === "afro" ? 5.9 : 5.2} parallax alt={`3D model of the ${s.name.toLowerCase()}. Drag to turn, pinch to zoom.`} className="h-[62svh] lg:col-span-7 lg:h-auto" />
          <div className="wrap flex flex-col justify-center py-10 lg:col-span-5 lg:pl-0">
            <div className="flex items-start justify-between gap-4"><Lines as="h1" lines={[s.name]} className="display display-lg" /><Heart kind="style" id={slug} name={s.name} /></div>
            <p className="mt-4 text-lg text-silver">{s.description}</p>
            {flat ? <div className="mt-7"><Notice>Your browser has 3D turned off, so these are still pictures. Colour, light and beard need 3D.</Notice></div> : <>
            <fieldset className="mt-7"><legend className="mb-2 text-ash">Beard</legend><div className="flex flex-wrap gap-2">{s.beards.map((b) => <button key={b} type="button" className="chip" aria-pressed={b === beard} onClick={() => setBeard(b)}>{BEARDS[b].name}</button>)}</div></fieldset>
            <Swatches value={colour} set={setColour} />
            <label className="mt-4 block text-ash">Light direction<input type="range" min={-120} max={120} value={light} onChange={(e) => setLight(+e.target.value)} /></label></>}
            <div className="mt-6 flex flex-wrap gap-3"><ButtonLink href={`/book?service=${s.service}&style=${slug}`} main>Book this cut</ButtonLink><ButtonLink href={`/studio?style=${slug}&colour=${colour}`}>Try it on</ButtonLink></div>
          </div>
        </div>
      </section>
      <section className="wrap section grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6"><h2 className="display display-md">Is it right for you?</h2><Facts s={s} /></div>
        <div className="lg:col-span-5 lg:col-start-8"><h2 className="display display-md">Tell your barber</h2><p className="mt-6 border-l border-gold pl-6 text-2xl leading-snug">{s.ask}</p><p className="mt-6 text-silver">{BEARDS[beard].name}: {BEARDS[beard].note}</p></div>
      </section>
      <section className="wrap pb-24"><h2 className="display display-md mb-8">Close to this</h2><div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{more.map((x) => <StyleCard key={x.slug} s={x} />)}</div></section>
    </>
  );
}
