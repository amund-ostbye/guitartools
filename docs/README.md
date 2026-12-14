# Prosjektminne — GuitarTools

Denne mappen er prosjektets kanoniske minne i git. All viktig prosjektkunnskap skal bo her — aldri kun i en AI-samtale.

## Struktur

- `decisions/` — ADR-er (Architecture Decision Records). Status: `proposed` | `accepted` | `superseded`.
- `meetings/` — rå møtenotater og transkripsjoner (ikke kuratert).
- `notes/` — frittstående notater og avklaringer.
- `CONTEXT.md` — kontekstpakke en agent laster ved starten av en sesjon.

## Livssyklus: forslag → bekreftet → implementert

- **Oppgaver** ligger i Plane. AI-genererte forslag ligger i Backlog med label **`ai-forslag`**. Et menneske bekrefter ved å fjerne labelen og flytte oppgaven til Ready. *Implementert* utledes automatisk: status Done + en merget PR linket til oppgaven. Det vedlikeholdes aldri manuelt.
- **Beslutninger** ligger her som ADR-er. AI kan opprette `proposed`; kun et menneske setter `accepted`. `superseded` peker på ADR-en som erstatter den.

## Hovedregel

Ingenting viktig skal kun eksistere i en chat. Hvis en agent lærer noe som bør beholdes, skrives det hit (eller inn i Plane).
