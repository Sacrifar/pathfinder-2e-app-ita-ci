# sf2-sorcerer-slug: report

**Esito**: `sorcererSimpleFeats.ts` ricondotto ai dati reali. Dei 83 letterali sconosciuti, 81 stavano in rilevatori (80 + il segnaposto `unknown-id`) per talenti che nei dati Remaster non esistono e che nessuno chiamava: tolti. Ne restano 2 in KNOWN (badge di SorcererModal).

**Indagine** (elenco slug da `audit-out/featSlugUnknown.json`, confronto con `src/data/pf2e/feats` per slug e per parole del nome):
- I talenti reali dello Stregone sono 49 (`feats/class/sorcerer`); il file ne rilevava quasi nessuno: gli slug erano inventati o pre-Remaster (Imperial, Shadow, Genie, Fey… bloodline, «volatile-conduit», «spell-study»…). Nessuna corrispondenza chiara per nome/concetto, quindi nessun rimappaggio «a intuito».
- Chiamati fuori dal file solo: `hasArcaneSchoolSpell`, `hasFamiliarSpell`, `hasWildMagic` (badge in SorcererModal), `hasReachSpell` (test), `hasCantripExpansion` (spellListData), `hasBloodlineFocus` (RestModal, test). Tutti gli altri erano codice morto.
- `arcane-school-spell` esiste (Wizard Dedication, livello 4): quindi il rilevatore è giusto; l'unico slug garbage era `unknown-id` (tolto).
- Signature Spell Expansion, Crossblooded, evoluzioni e Blood Magic hanno già moduli propri (spellHeightening, sorcererCrossblood, sorcererEvolutions…): nessun rilevatore nuovo.

**File cambiati**
- `src/utils/sorcererSimpleFeats.ts`: 7 rilevatori (arcane-school-spell, familiar-spell, wild-magic, reach-spell, arcane-evolution, cantrip-expansion, bloodline-focus) tutti su `characterHasEffectiveFeatId` / `featIdMatches` (slug e _id). `hasBloodlineFocus` tiene il vecchio vincolo «senza level conta da 12».
- `src/utils/sorcererSimpleFeats.featId.test.ts` (nuovo, modello monk): slug e _id dai dati → true; senza/altro → false; sopra livello → false; lista dei 2 slug fuori dai dati.
- `src/audit/featSlugUnknown.known.ts`: riga sorcerer 83 → 2 con motivo. `src/audit/featSlugOnly.known.ts`: tolta la riga sorcerer (4 → 0).

**Effetti**: nessun rilevatore è passato da sempre-falso a vero, quindi nessun numero della scheda cambia (nessun test d'effetto necessario). I due badge (Familiar Spell, Wild Magic) restano sempre spenti: decisione al coordinatore (toglierli da SorcererModal o lasciarli).

**Comandi**: vitest sorcerer* (6 file), classSimpleFeats.activeFeats.b, importCycles, rawFeatsReads.audit, test nuovo: verdi; audit completo (`vitest.audit.config.ts`): 22 file / 134 test verdi; `tsc -b` 0 errori; eslint pulito.

**Non verificato**: suite completa, browser (SorcererModal non toccato). Il test nuovo non è «rosso prima» in senso stretto: sul vecchio file fallisce il controllo del conteggio (83 rilevatori, slug fuori dai dati) e non il ramo _id.

## Seguito (decisione del coordinatore): badge Familiar Spell e Wild Magic tolti
- `SorcererModal.tsx`: tolti i due badge, le due costanti e gli import; resta il solo badge Arcane School Spell. `sorcererSimpleFeats.ts`: tolti `hasFamiliarSpell` e `hasWildMagic` (restano 5 rilevatori). Test: lista slug fuori dai dati ora vuota, 5 rilevatori. `featSlugUnknown.known.ts`: tolta la riga sorcerer (file pulito).
- i18n: nessuna chiave usata solo da quei badge (i nomi passano da `useLocalizedFeatName`). CSS: nessuno toccato; `feat-badge`/`feat-grid`/`feat-category` sono classi generiche, ancora usate dal badge rimasto e da altri modali: nessuna classe diventa inutile.
- Nota: i badge non sparivano «mai»: comparivano con stile `missing` (sempre spenti). SorcererModal non ha test propri.
- Verifiche: vitest (featId sorcerer, sorcererGaps, classSimpleFeats.activeFeats.b, importCycles, rawFeatsReads.audit) 40 test verdi; audit completo 22 file/134 verdi; tsc -b 0 errori; eslint pulito.

Lezione nuova: nessuna.
