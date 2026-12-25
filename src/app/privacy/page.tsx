import type { Metadata } from "next";
import { Lines } from "@/components/ui";
import { STUDIO } from "@/data/studio";
export const metadata: Metadata = { title: "Privacy and photos" };
const PARTS: [string, string][] = [
  ["Your photo in the studio", "The 3D tool opens your photo inside your own browser. It is not uploaded. Close the page or press Delete my photo and it is gone."],
  ["AI previews", "If an AI service is connected, your photo is sent to it only after you tick the box and press the button. We hold it in memory while we wait and do not write it to disk. The service has its own rules on what it keeps, and its name is shown before you agree."],
  ["Looks you save", "Saving uploads the finished picture to your account. Only you can open it. Deleting it from your account removes the picture itself."],
  ["Bookings and orders", "We keep your name, email, phone and address for as long as we need them to run the appointment or send the parcel. Card details go straight to Stripe and never reach us."],
  ["Cookies", "One cookie keeps you logged in. Your bag is stored on your device. There are no adverts and no trackers on this site."],
  ["Asking us to delete everything", `Write to ${STUDIO.email} from the address on your account and we will remove it.`],
];
export default function Page() { return <div className="wrap pb-24 pt-32"><Lines as="h1" lines={["Privacy", "and photos"]} className="display display-xl" /><dl className="mt-14 max-w-3xl space-y-10">{PARTS.map(([t, d]) => <div key={t}><dt className="text-2xl font-semibold">{t}</dt><dd className="mt-2 text-lg text-silver">{d}</dd></div>)}</dl></div>; }
