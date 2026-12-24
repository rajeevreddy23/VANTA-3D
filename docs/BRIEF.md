# VANTA Barber Studio: the owner's brief (condensed, complete)
Premium futuristic barber brand site, NOT a salon template. Obsidian black, metallic silver, champagne gold, charcoal, subtle warm light, cinematic, large type. Real, responsive, functional app.
1. Intro: dark -> metallic barber pole -> light travels along it -> VANTA logo reveal -> scissors open/close -> camera reveals studio -> headline "YOUR HAIR. YOUR IDENTITY." / "Precision grooming. Individual expression. Unmatched style." Buttons EXPLORE HAIRSTYLES, BOOK YOUR EXPERIENCE. Skip Intro. Quick.
2. 3D hero: realistic male head (GLB), rotate by mouse/touch, zoom, parallax, change light direction, switch hairstyles with smooth morph.
3. Hairstyle explorer. FADE low/mid/high/skin/drop/burst/taper; CLASSIC side part, slick back, pompadour, ivy league, crew cut; MODERN textured crop, french crop, messy fringe, quiff, modern mullet; LONG man bun, shoulder length, layered, curtains, wavy flow; CURLY curly taper, curly fringe, afro, short curls. Each: large preview, name, description, hair type, face shape, maintenance, styling time, related beards. Animated carousel, immersive detail view per style.
4. Transformation studio (THE hero feature): upload photo, sample models, choose style, colour, length, compare, save, download, before/after slider. Provider-independent AI layer, consent, progress, delete uploads, never fake an AI result. Working demo.
5. Face-shape guide: oval round square diamond heart oblong + hair texture -> cuts, styles, beards, advice.
6. 3D barber studio scene, scroll-driven camera: chair, mirror, tools, scissors, clippers, brushes, dryers, products, pole. Clickable hotspots with info panels. Not heavy.
7. Services x10: classic haircut, skin fade, beard styling, haircut+beard, wash, spa, colouring, premium package, wedding, kids. Photo, description, duration, USD price, Book Now, hover reveal / tap on mobile.
8. Scroll: image reveals, text masks, parallax, horizontal gallery, magnetic buttons, underlines, stagger, progress bar, dark/light section changes. GSAP ScrollTrigger, Framer Motion, Lenis.
9. Barbers: portrait, specialty, experience, bio, portfolio, ratings, slots, hover gallery, individual pages.
10. Booking: service, barber, date, time, details, confirm. DB availability, reference no., email when configured, cancel/reschedule, history. No double booking (server-side).
11. Customers: signup, login, profile, saved styles, favourite barber, bookings, saved previews, loyalty points, offers.
12. Gallery: masonry, fades/beards/classic/modern/before-after/videos, fullscreen viewer.
13. Shop: wax clay pomade beard oil shampoo conditioner spray kits; details, image gallery, cart, wishlist, qty, checkout, order history. USD, Stripe test mode. No fake payment success.
14. Admin (protected; admin and barber roles): appointments, barbers, services, pricing, availability, customers, products, inventory, gallery upload, offers, sales analytics, feedback.
15. Footer: logo, social, address, hours, contact, booking shortcut, newsletter, map, animated pole/scissors.
Stack: Next.js, TypeScript, Tailwind, React Three Fiber, Three, Framer Motion, GSAP, Lenis, Zustand; Supabase/Postgres/Auth/Storage; Stripe test.
Mobile: own experience, light 3D, swipe, reduced motion, 2D fallback without WebGL.
Quality: every button works, forms validate, loading/error states, no broken images, no lorem ipsum, no horizontal overflow, no console errors. Licensed or original assets only.
