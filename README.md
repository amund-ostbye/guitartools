This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## GuitarTools

Interaktivt gripebrett for å lære improvisasjon: velg akkord eller akkordprogresjon
(f.eks. hentet fra Ultimate Guitar via URL), se triaden over hele halsen, og spill
med klikk / strum / drone / sustain (Tone.js). YouTube-videoer kan embeddes, og
akkorder kan hentes fra videobeskrivelsen.

### Oppsett

```bash
npm install
npm run dev   # http://localhost:3000
```

Valgfritt: legg `YOUTUBE_API_KEY=<din-nøkkel>` i `.env.local` (se `.env.example`)
for å hente akkorder fra YouTube-videobeskrivelser via `/api/yt`. Restart dev-serveren
etter endring. Alt fungerer uten nøkkel også.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
