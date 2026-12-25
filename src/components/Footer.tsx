import Link from "next/link";
import { STUDIO } from "@/data/studio";
import { Newsletter } from "./Newsletter";
export function Footer() {
  return (
    <footer id="visit" className="relative scroll-mt-20 overflow-clip border-t border-iron bg-coal">
      <div className="wrap grid grid-cols-1 gap-14 py-16 md:grid-cols-2 lg:grid-cols-12 lg:py-24">
        <div className="flex gap-7 lg:col-span-5">
          <div aria-hidden className="flex flex-col items-center"><span className="metal h-3 w-9 rounded-t-full" /><span className="pole h-56 w-6 rounded-[2px]" /><span className="metal h-3 w-9 rounded-b-full" /></div>
          <div>
            <h2 className="display display-md">Come and sit down.</h2>
            <address className="mt-5 not-italic text-silver">{STUDIO.street}<br />{STUDIO.city}<br /><a className="link-quiet inline-flex min-h-11 items-center" href={`tel:${STUDIO.phone.replace(/\D/g, "")}`}>{STUDIO.phone}</a><br /><a className="link-quiet inline-flex min-h-11 items-center" href={`mailto:${STUDIO.email}`}>{STUDIO.email}</a></address>
            <Link href="/book" className="btn metal btn-main mt-5">Book a chair</Link>
          </div>
        </div>
        <div className="lg:col-span-3">
          <h2 className="font-semibold">Hours</h2>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-silver">{STUDIO.hours.map((h) => <div key={h.days} className="contents"><dt>{h.days}</dt><dd>{h.time}</dd></div>)}</dl>
          <ul className="mt-7 flex flex-wrap gap-x-6">{STUDIO.social.map((s) => <li key={s.name}><a href={s.href} rel="noreferrer" target="_blank" className="link-quiet inline-flex min-h-11 items-center">{s.name}</a></li>)}</ul>
        </div>
        <div className="lg:col-span-4"><Newsletter /><MapLink /></div>
      </div>
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-iron py-6 text-[0.95rem] text-ash">
        <span className="flex items-center gap-4"><svg viewBox="0 0 64 64" className="size-9 text-silver" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden><g className="snip-a"><path d="M32 30V5M32 30l-9 19" /><circle cx="20" cy="54" r="5.6" /></g><g className="snip-b"><path d="M32 30V5M32 30l9 19" /><circle cx="44" cy="54" r="5.6" /></g></svg>{STUDIO.name}</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6"><Link className="link-quiet inline-flex min-h-11 items-center" href="/face-guide">Face shape guide</Link><Link className="link-quiet inline-flex min-h-11 items-center" href="/privacy">Privacy and photos</Link><Link className="link-quiet inline-flex min-h-11 items-center" href="/credits">Credits</Link></nav>
      </div>
    </footer>
  );
}
/** A drawn street plan that links to a real map, so no tracker loads with the page. */
function MapLink() {
  return (
    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STUDIO.mapQuery)}`} target="_blank" rel="noreferrer" className="group relative mt-8 block overflow-hidden rounded-[3px] border border-iron">
      <svg viewBox="0 0 400 150" className="block w-full transition-transform duration-700 group-hover:scale-105" aria-hidden><rect width="400" height="150" fill="#0c0c0e" /><g stroke="#2b2c31" strokeWidth="5" fill="none"><path d="M-10 32 410 8M-10 74 410 50M-10 118 410 94M-10 158 410 134M52-10 78 160M122-10 148 160M192-10 218 160M330-10 356 160" /><path d="M262-10 288 160" stroke="#4a4438" strokeWidth="10" /></g><circle cx="276" cy="58" r="17" fill="#d3b27c33" /><circle cx="276" cy="58" r="6" fill="#d3b27c" /></svg>
      <span className="absolute bottom-3 left-4 bg-ink/80 px-2 py-1 text-[0.95rem]">Open in Maps</span>
    </a>
  );
}
