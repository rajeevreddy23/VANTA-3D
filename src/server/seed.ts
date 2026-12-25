import "server-only";
import { hashPassword } from "./auth-hash";
import type { Db } from "./db";

const BARBERS = [
  ["marcus", "Marcus Vale", "Founder, master barber", ["Skin fades", "Beard sculpting", "Afro shaping"], 16, "Marcus learned on his uncle's chair in the Bronx and still cuts the first and last client of the day. He builds a fade in five guards and finishes it with a foil and a blade.", "skin-fade", "black", "full", ["skin-fade", "burst-fade", "afro", "high-fade"]],
  ["elio", "Elio Marchetti", "Senior barber", ["Classic cuts", "Hot towel shaves", "Wedding grooming"], 12, "Elio trained in Naples, where a haircut takes as long as it takes. He works mostly with scissors over comb, and he is the person to see for a side part that behaves.", "slick-back", "black", "short", ["side-part", "slick-back", "pompadour", "ivy-league"]],
  ["theo", "Theo Lindqvist", "Colour and length specialist", ["Long hair", "Colouring", "Layering"], 9, "Theo came from editorial hairdressing and never lost the patience for it. Grow-outs, soft layers and colour that still looks right in week six are the whole job.", "wavy-flow", "blond", "stubble", ["wavy-flow", "layered", "curtains", "shoulder-length"]],
  ["andre", "Andre Okafor", "Curl specialist", ["Curly cuts", "Tapers", "Kids' cuts"], 7, "Andre cuts curls dry, one at a time, because that is how you wear them. He is calm with nervous first-timers of any age.", "curly-taper", "black", "goatee", ["curly-taper", "curly-fringe", "short-curls", "drop-fade"]],
] as const;
const SERVICES = [
  ["classic-haircut", "Classic haircut", "Scissors, comb, no rush.", "A full consultation, a scissor or clipper cut, and a neck shave with hot lather. You leave knowing how to style it yourself.", ["Consultation", "Cut and finish", "Hot lather neck shave"], 45, 5500],
  ["skin-fade", "Skin fade", "Bare skin to full weight, no line.", "Five guards, a foil shaver and a straight blade at the edges. Booked long enough to get the blend right.", ["Fade to skin", "Edge-up with a blade", "Styling"], 60, 6500],
  ["beard-styling", "Beard styling", "Shape, line and condition.", "We set the cheek and neck lines, take the bulk down and finish with a hot towel and oil.", ["Line-up", "Hot towel", "Oil finish"], 30, 3500],
  ["haircut-beard", "Haircut and beard", "Both, cut to work together.", "One barber balances the hair and the beard in a single sitting, so the two meet properly at the sideburn.", ["Any haircut", "Beard shape", "Hot towel"], 75, 8500],
  ["hair-wash", "Hair wash", "A proper reset.", "A double shampoo, conditioner for your hair type and a blow-dry into shape.", ["Double shampoo", "Conditioner", "Blow-dry"], 30, 2500],
  ["hair-spa", "Hair spa", "Forty-five minutes off your feet.", "A clay scalp mask, warm oil and a long massage. Good for dry scalps and long weeks.", ["Scalp mask", "Warm oil massage", "Steam towel"], 45, 7000],
  ["hair-colouring", "Hair colouring", "From grey blending to platinum.", "Priced for a single process on short hair. We patch test two days ahead and quote longer hair in the chair.", ["Patch test", "Single process colour", "Toner and finish"], 120, 14000],
  ["premium-package", "Premium grooming package", "Everything, in one long sitting.", "Haircut, beard, scalp treatment and a hot towel facial, with the chair reclined and your phone in a drawer.", ["Haircut and beard", "Scalp treatment", "Hot towel facial", "A drink of your choice"], 120, 16500],
  ["wedding-grooming", "Wedding grooming", "Ready for the photographs.", "A trial two weeks ahead, then the cut, shave and styling on the day itself. Book each guest separately.", ["Trial visit", "Cut and shave", "Styling on the day"], 90, 18000],
  ["kids-haircut", "Kids' haircut", "For under twelves.", "Quiet clippers, a booster seat and as many breaks as it takes.", ["Any simple cut", "Booster seat", "Breaks welcome"], 30, 3000],
] as const;
const PRODUCTS = [
  ["matte-wax", "Matte wax", "Wax", "Firm hold with no shine.", "Beeswax and kaolin for texture you can push around all day. Rinses out with warm water.", "Rub a pea-sized amount between your palms and work through dry hair from the back forward.", "85 g", "jar", "#1a1a1c", 2400, 48],
  ["sculpting-clay", "Sculpting clay", "Clay", "Volume first, hold second.", "Bentonite clay lifts fine hair and gives it grip. The one we reach for on a quiff.", "Work into towel-dried hair, then blow-dry upward for the most lift.", "85 g", "jar", "#5b4a38", 2600, 36],
  ["high-shine-pomade", "High-shine pomade", "Pomade", "A slick finish that combs again.", "Water-based, so it washes out in one go, but strong enough to hold a side part until the evening.", "Comb through damp hair. Add water during the day to restyle.", "85 g", "jar", "#2a0f10", 2500, 40],
  ["beard-oil", "Cedar beard oil", "Beard oil", "Softens the beard and the skin under it.", "Jojoba and argan with a light cedar scent that fades within the hour.", "Four drops for a short beard, eight for a long one. Massage in after a shower.", "30 ml", "dropper", "#2a1a0e", 2800, 52],
  ["daily-shampoo", "Daily shampoo", "Shampoo", "Cleans without stripping.", "Sulphate-free and mild enough for every morning, including on coloured hair.", "Lather, leave for a minute, rinse.", "300 ml", "bottle", "#16181c", 2200, 60],
  ["light-conditioner", "Light conditioner", "Conditioner", "Slip without the weight.", "Softens medium to long hair and defines curls without leaving them flat.", "Two pumps through the ends. Leave a little in if your hair is curly.", "300 ml", "pump", "#8f7d5c", 2300, 44],
  ["sea-salt-spray", "Sea salt spray", "Hair spray", "Grip, bend and a dry finish.", "Adds the texture of a day at the coast. A good base under clay or wax.", "Six sprays into damp hair, then scrunch and leave it alone.", "200 ml", "spray", "#2c3a44", 2100, 30],
  ["grooming-kit", "The VANTA kit", "Grooming kit", "Wax, beard oil and a brush, boxed.", "The three things we use most, in a leather-wrapped box that lives on a shelf quite happily.", "Everything inside has its own instructions.", "Three pieces", "kit", "#1a1a1c", 7800, 14],
] as const;
const DEMO_REVIEWS: [string, string, number, string][] = [
  ["marcus", "Demo client A", 5, "The blend is invisible. Two weeks later it still looks deliberate."],
  ["marcus", "Demo client B", 5, "He talked me out of what I asked for, and he was right."],
  ["elio", "Demo client C", 5, "First side part I have managed to redo at home."],
  ["elio", "Demo client D", 4, "Slow in the best way. Leave time for it."],
  ["theo", "Demo client E", 5, "Kept all my length and somehow it looks twice as thick."],
  ["andre", "Demo client F", 5, "Someone finally cut my curls dry."],
  ["andre", "Demo client G", 4, "Great with my son, who hates haircuts."],
];

