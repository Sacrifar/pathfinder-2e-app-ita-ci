# Fix QA n243c: i tre fuori lista bassi

Branch `claude/fix-qa-n243c` da `origin/lavoro/migliorie-6` (b2bb1e979). Fonte: `docs/report/qa-n243c.md` sul branch `claude/qa-n243`, sezione «Fuori lista n243c».

PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/522

## FL1 Spada Canora: nome e testo coincidono

- `src/data/i18n/equipment.it.json`, descrizione di Singing Sword (`OKAR7GIyJac8dmsi`):
  - «spada canterina» → «spada canora» in tutte e sei le occorrenze. Il titolo era già «Spada Canora».
  - L'attivazione «Inno di Incoraggiamento» → «Inno di Raccolta».
- Fonte: nella description inglese completa del JSON l'attivazione è «Activate—Rallying Anthem» e l'effetto lancia `@UUID[…Item.Rallying Anthem]`. L'incantesimo vero si chiama «Inno di Raccolta» (`spells.it.json:1217`, `translations.ts:923`). Ora attivazione ed effetto hanno lo stesso nome, e le altre due attivazioni erano già coerenti: Inno Coraggioso e Controesibizione.
- Nel resto dei testi «canterina/canterino» restano solo su oggetti diversi: il Pennello del Canterino (Songbird's Brush) e la «rana canterina di Coldforge». Non li ho toccati.
- Glossario: riga nuova per Singing Sword e il nome dell'attivazione. La riga di Controesibizione ora dice «Spada Canora».

## FL2 Esperto di Armi da Esibizione

- `src/data/i18n/feats.it.json:2510`: Performance Weapon Expert = «Esperto di Armi da Esibizione», prima «Esperto di Armi da Intrattenere». Segue la convenzione per cui Performance nei nomi dei talenti si rende «Esibizione».
- Rimandi: grep di «Armi da Intrattenere» su `src` e `docs`, nessun'altra occorrenza. Il talento non ha descrizione italiana e nessun prerequisito lo cita. In `docs/audit/archetype-provocator.*` compare solo il nome inglese.
- Glossario: aggiunta alla riga «… Performance = Esibizione …».

## FL3 Veggente delle Paludi Boggard Élite: livello 3 (nessun fix, è il dato Foundry)

- Dato Foundry, letto senza modifiche (`src/data/pf2e/pfs-season-1-bestiary/1-20/`):

  | Creatura | Livello | CA | PF | Percezione | Tempra | Attacchi |
  | --- | --- | --- | --- | --- | --- | --- |
  | `boggard-swampseer-pfs-1-24.json` | 3 | 18 | 40 | +11 | +9 | +10 |
  | `elite-boggard-swampseer-pfs-1-24-animal-staff.json` | **3** | 18 | 50 | +11 | +9 | +10 |
  | `elite-boggard-swampseer-pfs-1-24-staff.json` | **3** | 18 | 50 | +11 | +9 | +10 |

- Le due «Elite» sono creature a sé dello scenario PFS 1-20 *The Lost Legend*, non l'aggiustamento Élite delle regole. Quello darebbe +1 livello e +2 a CA, attacchi, TS e Percezione. Qui cambiano solo i PF (+10).
- Codice: `scripts/generate-creature-index.mjs:178` copia `details.level.value` nella riga dell'indice. Nell'indice generato le due righe hanno livello 3 come nel JSON. L'app non compone queste varianti: il prefisso «Élite» viene solo dalla traduzione del nome inglese. L'aggiustamento Élite dell'app (`applyAdjustment`) si applica solo al tasto «Élite» e alza il livello.
- Esito: nessun fix e nessun test, perché l'app mostra fedelmente il dato originale.

## Comandi

- `node -e JSON.parse(...)` su `equipment.it.json` e `feats.it.json`: JSON valido.
- `npm run test:guardie -- --skip-audit`: vedi «Esito delle guardie» sotto.
- Non lanciati (vanno in CI o al coordinatore): `tsc -b`, la suite completa, `test:isolated`, l'audit degli effetti, la build. Cambiano solo testi JSON e documenti, nessun codice.

## Esito delle guardie

`npm run test:guardie -- --skip-audit`: tutto verde in 219 s (principale 72 file, 4327 test passati e 30 saltati; isolati 1 file, 2 test).

## Non verificato

- Il controllo nel browser: le ricette sono qui sotto.

## Da ricontrollare nel browser (ricette)

1. **Spada Canora**, 1440 e 375, IT:
   - Passi: Sfoglia → Equipaggiamento, cerca «Spada Canora» e apri il dettaglio.
   - Atteso: il testo dice «Una *spada canora* è una spada lunga +1 colpo potente…». «Canterina» non compare. Le tre attivazioni sono «Inno Coraggioso», «Inno di Raccolta» e «Controesibizione», e ogni «Effetto» dice «La *spada canora* lancia» lo stesso incantesimo dell'attivazione: Inno Coraggioso, Inno di Raccolta, Controesibizione.
   - In EN: «Singing Sword», «Activate—Rallying Anthem».
2. **Esperto di Armi da Esibizione**, IT:
   - Passi: Sfoglia → Talenti, cerca «Esibizione».
   - Atteso: compare «Esperto di Armi da Esibizione» (livello 16, Provocatore). Cercando «Armi da Intrattenere» non esce niente.
   - In EN: «Performance Weapon Expert».
3. **Veggente Boggard Élite** (nessuna modifica, solo conferma):
   - Passi: GM → Archivio, cerca «veggente delle paludi».
   - Atteso: le due righe «Élite (PFS 1-24, …)» sono di livello 3 con 50 PF, mentre il base PFS 1-24 è di livello 3 con 40 PF, come nel dato Foundry.
