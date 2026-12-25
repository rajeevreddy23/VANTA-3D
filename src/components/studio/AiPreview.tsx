"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BeforeAfter } from "../BeforeAfter";
import { Button, Notice } from "../ui";
import { download, type Photo } from "./fit";
type Look = { slug: string; beard: string; colour: string; length: number };
/** Sends the photo to the connected provider, only after consent. With no provider it says so and does nothing. */
export function AiPreview({ photo, look }: { photo: Photo; look: Look }) {
  const [info, setInfo] = useState<{ available: boolean; provider: string | null } | "error" | null>(null), [ok, setOk] = useState(false), [secs, setSecs] = useState<number | null>(null), [bad, setBad] = useState(""), [out, setOut] = useState<{ image: string; provider: string } | null>(null), stop = useRef<AbortController | null>(null);
  useEffect(() => { fetch("/api/ai-preview").then((r) => (r.ok ? r.json() : Promise.reject())).then(setInfo).catch(() => setInfo("error")); return () => stop.current?.abort(); }, []);
  useEffect(() => { setOut(null); setOk(false); stop.current?.abort(); }, [photo.url]);
  const busy = secs !== null;
  useEffect(() => { if (!busy) return; const t = setInterval(() => setSecs((n) => (n === null ? n : n + 1)), 1000); return () => clearInterval(t); }, [busy]);
  const run = async () => {
    const c = new AbortController(); stop.current = c; setBad(""); setOut(null); setSecs(0);
    try {
      const f = new FormData();
      f.set("image", await (await fetch(photo.url)).blob(), "photo.jpg"); f.set("consent", "yes");
      for (const [k, v] of Object.entries(look)) f.set(k, String(v));
      const r = await fetch("/api/ai-preview", { method: "POST", body: f, signal: c.signal }), d = await r.json().catch(() => ({}));
      if (r.ok) setOut(d); else setBad(d.error ?? "The preview did not finish. Try again.");
    } catch { if (!c.signal.aborted) setBad("The connection dropped. Try again."); }
    if (stop.current === c) setSecs(null);
  };
  return (
    <section className="mt-10 border-t border-iron pt-8" aria-label="AI photo preview">
      <h2 className="text-xl font-semibold">AI photo preview</h2>
      {info === null && <p className="mt-2 text-ash">Checking whether it is available.</p>}
      {info === "error" && <p className="mt-2 text-silver">We could not check whether this is available. Reload the page to try again.</p>}
      {info && info !== "error" && !info.available && <p className="mt-2 text-silver">No AI service is connected to this site yet, so this is switched off and your photo has not been sent anywhere. The 3D hair above works without it.</p>}
      {info && info !== "error" && info.available && <>
        <p className="mt-2 text-silver">{info.provider} redraws your photo with the look you picked. It is a computer-made guess and not a promise of the result.</p>
        <label className="mt-4 flex items-start gap-3"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-[#d3b27c]" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>This is my photo, or I have permission to use it, and I agree to send it to {info.provider} to make a preview. <Link href="/privacy" target="_blank" className="link">What happens to it</Link></span></label>
        <div className="mt-4 flex flex-wrap gap-3"><Button disabled={!ok} busy={busy} onClick={run}>{busy ? "Working" : out ? "Make another" : "Make the preview"}</Button>{busy && <Button onClick={() => { stop.current?.abort(); setSecs(null); }}>Stop</Button>}</div>
        {busy && <div role="status" className="mt-4"><div className="h-1 overflow-hidden bg-iron"><div className="pulse h-full bg-gold" /></div><p className="mt-2 text-silver">{secs! < 3 ? "Sending your photo" : `Waiting for ${info.provider}, ${secs} seconds so far`}</p></div>}
        {bad && <div className="mt-4"><Notice bad>{bad}</Notice></div>}
        {out && <div className="mt-6"><BeforeAfter className="w-full max-w-xl rounded-[4px]" labels={["Your photo", "AI preview"]}
          before={/* eslint-disable-next-line @next/next/no-img-element */ <img src={photo.url} alt="Your photo" className="size-full object-cover" />} after={/* eslint-disable-next-line @next/next/no-img-element */ <img src={out.image} alt={`AI preview made by ${out.provider}`} className="size-full object-cover" />} ratio={photo.w / photo.h} />
          <div className="mt-4 flex flex-wrap gap-3"><Button small onClick={async () => download(await (await fetch(out.image)).blob(), "vanta-ai-preview.webp")}>Download</Button><Button small onClick={() => setOut(null)}>Delete it</Button></div></div>}
      </>}
    </section>
  );
}
