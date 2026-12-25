export type Spot = { id: string; name: string; at: [number, number, number]; stop: number; text: string; href: string; link: string };
/** stop is how far along the camera path the object is best seen. */
export const HOTSPOTS: Spot[] = [
  { id: "chair", name: "Chair", at: [0, 1.02, 0.15], stop: 0.2, text: "Full recline, heated headrest, and a hydraulic base that never drifts mid-shave.", href: "/book", link: "Reserve it" },
  { id: "scissors", name: "Scissors", at: [0.34, 1.0, -1.48], stop: 0.5, text: "Japanese steel, sharpened every four weeks. Most of a classic cut is done with these and a comb.", href: "/services", link: "See the classic haircut" },
  { id: "clippers", name: "Clippers", at: [0.88, 1.05, -1.5], stop: 0.47, text: "Zero-gapped for skin fades. Five guards and a foil take you from bare to blended.", href: "/hairstyles?collection=Fade", link: "Look at the fades" },
  { id: "brush", name: "Shaving brush", at: [1.3, 1.17, -1.6], stop: 0.44, text: "For the hot lather at the back of the neck. It is included with every haircut.", href: "/services", link: "What is included" },
  { id: "dryer", name: "Dryer", at: [-0.62, 1.22, -1.5], stop: 0.62, text: "Low heat, narrow nozzle. We will show you the angle that makes a quiff stay up.", href: "/hairstyles/quiff", link: "See the quiff" },
  { id: "shelf", name: "Products", at: [-1.4, 1.68, -1.68], stop: 0.75, text: "Everything on this shelf is used in the chair first. Take home whatever worked.", href: "/shop", link: "Open the shop" },
  { id: "mirror", name: "Mirror", at: [0, 2.05, -1.8], stop: 0.98, text: "Lit from the frame so there are no shadows on your face. You can see the look before you sit down, too.", href: "/studio", link: "Try it in the studio" },
  { id: "pole", name: "Pole", at: [-2.5, 1.9, -1.2], stop: 0.84, text: "If it is turning, we are open.", href: "/#visit", link: "Hours and address" },
];
