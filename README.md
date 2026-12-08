# GuitarTools

Interaktivt gripebrett for å lære improvisasjon: velg akkord eller akkordprogresjon
(f.eks. hentet fra Ultimate Guitar via URL), se triaden over hele halsen, og spill
med klikk / strum / drone / sustain (Tone.js).

## Funksjoner

- **Velg akkord** — skriv inn akkordnavn (f.eks. `D`, `Bm`, `F#maj7`) eller klikk på
  hurtigakkordene; klikk på en hurtigakkord legger den også til i progresjonen
- **Progresjonsspiller** — spill av en akkordprogresjon med tempo, taktart, swing,
  klikk (metronom), strummemønstre, dronelyd og sustain; den aktive akkorden
  utheves og styrer halsen under avspilling
- **Kvinthjulet** — klikk for å legge akkorder til i progresjonen, eller velg toneart
- **Analyse** — toneart, romertall og felles skalaer for progresjonen
- **Hent akkorder fra Ultimate Guitar** — lim inn en tab-URL
- **Gripebrett** — triaden markert over hele halsen, klikk på en prikk for å høre noten

## Oppsett

```bash
npm install
npm run dev     # http://localhost:3000
```

## Kommandoer

```bash
npm run build   # produksjonsbygg
npm run start   # kjør produksjonsbygget
npm run lint    # eslint
```

Bygget med [Next.js](https://nextjs.org), [Tonal](https://github.com/tonaljs/tonal) og
[Tone.js](https://tonejs.github.io/).
