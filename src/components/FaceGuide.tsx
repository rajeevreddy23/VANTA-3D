"use client";
import { useState } from "react";
import { BEARDS, FACE_SHAPES, STYLES, TEXTURES, type BeardId, type FaceShape, type Texture } from "@/data/styles";
import { StyleCard } from "./StyleBits";
import { ButtonLink, Lines } from "./ui";

const SHAPE: Record<FaceShape, { d: string; how: string; aim: string; avoid: string; beard: BeardId; why: string }> = {
  Oval: { d: "M50 8C74 8 84 30 83 56 82 88 66 116 50 116S18 88 17 56C16 30 26 8 50 8Z", how: "Longer than it is wide, with a jaw softer than the forehead.", aim: "Nearly everything works. Choose by hair type and how much time you have.", avoid: "Heavy fringes that hide the forehead completely.", beard: "stubble", why: "Your balance is already there, so keep it light." },
  Round: { d: "M50 14C80 14 90 38 90 62S76 110 50 110 10 88 10 62 20 14 50 14Z", how: "About as wide as it is long, full at the cheeks.", aim: "Height on top and tight sides, which make the face look longer.", avoid: "Round, even shapes with bulk at the ears.", beard: "full", why: "Length at the chin adds the line that the jaw does not." },
  Square: { d: "M20 12H80C87 26 88 60 86 86L72 112H28L14 86C12 60 13 26 20 12Z", how: "Forehead, cheeks and jaw are about the same width, with a hard corner at the jaw.", aim: "Texture and softness on top, or go short and let the jaw do the talking.", avoid: "A flat, boxy top that repeats the jaw.", beard: "stubble", why: "Stubble softens the corner without hiding it." },
  Diamond: { d: "M50 6C64 10 74 30 88 58 78 88 64 114 50 118 36 114 22 88 12 58 26 30 36 10 50 6Z", how: "Widest at the cheekbones, narrow at the forehead and chin.", aim: "Width at the forehead: fringes, side parts and curtains.", avoid: "Very high, tight sides that make the cheekbones look wider.", beard: "short", why: "A squared beard gives the chin some width." },
  Heart: { d: "M50 14C66 4 88 14 88 42 86 76 66 108 50 118 34 108 14 76 12 42 12 14 34 4 50 14Z", how: "A wide forehead that narrows to a small chin.", aim: "Medium length and movement around the temples.", avoid: "A lot of height, which makes the forehead look taller.", beard: "full", why: "Weight at the jaw evens out the forehead." },
  Oblong: { d: "M50 4C74 4 80 24 80 60S74 120 50 120 20 96 20 60 26 4 50 4Z", how: "Clearly longer than it is wide, with straight sides.", aim: "Fringes and some width at the sides, to shorten the face.", avoid: "Tall quiffs with skin-tight sides.", beard: "moustache", why: "It breaks up the length, where a long chin beard adds to it." },
};
const ADVICE: Record<Texture, string> = {
  Straight: "Straight hair shows every line, so the blend matters. Clay or salt spray gives it grip.",
  Wavy: "Work with the bend. Air-dry with salt spray and keep your hands out of it.",
  Curly: "Have it cut dry, condition often, and do not brush it once it is dry.",
  Coily: "Moisture first, then shape. A line-up every two weeks keeps the edges sharp.",
};
export function FaceGuide() {
  const [face, setFace] = useState<FaceShape>("Oval"), [hair, setHair] = useState<Texture>("Wavy"), f = SHAPE[face];
  const list = STYLES.filter((s) => s.faces.includes(face) && s.hair.includes(hair)).sort((a, b) => a.hair.length - b.hair.length || a.faces.indexOf(face) - b.faces.indexOf(face)).slice(0, 8);
  const beards = [...new Set<BeardId>([f.beard, ...list.flatMap((s) => s.beards)])].slice(0, 3);
  return (
    <div className="wrap pb-24 pt-32">
      <Lines as="h1" lines={["What suits", "your face"]} className="display display-xl" />
      <p className="mt-6 max-w-xl text-lg text-silver">Pull your hair back, look straight into a mirror and pick the outline closest to yours. Then choose your hair type.</p>
      <div className="mt-12 grid grid-cols-3 gap-2 md:grid-cols-6" role="group" aria-label="Face shape">
        {FACE_SHAPES.map((s) => (
          <button key={s} type="button" aria-pressed={s === face} onClick={() => setFace(s)} className={`flex flex-col items-center gap-3 rounded-[4px] border py-6 transition-colors ${s === face ? "border-gold bg-coal text-gold" : "border-iron text-silver hover:border-ash"}`}>
            <svg viewBox="0 0 100 124" className="h-24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d={SHAPE[s].d} /><path d="M32 54h10M58 54h10M50 58v16M41 88q9 5 18 0" strokeWidth="1.6" opacity=".6" /></svg>{s}
          </button>
        ))}
      </div>
      <div className="rail mt-5 gap-2" role="group" aria-label="Hair type">{TEXTURES.map((t) => <button key={t} type="button" className="chip" aria-pressed={t === hair} onClick={() => setHair(t)}>{t}</button>)}</div>
      <section aria-live="polite" className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="display display-md">{face} face, {hair.toLowerCase()} hair</h2>
          <p className="mt-4 text-silver">{f.how}</p>
          <dl className="mt-6 space-y-5">
            <div><dt className="text-gold">Aim for</dt><dd>{f.aim}</dd></div>
            <div><dt className="text-gold">Go easy on</dt><dd>{f.avoid}</dd></div>
            <div><dt className="text-gold">Beard</dt><dd>{f.why} Try {beards.map((b) => BEARDS[b].name.toLowerCase()).join(", ")}.</dd></div>
            <div><dt className="text-gold">Looking after it</dt><dd>{ADVICE[hair]}</dd></div>
          </dl>
          <div className="mt-8"><ButtonLink href="/book">Ask a barber in person</ButtonLink></div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:col-span-8 lg:grid-cols-4">
          {list.map((s) => <StyleCard key={s.slug} s={s} />)}
          {!list.length && <p className="col-span-full text-silver">Nothing in the collection is a natural match. Book a consultation and we will work something out.</p>}
        </div>
      </section>
    </div>
  );
}
