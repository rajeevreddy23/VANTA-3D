import type { BeardCut, Cut, Zone } from "@/three/hair";

export const COLLECTIONS = ["Fade", "Classic", "Modern", "Long hair", "Curly"] as const;
export type Collection = (typeof COLLECTIONS)[number];
export const FACE_SHAPES = ["Oval", "Round", "Square", "Diamond", "Heart", "Oblong"] as const;
export type FaceShape = (typeof FACE_SHAPES)[number];
export const TEXTURES = ["Straight", "Wavy", "Curly", "Coily"] as const;
export type Texture = (typeof TEXTURES)[number];
export type BeardId = "stubble" | "short" | "full" | "goatee" | "moustache";

export type Hairstyle = {
  slug: string;
  name: string;
  collection: Collection;
  line: string;
  description: string;
  hair: Texture[];
  faces: FaceShape[];
  maintenance: "Low" | "Medium" | "High";
  upkeep: string;
  minutes: number;
  beards: BeardId[];
  ask: string;
  service: string;
  adjustable: boolean;
  cut: Cut;
};

export const BEARDS: Record<BeardId, { name: string; note: string; cut: BeardCut | null }> = {
  stubble: { name: "Heavy stubble", note: "Three to five days of growth, neckline cleaned up.", cut: null },
  short: { name: "Short boxed beard", note: "Squared at the cheek and jaw, about a centimetre long.", cut: { len: 0.16, region: "full" } },
  full: { name: "Full beard", note: "Longer through the chin, tapered into the sideburns.", cut: { len: 0.3, region: "full", chin: 1.1, curl: 0.025 } },
  goatee: { name: "Goatee", note: "Chin and moustache joined, cheeks shaved.", cut: { len: 0.2, region: "goatee", chin: 0.4 } },
  moustache: { name: "Moustache", note: "Worn alone over light stubble.", cut: { len: 0.2, region: "moustache" } },
};

export const COLOURS = [
  { id: "black", name: "Natural black", root: "#0b0807", tip: "#17100d" },
  { id: "espresso", name: "Espresso", root: "#1b110b", tip: "#38220f" },
  { id: "chestnut", name: "Chestnut", root: "#26140b", tip: "#432a1c" },
  { id: "copper", name: "Copper", root: "#5a2108", tip: "#a8480f" },
  { id: "blond", name: "Dark blond", root: "#4a3a28", tip: "#8f7656" },
  { id: "platinum", name: "Platinum", root: "#8f8672", tip: "#e2d9c2" },
  { id: "silver", name: "Silver", root: "#55585c", tip: "#b4b8bd" },
] as const;

const down: [number, number, number] = [0.05, -1, -0.3];
const short = (len: number): Zone => ({ len, dir: down, lift: 0.28, grav: 0.1, follow: 0.4, clump: 0.15, mess: 0.08 });
const crop = (len: number): Zone => ({ len, dir: [0.1, 0, 1], lift: 0.42, grav: 0.12, follow: 0.35, clump: 0.5, mess: 0.3 });
const fadeTop = (len: number): Zone => ({ len, dir: [0.25, 0.1, 1], lift: 0.62, grav: 0.04, follow: 0.2, clump: 0.45, mess: 0.24 });
const coil = (len: number, curl: number, freq: number): Zone => ({ len, dir: [0, 0, 1], lift: 0.8, grav: 0.02, follow: 0.05, curl, freq, clump: 0.78, mess: 0.35 });

