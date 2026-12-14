---
id: ADR-0001
title: Musikklogikk og lyd håndteres client-side med Tonal og Tone.js
status: accepted
date: 2026-12-14
decided_by: amund
---

# ADR-0001: Musikklogikk og lyd client-side med Tonal og Tone.js

## Kontekst
GuitarTools er et interaktivt gripebrett. Vi trengte akkord-/skala-analyse (hvilken toneart,
romertall, hvilke skalaer som passer) og lydavspilling (klikk, strum, drone) uten noen
server-komponent for selve musikken.

## Beslutning
All musikklogikk ligger i `src/lib/music.ts` (Tonal) og all lyd i `src/lib/sound.ts`
(Tone.js), kjørt utelukkende i nettleseren. Ingen brukerdata eller musikkanalyse går
til server. Eneste server-rute er `src/app/api/tab/` som henter og parser Ultimate
Guitar-tab.

## Konsekvenser
- Positivt: appen fungerer offline etter første load, ingen kostnad for musikktunge kall,
  enkel hosting (statisk + én API-rute).
- Negativt: tyngre førstegangs-load (Tonal/Tone.js i bundle); komplekse analyser må
  fortsatt være raske nok client-side.

## Alternativer som ble vurdert
- Server-side musikkmotor — forkastet: unødvendig kompleksitet og latency for et
  client-side verktøy.
- Egen akkorddatabase — forkastet: Tonal dekker behovet og er godt vedlikeholdt.
