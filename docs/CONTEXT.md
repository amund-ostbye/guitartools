# Kontekstpakke — GuitarTools

En agent skal laste dette ved starten av en sesjon, sammen med:

1. `README.md` i repo-roten (funksjonsoversikt, oppsett, kommandoer)
2. `docs/decisions/` — spesielt ADR-er med status `accepted` som ikke er `superseded`
3. Plane-prosjektet «GuitarTools» — Backlog / Ready / In Progress (oppgaver med label `ai-forslag` er IKKE bekreftet ennå)
4. Åpne PR-er på GitHub (`gh pr list`)

## Prosjektidé

Interaktivt gripebrett for å lære improvisasjon: velg akkord eller akkordprogresjon
(kan hentes fra Ultimate Guitar via URL), se triaden over hele halsen, og spill av
progresjonen med klikk/strum/drone/sustain. Musikklogikk via Tonal, lyd via Tone.js.

## Konvensjoner

- Stack: Next.js (App Router) + TypeScript. Kommandoer i README (`npm run dev` / `build` / `lint`).
- Beslutninger dokumenteres som ADR i `docs/decisions/` (se `ADR-template.md`).
- Ikke rediger `AGENTS.md` manuelt — den vedlikeholdes automatisk av `next dev`.
- Viktig kunnskap skrives til `docs/` — aldri kun i en chat.