export const STYLES: Hairstyle[] = [
  { slug: "low-fade", name: "Low fade", collection: "Fade", line: "Clean at the ear, weight everywhere else.",
    description: "The fade starts just above the ear and finishes before the temple, so you keep the shape of a fuller cut with a sharp edge. The safest first fade.",
    hair: ["Straight", "Wavy", "Curly", "Coily"], faces: ["Oval", "Square", "Diamond", "Oblong"], maintenance: "Medium", upkeep: "Every 3 weeks", minutes: 5, beards: ["stubble", "short"], ask: "Low fade from a zero, scissor cut on top, keep the corners.", service: "skin-fade", adjustable: true,
    cut: { top: fadeTop(0.5), side: short(0.2), fade: { lo: 0.95, hi: 2.05 } } },
  { slug: "mid-fade", name: "Mid fade", collection: "Fade", line: "The even split between subtle and sharp.",
    description: "Skin at the ear, blended out by the temple. It narrows the sides without exposing the whole head, which is why it works under almost any top.",
    hair: ["Straight", "Wavy", "Curly", "Coily"], faces: ["Oval", "Round", "Square", "Heart"], maintenance: "Medium", upkeep: "Every 2 to 3 weeks", minutes: 5, beards: ["stubble", "short", "full"], ask: "Mid fade, blended at the temple, two inches on top.", service: "skin-fade", adjustable: true,
    cut: { top: fadeTop(0.6), side: short(0.18), fade: { lo: 1.45, hi: 2.5 } } },
  { slug: "high-fade", name: "High fade", collection: "Fade", line: "All the attention goes to the top.",
    description: "Short skin runs past the temple and meets a heavier top at a clear line. High contrast, and it adds height to a wider face.",
    hair: ["Straight", "Wavy", "Curly", "Coily"], faces: ["Round", "Oval", "Square"], maintenance: "High", upkeep: "Every 2 weeks", minutes: 6, beards: ["short", "full"], ask: "High fade, keep it dark right up to the ridge, leave length on top.", service: "skin-fade", adjustable: true,
    cut: { top: { ...fadeTop(0.72), lift: 0.7 }, side: short(0.12), topLine: 2.9, topSoft: 0.2, fade: { lo: 2.0, hi: 2.95 } } },
  { slug: "skin-fade", name: "Skin fade", collection: "Fade", line: "Bare skin into a tight, brushed top.",
    description: "Foil-shaved at the bottom and faded up without a visible line. The most precise cut we do, and the one that shows growth soonest.",
    hair: ["Straight", "Wavy", "Curly", "Coily"], faces: ["Oval", "Square", "Diamond"], maintenance: "High", upkeep: "Every 10 to 14 days", minutes: 3, beards: ["stubble", "short", "full"], ask: "Skin fade, foil the bottom, short on top and brushed forward.", service: "skin-fade", adjustable: true,
    cut: { top: { ...crop(0.3), lift: 0.4 }, side: short(0.1), topLine: 2.95, topSoft: 0.4, fade: { lo: 1.35, hi: 3.0, min: 0 } } },
  { slug: "drop-fade", name: "Drop fade", collection: "Fade", line: "The line curves behind the ear.",
    description: "Follows the skull instead of cutting straight across it. The arc drops at the back, so the head looks rounder in profile.",
    hair: ["Straight", "Wavy", "Curly", "Coily"], faces: ["Oval", "Diamond", "Oblong", "Heart"], maintenance: "High", upkeep: "Every 2 weeks", minutes: 5, beards: ["stubble", "short"], ask: "Drop fade, let it fall behind the ear and keep weight at the crown.", service: "skin-fade", adjustable: true,
    cut: { top: fadeTop(0.55), side: short(0.24), fade: { lo: 1.6, hi: 2.5, drop: 1.1 } } },
  { slug: "burst-fade", name: "Burst fade", collection: "Fade", line: "Radiates out from the ear.",
    description: "A half-circle of fade around the ear with length left down the back of the neck. Made for curls, a mohawk shape or a short mullet.",
    hair: ["Wavy", "Curly", "Coily"], faces: ["Oval", "Square", "Oblong"], maintenance: "High", upkeep: "Every 2 weeks", minutes: 7, beards: ["stubble", "goatee"], ask: "Burst fade around the ear, leave the nape long.", service: "skin-fade", adjustable: true,
    cut: { gloss: 0.5, top: { ...coil(0.62, 0.05, 11), lift: 0.7 }, side: { ...short(0.3), curl: 0.03, freq: 9 }, back: { len: 0.45, curl: 0.05, freq: 11 }, fade: { lo: 1.4, hi: 2.4, burst: true } } },
  { slug: "taper-fade", name: "Taper fade", collection: "Fade", line: "Only the edges are taken down.",
    description: "Sideburns and neckline fade out while the sides stay full. Grows in quietly, so it suits a conservative office or a long gap between visits.",
    hair: ["Straight", "Wavy", "Curly", "Coily"], faces: ["Oval", "Heart", "Diamond", "Oblong"], maintenance: "Low", upkeep: "Every 4 weeks", minutes: 5, beards: ["stubble", "short"], ask: "Taper the sideburns and neck only, scissors on the sides.", service: "classic-haircut", adjustable: true,
    cut: { top: { ...fadeTop(0.68), dir: [0.5, 0, 0.8] }, side: short(0.34), fade: { lo: 0.15, hi: 1.5 } } },

  { slug: "side-part", name: "Side part", collection: "Classic", line: "One clean line, combed away.",
    description: "Hair falls from a natural part and is combed across with a light hold. It frames the forehead and has not looked wrong since 1930.",
    hair: ["Straight", "Wavy"], faces: ["Oval", "Square", "Round", "Diamond"], maintenance: "Medium", upkeep: "Every 3 to 4 weeks", minutes: 6, beards: ["stubble", "short"], ask: "Side part on the natural line, tapered sides, enough length to comb over.", service: "classic-haircut", adjustable: true,
    cut: { top: { len: 1.1, dir: [1, 0.05, 0.12], lift: 0.3, grav: 0.1, follow: 0.5, clump: 0.3, mess: 0.05 }, side: short(0.3), part: -0.85, topLine: 2.7, fade: { lo: 0.2, hi: 1.6 }, front: { len: 1.2, lift: 0.45 } } },
  { slug: "slick-back", name: "Slick back", collection: "Classic", line: "Everything off the face.",
    description: "Four inches or more, worked back with a wet-look pomade. Shows the hairline and jaw, so it is the most exposing cut here.",
    hair: ["Straight", "Wavy"], faces: ["Oval", "Square", "Diamond"], maintenance: "High", upkeep: "Every 3 weeks", minutes: 8, beards: ["short", "full", "stubble"], ask: "Keep four inches on top, taper the sides so it all combs back.", service: "classic-haircut", adjustable: true,
    cut: { top: { len: 1.6, dir: [0, 0, -1], lift: 0.3, grav: 0.06, follow: 0.55, clump: 0.55, mess: 0.04 }, side: { ...short(0.55), dir: [0.02, -0.35, -1], lift: 0.12 }, topLine: 2.6, fade: { lo: 0.1, hi: 1.3 } } },
  { slug: "pompadour", name: "Pompadour", collection: "Classic", line: "Volume at the front, polish all over.",
    description: "Blow-dried up and back from the hairline so the front stands proud of the sides. It needs a dryer, a round brush and ten minutes.",
    hair: ["Straight", "Wavy"], faces: ["Round", "Oval", "Heart"], maintenance: "High", upkeep: "Every 3 weeks", minutes: 10, beards: ["short", "stubble"], ask: "Pompadour with four to five inches at the front, tapered sides.", service: "classic-haircut", adjustable: true,
    cut: { top: { len: 1.35, dir: [0, 0.2, -1], lift: 0.5, grav: -0.02, follow: 0.38, clump: 0.45, mess: 0.06 }, side: { ...short(0.3), dir: [0.02, -0.5, -0.9] }, front: { len: 1.65, lift: 0.98 }, topLine: 2.75, topSoft: 0.45, fall: 2.4, fade: { lo: 0.4, hi: 2.0 } } },
  { slug: "ivy-league", name: "Ivy League", collection: "Classic", line: "A crew cut you can part.",
    description: "Short enough to forget about, long enough at the front to sweep to one side. Tidy in ten seconds.",
    hair: ["Straight", "Wavy"], faces: ["Oval", "Square", "Heart", "Diamond"], maintenance: "Low", upkeep: "Every 4 weeks", minutes: 2, beards: ["stubble", "short"], ask: "Ivy League: an inch at the crown, an inch and a half at the front, tapered.", service: "classic-haircut", adjustable: true,
    cut: { top: { len: 0.38, dir: [0.9, 0.05, 0.5], lift: 0.45, grav: 0.05, follow: 0.35, clump: 0.25, mess: 0.08 }, side: short(0.18), part: -0.9, front: { len: 0.62, lift: 0.6 }, fade: { lo: 0.4, hi: 2.0 } } },
  { slug: "crew-cut", name: "Crew cut", collection: "Classic", line: "Short, square and finished.",
    description: "Clippered sides with a slightly longer top, graduated from front to crown. No product, no mirror, no thinking.",
    hair: ["Straight", "Wavy", "Curly", "Coily"], faces: ["Oval", "Square", "Diamond"], maintenance: "Low", upkeep: "Every 3 weeks", minutes: 1, beards: ["stubble", "short", "full"], ask: "Crew cut, two on the sides, short scissor cut on top.", service: "classic-haircut", adjustable: false,
    cut: { top: { len: 0.24, dir: [0.1, 0.3, 1], lift: 0.7, grav: 0, follow: 0.1, clump: 0.15, mess: 0.08 }, side: short(0.11), topSoft: 0.6, fade: { lo: 0.6, hi: 2.3, min: 0.03 } } },

  { slug: "textured-crop", name: "Textured crop", collection: "Modern", line: "Choppy, matte and pushed forward.",
    description: "Point-cut through the top so it separates by itself. A little clay, fingers instead of a comb, and out of the door.",
    hair: ["Straight", "Wavy", "Curly"], faces: ["Oval", "Square", "Oblong", "Diamond"], maintenance: "Medium", upkeep: "Every 3 weeks", minutes: 3, beards: ["stubble", "short"], ask: "Textured crop, point cut on top, mid fade, fringe left uneven.", service: "skin-fade", adjustable: true,
    cut: { top: { ...crop(0.62), lift: 0.5, clump: 0.8, mess: 0.55 }, side: short(0.16), crownFlow: 0.6, layers: 0.35, fade: { lo: 1.3, hi: 2.5 } } },
  { slug: "french-crop", name: "French crop", collection: "Modern", line: "A blunt fringe with short sides.",
    description: "The fringe is cut straight and sits on the forehead. It hides a high hairline better than any other short cut.",
    hair: ["Straight", "Wavy", "Curly"], faces: ["Oval", "Oblong", "Diamond", "Heart"], maintenance: "Low", upkeep: "Every 3 weeks", minutes: 2, beards: ["stubble", "short"], ask: "French crop with a blunt fringe, high fade on the sides.", service: "skin-fade", adjustable: true,
    cut: { top: { len: 0.5, dir: [0, -0.1, 1], lift: 0.2, grav: 0.2, follow: 0.55, clump: 0.35, mess: 0.1 }, side: short(0.13), crownFlow: 0.8, front: { len: 0.85, lift: 0.2 }, fade: { lo: 1.6, hi: 2.7 } } },
  { slug: "messy-fringe", name: "Messy fringe", collection: "Modern", line: "Length in front, no straight lines.",
    description: "Layers fall over the brow in different directions. Air-dry it with sea salt spray, because it looks worse the harder you try.",
    hair: ["Straight", "Wavy", "Curly"], faces: ["Oblong", "Heart", "Diamond", "Oval"], maintenance: "Low", upkeep: "Every 5 weeks", minutes: 3, beards: ["stubble"], ask: "Long layered fringe, low taper, nothing blunt.", service: "classic-haircut", adjustable: true,
    cut: { top: { len: 1.15, dir: [0.3, -0.2, 1], lift: 0.36, grav: 0.16, follow: 0.42, curl: 0.035, freq: 4, clump: 0.75, mess: 0.5 }, side: { ...short(0.5), mess: 0.3, clump: 0.5 }, crownFlow: 0.75, layers: 0.35, front: { len: 1.5, lift: 0.3 }, fade: { lo: -0.1, hi: 1.2 } } },
  { slug: "quiff", name: "Quiff", collection: "Modern", line: "Up at the front, loose behind it.",
    description: "Less polished than a pompadour. The front lifts and breaks apart, the rest is roughed up with clay and a dryer.",
    hair: ["Straight", "Wavy", "Curly"], faces: ["Round", "Oval", "Square"], maintenance: "Medium", upkeep: "Every 3 to 4 weeks", minutes: 7, beards: ["stubble", "short"], ask: "Textured quiff, three inches at the front, mid fade.", service: "skin-fade", adjustable: true,
    cut: { top: { len: 0.8, dir: [0.2, 0.5, -0.5], lift: 0.75, grav: -0.03, follow: 0.18, clump: 0.7, mess: 0.38 }, side: short(0.2), front: { len: 1.3, lift: 1 }, fade: { lo: 1.1, hi: 2.4 } } },
  { slug: "modern-mullet", name: "Modern mullet", collection: "Modern", line: "Short front, long nape, no apology.",
    description: "Cropped and textured on top, tight at the temple, then left to run at the back. The 2020s version is softer and shorter than the one you remember.",
    hair: ["Straight", "Wavy", "Curly"], faces: ["Oval", "Square", "Oblong"], maintenance: "Medium", upkeep: "Every 4 weeks", minutes: 5, beards: ["moustache", "stubble"], ask: "Modern mullet, textured top, taper the temple, leave the back on the collar.", service: "classic-haircut", adjustable: true,
    cut: { top: { ...crop(0.8), lift: 0.55, clump: 0.7, mess: 0.45 }, side: short(0.22), back: { len: 2.1, dir: [0.05, -1, -0.15], grav: 0.25, curl: 0.05, freq: 5, clump: 0.7, mess: 0.25, lift: 0.3 }, crownFlow: 0.6, layers: 0.4, front: { len: 0.85, lift: 0.4 } } },

  { slug: "man-bun", name: "Man bun", collection: "Long hair", line: "Tied high, sides kept close.",
    description: "Everything on top is pulled to the crown and tied. We tidy the hairline and undercut so it looks chosen, not postponed.",
    hair: ["Straight", "Wavy", "Curly"], faces: ["Oval", "Square", "Diamond"], maintenance: "Medium", upkeep: "Every 4 weeks", minutes: 3, beards: ["full", "short"], ask: "Undercut the sides, leave the top long enough to tie.", service: "classic-haircut", adjustable: false,
    cut: { top: { len: 2.6, dir: [0, 0.2, -1], lift: 0.1, clump: 0.1 }, side: short(0.13), topLine: 2.35, topSoft: 0.15, bun: true, fade: { lo: 0.6, hi: 2.0 } } },
  { slug: "shoulder-length", name: "Shoulder length", collection: "Long hair", line: "One length, down to the collarbone.",
    description: "A year and a half of patience. We cut it blunt so the ends stay thick, and take out weight only where it bulks.",
    hair: ["Straight", "Wavy"], faces: ["Oval", "Square", "Diamond", "Heart"], maintenance: "Medium", upkeep: "Every 8 weeks", minutes: 6, beards: ["full", "stubble", "short"], ask: "Blunt trim, keep the length, tidy the ends only.", service: "classic-haircut", adjustable: true,
    cut: { top: { len: 3.1, dir: [0.75, -0.5, -0.75], lift: 0.12, grav: 0.5, follow: 0.6, curl: 0.045, freq: 5, clump: 0.65, mess: 0.1 }, side: { len: 2.35, dir: [0.02, -1, -0.5], lift: 0.06, grav: 0.5, follow: 0.5, curl: 0.045, freq: 5, clump: 0.65, mess: 0.1 }, back: { len: 2.5 }, split: true, topLine: 2.3, topSoft: 0.5, layers: 0.12 } },
  { slug: "layered", name: "Layered hair", collection: "Long hair", line: "Length with movement cut into it.",
    description: "Shorter pieces through the crown take the weight off and let the hair swing. The best option for thick hair that turns into a triangle.",
    hair: ["Straight", "Wavy", "Curly"], faces: ["Round", "Square", "Oval", "Heart"], maintenance: "Medium", upkeep: "Every 6 weeks", minutes: 6, beards: ["short", "stubble"], ask: "Long layers from the cheekbone down, keep the perimeter.", service: "classic-haircut", adjustable: true,
    cut: { top: { len: 2.9, dir: [0.7, -0.6, -0.45], lift: 0.24, grav: 0.42, follow: 0.38, curl: 0.06, freq: 4.5, clump: 0.7, mess: 0.2 }, side: { len: 2.1, dir: [0.15, -1, -0.45], lift: 0.28, grav: 0.3, follow: 0.35, curl: 0.05, freq: 4.5, clump: 0.7, mess: 0.18 }, split: true, part: -0.35, layers: 0.45, topLine: 2.3 } },
  { slug: "curtains", name: "Curtains", collection: "Long hair", line: "Parted in the middle, open at the brow.",
    description: "Two even sweeps that fall to the cheekbone. Soft around the face and quick to push back when it gets in the way.",
    hair: ["Straight", "Wavy"], faces: ["Oval", "Diamond", "Square", "Oblong"], maintenance: "Medium", upkeep: "Every 5 weeks", minutes: 5, beards: ["stubble"], ask: "Middle part, fringe to the cheekbone, tapered neck.", service: "classic-haircut", adjustable: true,
    cut: { top: { len: 1.3, dir: [1, -0.35, 0.6], lift: 0.26, grav: 0.32, follow: 0.45, curl: 0.03, freq: 3, clump: 0.55, mess: 0.1 }, side: { ...short(0.7), clump: 0.5 }, split: true, topLine: 2.55, front: { len: 1.75, lift: 0.42 }, fade: { lo: -0.2, hi: 0.9 } } },
  { slug: "wavy-flow", name: "Wavy flow", collection: "Long hair", line: "Swept back and left alone.",
    description: "Ear-to-jaw length that follows its own bend. Salt spray at the root, a little cream at the ends, nothing else.",
    hair: ["Wavy", "Curly"], faces: ["Oval", "Square", "Heart", "Diamond"], maintenance: "Low", upkeep: "Every 7 weeks", minutes: 4, beards: ["stubble", "short", "full"], ask: "Grow-out trim: shape round the ear, keep the flow back.", service: "classic-haircut", adjustable: true,
    cut: { top: { len: 1.9, dir: [0.4, -0.05, -0.9], lift: 0.4, grav: 0.2, follow: 0.42, curl: 0.09, freq: 7, clump: 0.8, mess: 0.16 }, side: { len: 1.05, dir: [0.05, -0.85, -0.7], lift: 0.16, grav: 0.3, follow: 0.45, curl: 0.07, freq: 7, clump: 0.8, mess: 0.16 }, split: true, part: -0.3, topLine: 2.4, topSoft: 0.5, layers: 0.2, fall: 2.2 } },

  { slug: "curly-taper", name: "Curly taper", collection: "Curly", line: "Round on top, clean at the edges.",
    description: "Curls keep their full shape while the temple and neck are tapered to skin. Cut dry, curl by curl, so there are no surprises.",
    hair: ["Curly", "Coily"], faces: ["Oval", "Round", "Square", "Diamond"], maintenance: "Medium", upkeep: "Every 3 weeks", minutes: 5, beards: ["short", "stubble"], ask: "Dry curly cut on top, taper the temples and neck.", service: "skin-fade", adjustable: true,
    cut: { gloss: 0.5, top: coil(0.9, 0.085, 14), side: { ...coil(0.34, 0.045, 11), lift: 0.6 }, topLine: 2.55, fade: { lo: 0.6, hi: 2.0 } } },
  { slug: "curly-fringe", name: "Curly fringe", collection: "Curly", line: "Curls tipped forward over the brow.",
    description: "Weight is pushed to the front and the sides are faded, so the curl does all the work. Diffuse on low, then do not touch it.",
    hair: ["Curly"], faces: ["Oblong", "Diamond", "Heart", "Oval"], maintenance: "Medium", upkeep: "Every 4 weeks", minutes: 6, beards: ["stubble", "goatee"], ask: "Leave length in the fringe, mid fade, no thinning scissors.", service: "skin-fade", adjustable: true,
    cut: { gloss: 0.55, top: { ...coil(0.72, 0.13, 15), lift: 0.6, follow: 0.2, grav: 0.05, clump: 0.85, mess: 0.4 }, side: short(0.14), topLine: 2.9, topSoft: 0.35, front: { len: 1.35, lift: 0.42 }, fade: { lo: 1.2, hi: 2.7 } } },
  { slug: "afro", name: "Afro", collection: "Curly", line: "Full, round and sculpted.",
    description: "Picked out and shaped by hand into an even sphere. The cut is all about symmetry, so we check it from every angle.",
    hair: ["Coily", "Curly"], faces: ["Oval", "Square", "Diamond", "Oblong"], maintenance: "Medium", upkeep: "Every 4 weeks", minutes: 8, beards: ["short", "full"], ask: "Shape up the afro, line the front, keep the size.", service: "classic-haircut", adjustable: true,
    cut: { gloss: 0.5, top: { ...coil(1.05, 0.05, 13), lift: 1, clump: 0.25, mess: 0.25 }, side: { ...coil(0.85, 0.05, 12), lift: 1, clump: 0.25, mess: 0.25 }, topLine: 2.4, topSoft: 0.9 } },
  { slug: "short-curls", name: "Short curls", collection: "Curly", line: "Tight, even and easy to live with.",
    description: "An inch and a bit all over with a soft taper. The curl still shows, and a leave-in conditioner is the whole routine.",
    hair: ["Curly", "Coily"], faces: ["Oval", "Square", "Heart", "Round", "Diamond"], maintenance: "Low", upkeep: "Every 4 weeks", minutes: 2, beards: ["stubble", "short", "full"], ask: "Short curls, even length on top, low taper.", service: "classic-haircut", adjustable: true,
    cut: { gloss: 0.5, top: coil(0.46, 0.055, 13), side: { ...coil(0.22, 0.03, 9), lift: 0.6 }, fade: { lo: 0.4, hi: 1.9 } } },
];

export const styleBySlug = (slug: string) => STYLES.find((s) => s.slug === slug);
export const styleImage = (slug: string, view: "front" | "side" | "back" = "front") => `/looks/${slug}-${view}.webp`;