export async function seed(db: Db, demo: boolean) {
  const { q } = db;
  await seedStaff(db);
  if ((await q("select 1 from services limit 1")).length) return;
  await db.tx(async (t) => {
    for (const [i, b] of BARBERS.entries()) {
      await t("insert into barbers (id,name,title,specialties,years,bio,look,colour,beard,photo,portfolio,sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) on conflict do nothing", [b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], `/barbers/${b[0]}.webp`, b[9], i]);
      // 0 is Sunday. The shop is closed on Monday; everyone has one more day off.
      const off = [3, 2, 0, 4][i];
      for (const d of [0, 2, 3, 4, 5, 6]) if (d !== off) await t("insert into hours values ($1,$2,$3,$4) on conflict do nothing", [b[0], d, d === 6 ? 540 : 600, d === 0 ? 960 : d === 6 ? 1080 : 1200]);
    }
    for (const [i, s] of SERVICES.entries()) await t("insert into services (id,name,line,description,includes,minutes,price_cents,image,sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict do nothing", [s[0], s[1], s[2], s[3], s[4], s[5], s[6], `/services/${s[0]}.webp`, i]);
    for (const [i, p] of PRODUCTS.entries()) await t("insert into products (id,name,category,line,description,how,size,form,tint,price_cents,stock,sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) on conflict do nothing", [...p, i]);
    await t("insert into offers (code,title,description,percent,min_points) values ('FIRSTCUT','First visit','Fifteen percent off any service the first time you sit down with us.',15,0),('MIDWEEK','Quiet hours','Ten percent off for members with 100 points or more.',10,100),('LOYAL250','Loyalty reward','A quarter off any service when you use 250 points.',25,250) on conflict do nothing");
    const G: [string, string, string, string | null, string | null, boolean, string][] = [
      ["Skin fade, black", "Fades", "/looks/skin-fade-side.webp", null, "skin-fade", true, "photo"], ["Quiff, full turn", "Videos", "/gallery/turn-quiff.webp", null, "quiff", false, "motion"],
      ["Full beard, shaped", "Beards", "/services/beard-styling.webp", null, "side-part", true, "photo"], ["Grow-out to taper", "Before and after", "/looks/after.webp", "/looks/before.webp", "taper-fade", true, "compare"],
      ["The bench", "Classic", "/gallery/bench.webp", null, null, false, "photo"], ["Burst fade", "Fades", "/looks/burst-fade-side.webp", null, "burst-fade", true, "photo"],
      ["Slick back", "Classic", "/looks/slick-back-side.webp", null, "slick-back", true, "photo"], ["Burst fade, full turn", "Videos", "/gallery/turn-burst-fade.webp", null, "burst-fade", false, "motion"],
      ["Textured crop", "Modern", "/looks/textured-crop-front.webp", null, "textured-crop", true, "photo"], ["Beard and haircut together", "Beards", "/services/haircut-beard.webp", null, "pompadour", false, "photo"],
      ["Fringe to crop", "Before and after", "/gallery/after-fringe.webp", "/gallery/before-fringe.webp", "textured-crop", true, "compare"], ["Modern mullet", "Modern", "/looks/modern-mullet-side.webp", null, "modern-mullet", true, "photo"],
      ["Drop fade", "Fades", "/looks/drop-fade-back.webp", null, "drop-fade", true, "photo"], ["Pompadour, full turn", "Videos", "/gallery/turn-pompadour.webp", null, "pompadour", false, "motion"],
      ["Side part", "Classic", "/looks/side-part-front.webp", null, "side-part", true, "photo"], ["Chair one", "Classic", "/gallery/chair-side.webp", null, null, false, "photo"],
      ["Copper on a quiff", "Modern", "/services/hair-colouring.webp", null, "quiff", false, "photo"], ["Marcus's own beard", "Beards", "/barbers/marcus.webp", null, "skin-fade", true, "photo"],
    ];
    for (const [i, g] of G.entries()) await t("insert into gallery (title,category,image,before_image,style_slug,tall,kind,sort) values ($1,$2,$3,$4,$5,$6,$7,$8)", [...g, i]);
    // Reviews and staff logins below exist only on the local database, and are labelled as demo.
    if (demo) for (const r of DEMO_REVIEWS) await t("insert into reviews (barber_id,name,rating,body,approved,demo) values ($1,$2,$3,$4,true,true)", r);
  });
}
/** The first admin comes from the environment. Nothing is created without a password you chose. */
async function seedStaff({ q }: Db) {
  const email = process.env.ADMIN_EMAIL?.toLowerCase(), password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  await q("insert into users (email,name,password_hash,role) values ($1,'Studio admin',$2,'admin') on conflict (email) do nothing", [email, await hashPassword(password)]);
}
