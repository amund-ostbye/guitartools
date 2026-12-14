---
id: ADR-0002
title: Progresjoner og innstillinger lagres i localStorage (ikke på server)
status: proposed   # proposed | accepted | superseded (av ADR-YYYY)
date: 2026-12-14
decided_by: (venter på menneske — AI har foreslått)
---

# ADR-0002: Progresjoner og innstillinger lagres i localStorage (ikke på server)

## Kontekst
GuitarTools er en client-side app (se ADR-0001). I dag ligger aktiv akkordprogresjon og
brukerinnstillinger kun i minnet, så en refresh nullstiller alt. Brukerne mister arbeidet
sitt. Vi må bestemme hvor progresjoner og innstillinger skal persisteres. Dette dokumentet
er et FORSLAG fra en agent — et menneske må sette status til `accepted` før det er besluttet.

## Beslutning
Aktiv progresjon (akkordsekvens) og brukerinnstillinger (f.eks. klikk/strum/drone/sustain,
tempo, valgt strengsett) lagres lokalt i nettleseren via `localStorage`. Ingen
progresjons- eller innstillingsdata sendes til eller lagres på server. Server brukes kun
til det som allerede er vedtatt i ADR-0001: henting/parsing av Ultimate Guitar-tab via
`src/app/api/tab/`.

## Konsekvenser
- Positivt: progresjon og innstillinger overlever refresh og reload; appen fungerer helt
  offline; null ekstra server-kostnad, lagring eller database; ingen autentisering nødvendig
  for egne data; enkel implementasjon (ren client-side, i tråd med ADR-0001).
- Negativt: data ligger kun på én enhet/nettleser (ikke synkronisert mellom enheter);
  slettes hvis brukeren tømmer nettleserdata; localStorage har begrenset størrelse
  (~5 MB per origin, mer enn nok for progresjoner); ingen backup hvis disken ryker.

## Alternativer som ble vurdert
- Server-lagring (konto + database) — forkastet foreløpig: krever autentisering,
  database og drift, og bryter med prinsippet i ADR-0001 om at appen er client-side;
  kan vurderes på nytt hvis synkronisering mellom enheter blir et behov.
- IndexedDB — vurdert, men unødvendig kompleksitet for små strukturerte data;
  localStorage dekker behovet.
- Kun sessionStorage / in-memory — forkastet: løser ikke problemet (refresh nullstiller).
- URL-parametere som eneste kilde — forkastet alene: uegnet for større innstillinger,
  men kan brukes i kombinasjon for delbare progresjoner.
