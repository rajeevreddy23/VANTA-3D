import type { Metadata } from "next";
import { Lines } from "@/components/ui";
export const metadata: Metadata = { title: "Credits" };
export default function Page() {
  return <div className="wrap pb-24 pt-32"><Lines as="h1" lines={["Credits"]} className="display display-xl" /><div className="mt-12 max-w-3xl space-y-6 text-lg text-silver">
    <p>The head is &ldquo;Infinite, 3D Head Scan&rdquo; by Lee Perry-Smith, from <a className="link text-paper" href="https://www.triplegangers.com" target="_blank" rel="noreferrer">triplegangers.com</a>, used under <a className="link text-paper" href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>. We changed its proportions and skin tone for some of the models and added our own hair, beards and cape.</p>
    <p>Every haircut, tool, chair and product on this site is modelled in code by the studio, and every picture is rendered from those models. The barbers shown are fictional and share the same scan.</p>
    <p>The typeface is Mona Sans by GitHub, under the SIL Open Font License.</p></div></div>;
}
