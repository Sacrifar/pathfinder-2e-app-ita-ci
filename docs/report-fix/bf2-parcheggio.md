# BF2: parcheggio residuo (B335, B336, B337)

Esito per bug:

- **B336 corretto.** `parkRestrictedUses` (`src/utils/dormantSlots.ts`) usa la chiave `source:rank` quando una fonte ha più di una voce nella stessa lista (prima o dopo il ricalcolo) o quando il parcheggio salvato contiene già chiavi `source:rank`. Le fonti con una sola voce (Fonte Divina, evoluzioni, Oracolo...) tengono la chiave semplice `source`: il loro rango cambia col livello, e i salvataggi vecchi restano validi. Una chiave semplice vecchia di una fonte multi-rango si legge come prima (prima voce della fonte) e al riscrivere viene migrata a `source:rank`. `psychicAmps.ts` NON modificato: `getConsciousSpecializationSlots` cerca già per `source` + `rank`, il difetto stava solo nel parcheggio.
- **B337 corretto.** In `initializeSpellcastingForClass` (`src/utils/spellcastingInitializer.ts`) il blocco di un non incantatore resta se contiene `dormantSlotsUsed` o `dormantRestrictedUsed` non vuoti.
- **B335 NON riprodotto, nessuna modifica al codice.** Scenario provato: Campione con PF parcheggiati (60/68 a L6 → L1, `dormantCurrent` 60), Prosciugato 2 preso a L1, risalita a L6. PF correnti = massimo ridotto (56), mai sopra; `dormantCurrent` 60 resta; tolto Prosciugato tornano 60 (quanto si aveva prima, mai di più) e il parcheggio sparisce. Lo stesso scenario senza parcheggio dà 68 (corrente piena segue il massimo), quindi il comportamento parcheggiato non è più generoso. Ho provato anche una variante (parcheggio limitato al massimo prima di Prosciugato) ma contraddice il comportamento esistente dei PF pieni, quindi l'ho scartata. Se il revisore aveva in mente uno scenario diverso, serve il dettaglio. Il test caratterizza il comportamento attuale.

File: `src/utils/dormantSlots.ts`, `src/utils/spellcastingInitializer.ts`, nuovo `src/utils/bf2Parcheggio.test.ts` (7 test: B335 x2, B336 x4, B337 x2), questo report. Nessun file fuori ambito.

Comandi: `npx vitest run` su bf2Parcheggio, dormantSlots, classSpells, psychicAmps (62 test verdi); `npx tsc -b` pulito; eslint sui file toccati pulito; `npm run check:delegato -- --base lavoro/seguiti-registro` (vedi esito nel messaggio al coordinatore).

NON verificato: suite completa; il caso Psichico reale (Conscious Spell Specialization) con scesa/risalita di livello end-to-end, coperto solo dal test sulla funzione pura; la variante di salvataggio vecchio con chiave semplice e più ranghi parcheggiati è approssimata alla prima voce (come prima).

Da ricontrollare nel browser: nessuno (logica di stato coperta dai test).
