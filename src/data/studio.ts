/** Everything a real shop must change before going live is in this file. */
export const STUDIO = {
  name: "VANTA Barber Studio",
  timezone: "America/New_York",
  street: "40 Example Street",
  city: "New York, NY 10012",
  mapQuery: "SoHo, New York, NY",
  phone: "(212) 555-0142",
  email: "studio@vanta.example",
  social: [
    { name: "Instagram", href: "https://www.instagram.com/" },
    { name: "TikTok", href: "https://www.tiktok.com/" },
    { name: "YouTube", href: "https://www.youtube.com/" },
  ],
  hours: [
    { days: "Tuesday to Friday", time: "10 am to 8 pm" },
    { days: "Saturday", time: "9 am to 6 pm" },
    { days: "Sunday", time: "10 am to 4 pm" },
    { days: "Monday", time: "Closed" },
  ],
  cancelHours: 4,
  pointsPerDollar: 1,
  /** In cents. Orders from freeShippingFrom ship free. */
  shipping: 600,
  freeShippingFrom: 7500,
} as const;
export const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
export const clock = (min: number) => `${((Math.floor(min / 60) + 11) % 12) + 1}:${String(min % 60).padStart(2, "0")} ${min >= 720 ? "pm" : "am"}`;
export const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
export const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
/** Uploaded picture when there is one, otherwise the rendered pack shot. */
export const productImage = (p: { id: string; image?: string | null }) => p.image || `/products/${p.id}.webp`;
