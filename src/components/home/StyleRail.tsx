"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { COLLECTIONS, STYLES, styleImage } from "@/data/styles";
import { ButtonLink, Lines } from "../ui";

const SHOW = ["skin-fade", "side-part", "textured-crop", "layered", "curly-taper", "pompadour", "modern-mullet", "short-curls"];
/** Scrolls sideways while the page scrolls down. On touch it is an ordinary swipe rail. */
export function StyleRail() {
  const root = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const t = track.current!, run = () => Math.max(0, t.scrollWidth - document.documentElement.clientWidth);
      t.style.overflow = "visible";
      const when = { trigger: root.current, start: "top top", end: () => `+=${run()}`, invalidateOnRefresh: true };
      gsap.to(t, { x: () => -run(), ease: "none", scrollTrigger: { ...when, pin: pin.current, scrub: 0.6 } });
      gsap.utils.toArray<HTMLElement>("[data-drift]", t).forEach((el) => gsap.fromTo(el, { xPercent: 5 }, { xPercent: -5, ease: "none", scrollTrigger: { ...when, scrub: 0.9 } }));
      return () => { t.style.overflow = ""; };
    });
    return () => mm.revert();
  }, []);
  return (
    <section ref={root} className="overflow-clip">
      <div ref={pin} className="py-20 lg:flex lg:h-screen lg:flex-col lg:justify-center lg:py-0">
        <div className="wrap mb-8 flex flex-wrap items-end justify-between gap-6">
          <Lines lines={[`${STYLES.length} cuts to try on`]} className="display display-lg" />
          <nav aria-label="Collections" className="flex flex-wrap gap-x-6">{COLLECTIONS.map((c) => <Link key={c} href={`/hairstyles?collection=${encodeURIComponent(c)}`} className="link-quiet inline-flex min-h-11 items-center">{c}</Link>)}</nav>
        </div>
        <div ref={track} className="rail gap-4 px-5 lg:w-max lg:gap-6 lg:px-16">
          {SHOW.map((slug) => {
            const s = STYLES.find((x) => x.slug === slug)!;
            return (
              <Link key={slug} href={`/hairstyles/${slug}`} className="group relative w-[76vw] max-w-[24rem] shrink-0 snap-center lg:w-[27vw]">
                <div className="plinth relative h-[95vw] max-h-[30rem] overflow-hidden rounded-[4px] lg:h-[56vh] lg:max-h-none">
                  <div data-drift className="absolute inset-0">
                    <Image src={styleImage(slug)} alt={`${s.name}, front view`} fill sizes="(max-width: 1024px) 76vw, 27vw" className="object-contain object-bottom transition-opacity duration-500 group-hover:opacity-0" />
                    <Image src={styleImage(slug, "side")} alt="" fill sizes="(max-width: 1024px) 76vw, 27vw" className="object-contain object-bottom opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  </div>
                </div>
                <h3 className="mt-4 text-xl font-semibold">{s.name}</h3>
                <p className="text-silver">{s.line}</p>
              </Link>
            );
          })}
          <div className="flex w-[70vw] max-w-sm shrink-0 snap-center flex-col items-start justify-center gap-6 px-4">
            <p className="display display-md">Not sure what suits you?</p>
            <p className="text-silver">Tell us your face shape and hair type and we will narrow it down.</p>
            <ButtonLink href="/face-guide">Open the face guide</ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
