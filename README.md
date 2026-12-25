# VANTA Barber Studio

A barber studio website with live 3D: 26 haircuts that morph into each other on a real head scan, a studio for trying them on (with your own photo if you like), booking, accounts, a shop and an admin area.

Next.js 16, React 19, TypeScript, Tailwind 4, Three.js and Postgres.

## Run it

You need Node 22.18 or newer. No other service is needed.

```bash
npm install
npm run dev        # http://localhost:3000
```

The first request creates a local database in `.data/` and fills it with the menu, four sample barbers, products and a few reviews marked as samples. Delete `.data/` to start again.

To open `/admin`, copy `.env.example` to `.env.local` and set `ADMIN_EMAIL` and `ADMIN_PASSWORD` **before the first start**. That login is created with the database.

| Command | What it does |
| --- | --- |
| `npm run typecheck` | Checks the types |
| `npm test` | Server tests: double booking, permissions, points, products, private previews |
| `npm run build`, `npm start` | Production build. Over plain `http://` set `INSECURE_COOKIES=1`, or logins do not stick |
| `npm run e2e` | Clicks through the running site in Chromium. Add `-- --phone` for 375 px, or `-- booking,shop` for some flows. The top of `scripts/e2e.mjs` shows the setup |
| `npm run looks` | Renders every still in `public/` again (about five minutes). Only needed after changing hair, props or styles |

## Before you launch

Replace what is in **`src/data/studio.ts`**. It is all placeholder:

- address, map search, phone and email
- social links
- the opening hours shown in the footer (bookable hours are set per barber in Admin, Availability)
- cancellation notice, points per dollar, shipping price and free shipping limit
- time zone

Then, in `/admin`, replace the sample barbers, services, prices, products and gallery. Read `src/app/privacy/page.tsx` and make sure it is true for your business.

## Optional keys

Everything below is off until its key is set, and the site says so instead of pretending. Set them in `.env.local`, or in your host's settings. Never commit them.

| Key | Turns on | Without it |
| --- | --- | --- |
| `DATABASE_URL` | Hosted Postgres, such as Supabase. No sample reviews are added there | A local database file, which is not suitable for hosting |
| `DATABASE_SSL_STRICT=1` | Insists on a verified database certificate | Encrypted, not verified |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first owner login | No admin |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Passwords handled by Supabase Auth | Passwords hashed in your own database |
| `RESEND_API_KEY`, `MAIL_FROM` | Booking emails | The booking page says no email was sent |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Checkout, **test mode only**: keys must start with `sk_test_` | The pay button is off |
| `AI_PREVIEW_URL`, `AI_PREVIEW_KEY`, `AI_PREVIEW_NAME` | AI photo previews, through any service that follows the small contract in `src/server/ai.ts` | The panel says it is not set up. The 3D photo tool still works |
| `SITE_URL` | Correct links in emails, sharing, the sitemap and Stripe | `http://localhost:3000` |

## Deploy

Any host that runs Node works. On Vercel:

1. Create a Postgres database and copy its connection string. For Supabase, use the pooled one.
2. Import the repository and set `DATABASE_URL`, `SITE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`, plus any optional keys.
3. Deploy and open the site once. The tables and the starting menu are created on the first request.
4. Log in at `/admin`, then remove `ADMIN_PASSWORD` from the settings.
5. For Stripe, add a webhook to `https://your-site/api/stripe` for `checkout.session.completed` and `checkout.session.expired`, and set its signing secret.

Real payments are blocked on purpose. Before allowing live keys, change the `sk_test_` check in `src/server/shop.ts` and place a full test order first.

## Good to know

- **Photos.** In the 3D photo tool a photo stays in the browser unless its owner saves a preview to their account. The AI panel, if you set it up, asks first and sends the photo to your provider.
- **Where things are.** Haircuts are in `src/data/styles.ts`, the hair engine in `src/three/hair.ts`, the room in `src/three/Room.tsx`, and the server in `src/server`.
- **Not tested here.** Stripe, Resend, Supabase, hosted Postgres and an AI provider need keys, so try each one before relying on it.

## Credits

Head model: "Infinite, 3D Head Scan" by Lee Perry-Smith, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Keep this credit and the one on `/credits`. See [CREDITS.md](CREDITS.md).
