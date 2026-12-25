"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { MODELS } from "@/data/models";
import { BEARDS, COLLECTIONS, COLOURS, STYLES, styleBySlug, styleImage, type BeardId } from "@/data/styles";
import { send } from "@/lib/api";
import { usePhone, useWebGL } from "@/lib/hooks";
import { useAccount, useToast } from "@/lib/store";
import type { Pose } from "@/three/Viewer";
import { BeforeAfter } from "../BeforeAfter";
import { Swatches } from "../StyleBits";
import { Button, ButtonLink, Heart, Notice } from "../ui";
import { AiPreview } from "./AiPreview";
import { START, download, loadImage, openPhoto, toBlob, type Marks, type Nudge, type Photo } from "./fit";
import { PhotoStage } from "./PhotoStage";

const Viewer = dynamic(() => import("@/three/Viewer"), { ssr: false });
type Kept = { id: number; name: string; url: string; pose: Pose; photo: boolean };
const LEVEL: Nudge = { turn: 0, nod: 0, size: 1 };
const VIEWS: [string, number, "front" | "side" | "back"][] = [["Front", 0, "front"], ["Side", 90, "side"], ["Back", 180, "back"]];
export function Studio() {
  const q = useSearchParams(), gl = useWebGL(), phone = usePhone(), user = useAccount((s) => s.user), say = useToast((s) => s.say);
  const [slug, setSlug] = useState(() => styleBySlug(q.get("style") ?? "")?.slug ?? "textured-crop"), s = styleBySlug(slug)!;
  const [colour, setColour] = useState<string>(() => COLOURS.find((c) => c.id === q.get("colour"))?.id ?? "espresso"), [beard, setBeard] = useState<BeardId>(s.beards[0]), [group, setGroup] = useState<string>(s.collection);
  const [length, setLength] = useState(1), [drag, setDrag] = useState(1), [light, setLight] = useState(42), [model, setModel] = useState("one"), [view, setView] = useState<"front" | "side" | "back">("front");
  const [mode, setMode] = useState<"model" | "photo">("model"), [photo, setPhoto] = useState<Photo | null>(null), [marks, setMarks] = useState<Marks>(START), [nudge, setNudge] = useState<Nudge>(LEVEL), [placing, setPlacing] = useState(true);
  const [ready, setReady] = useState(false), [bad, setBad] = useState(""), [opening, setOpening] = useState(false), [saving, setSaving] = useState(false), [askSave, setAskSave] = useState(false);
  const [kept, setKept] = useState<Kept[]>([]), [before, setBefore] = useState<number | "photo" | null>(null), pose = useRef<Pose>({ yaw: 26, pitch: 2, zoom: 1 }), canvas = useRef<HTMLCanvasElement | null>(null), file = useRef<HTMLInputElement>(null), n = useRef(0), blob = useRef<string | null>(null);
  const onReady = useCallback(() => { setTimeout(() => setReady(true), 150); }, []), onPhoto = mode === "photo" && !!photo, flat = gl === false;
  // Growing hair is real work, so the length only applies once the slider rests.
  useEffect(() => { const t = setTimeout(() => setLength(drag), 160); return () => clearTimeout(t); }, [drag]);
  useEffect(() => () => { if (blob.current) URL.revokeObjectURL(blob.current); }, []);
  const pick = (id: string) => { const next = styleBySlug(id)!; setSlug(id); if (!next.adjustable) setDrag(1); };
  const swap = (m: "model" | "photo") => { setMode(m); setBefore(null); setReady(false); setBad(""); setAskSave(false); };
  const forget = () => { if (blob.current) URL.revokeObjectURL(blob.current); blob.current = null; setPhoto(null); setKept((k) => k.filter((x) => !x.photo)); setBefore(null); setAskSave(false); setMarks(START); setNudge(LEVEL); };
  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    setBad(""); setOpening(true);
    try { const p = await openPhoto(f); forget(); blob.current = p.url; setPhoto(p); setPlacing(true); setReady(false); } catch (x) { setBad((x as Error).message); }
    setOpening(false);
  };
  /** Exactly what is on the stage, as one picture. */
  const shoot = async () => {
    const c = document.createElement("canvas"), g = c.getContext("2d")!, live = canvas.current;
    if (onPhoto && photo) {
      c.width = photo.w; c.height = photo.h; g.drawImage(await loadImage(photo.url), 0, 0);
      if (live) g.drawImage(live, 0, 0, c.width, c.height);
      return c;
    }
    const still = flat ? await loadImage(styleImage(slug, view)) : null, src = still ?? live;
    if (!src) throw new Error("The picture is still loading. Try again in a moment.");
    c.width = still ? still.naturalWidth : live!.width; c.height = still ? still.naturalHeight : live!.height;
    const b = g.createRadialGradient(c.width * 0.6, c.height * 0.34, 0, c.width * 0.6, c.height * 0.34, Math.max(c.width, c.height) * 0.7);
    b.addColorStop(0, "#34322f"); b.addColorStop(0.5, "#1b1b1d"); b.addColorStop(1, "#0e0e10"); g.fillStyle = b; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0);
    return c;
  };
  const guard = async (fn: () => Promise<void>) => { try { await fn(); } catch (x) { say({ text: (x as Error).message }); } };
  const keep = () => guard(async () => {
    const url = (await shoot()).toDataURL("image/webp", 0.9), id = ++n.current;
    setKept((k) => [...k.slice(-3), { id, name: s.name, url, pose: { ...pose.current }, photo: onPhoto }]);
    say({ text: `${s.name} is kept. Pick another cut, then compare.` });
  });
  const compare = (id: number | "photo") => { const k = kept.find((x) => x.id === id); if (k && !k.photo) pose.current = { ...k.pose }; setPlacing(false); setBefore(id); };
  const save = () => guard(async () => {
    setSaving(true);
    try {
      const f = new FormData(); f.set("image", await toBlob(await shoot()), "look.webp"); f.set("slug", slug); f.set("colour", colour); f.set("beard", beard); f.set("length", String(length));
      const r = await send("/api/previews", f);
      if (!r.ok) throw new Error(r.error);
      setAskSave(false); say({ text: "Saved to your account.", href: "/account", action: "View" });
    } finally { setSaving(false); }
  });
  const mine = kept.filter((k) => k.photo === onPhoto), old = before === "photo" ? photo && { url: photo.url, name: "Your photo" } : mine.find((k) => k.id === before) ?? null, usable = onPhoto || mode === "model";
  const look = { slug, beard, colour, length, light };
  const range = (label: string, k: keyof Nudge, min: number, max: number, step = 1) => <label className="block text-ash">{label}<input type="range" min={min} max={max} step={step} value={nudge[k]} onChange={(e) => setNudge((o) => ({ ...o, [k]: +e.target.value }))} /></label>;
  return (
    <div className="wrap pb-24 pt-24 md:pt-28">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h1 className="display display-lg">Try a look</h1>
        <div className="flex gap-2" role="group" aria-label="Who wears it"><button type="button" className="chip" aria-pressed={mode === "model"} onClick={() => swap("model")}>Sample model</button><button type="button" className="chip" aria-pressed={mode === "photo"} onClick={() => swap("photo")}>My photo</button></div>
      </div>
      <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/*" className="sr-only" tabIndex={-1} aria-label="Choose a photo" onChange={choose} />
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="z-20 max-lg:sticky max-lg:top-[4.5rem] max-lg:-mx-5 max-lg:bg-ink lg:col-span-7">
          <div className="lg:sticky lg:top-24">
            <div className="plinth relative grid h-[46svh] place-items-center overflow-hidden rounded-[4px] lg:h-[calc(100svh-14rem)] lg:min-h-[26rem]" style={{ containerType: "size" }}>
              {mode === "model" && (flat ? <Image src={styleImage(slug, view)} alt={`${s.name}, ${view} view`} fill sizes="(max-width: 1024px) 100vw, 58vw" className="object-contain object-bottom" />
                : <div role="img" aria-label={`3D model with the ${s.name.toLowerCase()}, ${COLOURS.find((c) => c.id === colour)?.name.toLowerCase()} hair. Drag to turn.`} className="absolute inset-0">
                  {!ready && <Image src={styleImage(slug)} alt="" fill priority sizes="(max-width: 1024px) 100vw, 58vw" className="pulse object-contain object-bottom" />}
                  {gl && <div className={`absolute inset-0 transition-opacity duration-500 ${ready ? "" : "opacity-0"}`}><Viewer {...look} model={model} pose={pose} canvasRef={canvas} onReady={onReady} dist={slug === "afro" ? 5.7 : 5} quality={phone ? "low" : "high"} /></div>}
                </div>)}
              {mode === "photo" && !photo && <div className="max-w-md px-6 text-center"><p className="text-xl font-semibold">Use a clear photo, facing the camera</p><p className="mt-2 text-silver">Hair pulled back or cut short works best. The photo stays on this device unless you choose to save it.</p><Button main busy={opening} className="mt-6" onClick={() => file.current?.click()}>Choose a photo</Button></div>}
              {onPhoto && photo && (flat ? <Notice bad>Your browser has 3D turned off, so hair cannot be placed on a photo. The sample model still works.</Notice>
                : <div className="relative" style={{ aspectRatio: photo.w / photo.h, width: `min(100cqw, calc(100cqh * ${photo.w / photo.h}))` }}><PhotoStage photo={photo} marks={marks} setMarks={setMarks} nudge={nudge} editing={placing && !old} canvasRef={canvas} onReady={onReady} quality={phone ? "low" : "high"} {...look} />
                  {old && <BeforeAfter key={String(before)} className="absolute inset-0" labels={[old.name, s.name]} after={null} before={/* eslint-disable-next-line @next/next/no-img-element */ <img src={old.url} alt={`Before: ${old.name}`} className="size-full" />} />}</div>)}
              {mode === "model" && old && <BeforeAfter key={String(before)} className="absolute inset-0" labels={[old.name, s.name]} after={null} before={/* eslint-disable-next-line @next/next/no-img-element */ <img src={old.url} alt={`Before: ${old.name}`} className="size-full object-cover" />} />}
              {mode === "model" && !old && <div className="absolute bottom-3 left-3 flex gap-2">{VIEWS.map(([t, yaw, v]) => <button key={t} type="button" className="chip bg-ink/70" onClick={() => { pose.current = { yaw, pitch: 2, zoom: 1 }; setView(v); }}>{t}</button>)}</div>}
              {mode === "model" && !old && !flat && <div className="absolute bottom-3 right-3 flex gap-2"><button type="button" className="chip bg-ink/70" aria-label="Zoom out" onClick={() => { pose.current.zoom = Math.min(1.25, pose.current.zoom + 0.15); }}>−</button><button type="button" className="chip bg-ink/70" aria-label="Zoom in" onClick={() => { pose.current.zoom = Math.max(0.62, pose.current.zoom - 0.15); }}>+</button></div>}
            </div>
            <div className="rail items-center gap-2 px-5 py-3 lg:flex-wrap lg:px-0">
              <button type="button" className="chip" disabled={!usable} style={{ opacity: usable ? 1 : 0.45 }} onClick={keep}>Keep to compare</button>
              {onPhoto && <button type="button" className="chip" aria-pressed={before === "photo"} onClick={() => (before === "photo" ? setBefore(null) : compare("photo"))}>Compare with my photo</button>}
              {mine.map((k) => <button key={k.id} type="button" className="chip flex items-center gap-2 !py-1 !pl-1" aria-pressed={before === k.id} aria-label={`Compare with ${k.name}`} onClick={() => (before === k.id ? setBefore(null) : compare(k.id))}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={k.url} alt="" className="size-9 rounded-[2px] object-cover" />{k.name}</button>)}
              {old && <button type="button" className="chip" onClick={() => setBefore(null)}>Stop comparing</button>}
            </div>
          </div>
        </div>
        <div className="lg:col-span-5">
          {bad && <div className="mb-6"><Notice bad>{bad}</Notice></div>}
          {onPhoto && <section className="mb-8 rounded-[4px] bg-coal p-5" aria-label="Fit the hair to your photo">
            <div className="flex items-center justify-between gap-4"><h2 className="text-xl font-semibold">Fit it to your face</h2><button type="button" className="chip" aria-pressed={placing} onClick={() => { setBefore(null); setPlacing(!placing); }}>{placing ? "Hide markers" : "Show markers"}</button></div>
            <p className="mt-2 text-silver">Drag the three markers onto your eyes and chin. Then fine-tune.</p>
            <div className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-3">{range("Turn", "turn", -50, 50)}{range("Nod", "nod", -25, 25)}{range("Size", "size", 0.8, 1.25, 0.01)}</div>
            <div className="mt-3 flex flex-wrap gap-5"><button type="button" className="link min-h-11" onClick={() => file.current?.click()}>Use another photo</button><button type="button" className="link min-h-11" onClick={() => { forget(); say({ text: "Your photo is gone from this page. It was never uploaded by the 3D tool." }); }}>Delete my photo</button></div>
          </section>}
          <div className="flex items-start justify-between gap-3"><div aria-live="polite"><h2 className="display display-md">{s.name}</h2><p className="mt-1 text-silver">{s.line}</p></div><Heart kind="style" id={slug} name={s.name} /></div>
          <div className="rail mt-5 gap-2" role="group" aria-label="Collection">{COLLECTIONS.map((c) => <button key={c} type="button" className="chip" aria-pressed={c === group} onClick={() => setGroup(c)}>{c}</button>)}</div>
          <div className="mt-3 grid grid-cols-4 gap-2" role="group" aria-label="Haircut">{STYLES.filter((x) => x.collection === group).map((x) => <button key={x.slug} type="button" aria-pressed={x.slug === slug} onClick={() => pick(x.slug)} className="text-left"><span className={`plinth relative block aspect-square overflow-hidden rounded-[3px] border ${x.slug === slug ? "border-gold" : "border-transparent hover:border-silver"}`}><Image src={styleImage(x.slug)} alt="" fill sizes="8rem" className="object-contain object-bottom" /></span><span className={`mt-1 block text-[0.95rem] leading-tight ${x.slug === slug ? "text-gold" : "text-silver"}`}>{x.name}</span></button>)}</div>
          {flat ? <div className="mt-6"><Notice>Your browser has 3D turned off, so these are still pictures. Colour, length and beard need 3D.</Notice></div> : <>
            <Swatches value={colour} set={setColour} />
            <div className="mt-4 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
              <label className="block text-ash">Length: <span className="text-paper">{!s.adjustable ? "fixed for this cut" : drag < 0.95 ? "shorter" : drag > 1.05 ? "longer" : "as designed"}</span><input type="range" min={0.6} max={1.5} step={0.05} disabled={!s.adjustable} value={drag} onChange={(e) => setDrag(+e.target.value)} /></label>
              <label className="block text-ash">Light direction<input type="range" min={-120} max={120} value={light} onChange={(e) => setLight(+e.target.value)} /></label>
            </div>
            <fieldset className="mt-4"><legend className="mb-2 text-ash">Beard</legend><div className="flex flex-wrap gap-2">{(Object.keys(BEARDS) as BeardId[]).map((b) => <button key={b} type="button" className="chip" aria-pressed={b === beard} onClick={() => setBeard(b)}>{BEARDS[b].name}</button>)}</div></fieldset>
            {mode === "model" && <fieldset className="mt-6"><legend className="mb-2 text-ash">Model</legend><div className="flex flex-wrap gap-2">{MODELS.map((m) => <button key={m.id} type="button" className="chip" aria-pressed={m.id === model} onClick={() => { setModel(m.id); setColour(m.hair); }}>{m.name}</button>)}</div></fieldset>}
          </>}
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink main href={`/book?service=${s.service}&style=${slug}`}>Book this cut</ButtonLink>
            <Button disabled={!usable} onClick={() => guard(async () => download(await toBlob(await shoot(), "image/png"), `vanta-${slug}.png`))}>Download</Button>
            <Button disabled={!usable} busy={saving} onClick={() => (user && !onPhoto ? save() : setAskSave(true))}>Save</Button>
          </div>
          {askSave && <div role="status" className="mt-4 rounded-[4px] bg-coal p-5">{!user ? <><p>Saving needs an account. Download works without one.</p><Link className="link mt-3 inline-block text-gold" href={`/login?new=1&next=${encodeURIComponent(`/studio?style=${slug}&colour=${colour}`)}`}>Log in or sign up</Link>{onPhoto && <p className="mt-2 text-ash">You will need to choose your photo again afterwards.</p>}</>
            : <><p>This uploads the finished picture, with your face in it, to your account. Only you can see it, and you can delete it there at any time.</p><div className="mt-4 flex flex-wrap gap-3"><Button small busy={saving} onClick={save}>Upload and save</Button><Button small onClick={() => setAskSave(false)}>Not now</Button></div></>}</div>}
          {onPhoto && photo && <><p className="mt-6 text-ash">This is 3D hair laid over your photo on your own device. It is not an AI image.</p><AiPreview photo={photo} look={{ slug, beard, colour, length }} /></>}
        </div>
      </div>
    </div>
  );
}
