# Brief: chiusura buff e debuff (2026-11-13, utente: "Sistema le ultime cose")

Coordinatore: "Coordinamento progetto illimitato", id `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`: report e domande solo a questo id.
Tipo: implementazione. Regole comuni: `docs/DELEGA.md` (leggilo per intero), poi `docs/LEZIONI-AGENTI.md`.
Decisioni già prese: regole PF2e per buff e debuff ovunque (stesso tipo non cumulativo; i bonus ai danni valgono su ogni tiro per i danni, mai sulle cure). Per le regole: manuali in `C:\Users\sacri\Desktop\Pathfinder_RPG\Pathfinder\Manuali txt` (grep + lettura parziale) e le `description` dei JSON delle condizioni (`src/data/pf2e/conditions/`).
Worktree: dedicato (base `fix/buff-chiusura`); `npm install` all'inizio; alla fine `npm run check:delegato -- --base fix/buff-chiusura --allow "<i tuoi glob>"`. Puoi committare sul tuo branch, niente push.
Baseline: main `caf3079e`, verifiche integrate verdi (tsc 0, lint 0 errori, suite verde).
Lista dei passi (`update_plan`) aggiornata a ogni passo. Budget in esaurimento → salva il report e manda SUBITO un messaggio al coordinatore.

## Lotto F1: condizioni (report `docs/report-fix/buff-chiusura-F1.md`)
File modificabili: `src/utils/conditionModifiers*.ts`, il file che calcola `dyingMax` (cerca `dyingMax` in `src/utils/`, es. le statistiche dei talenti generali) e il suo test, i componenti delle condizioni che leggono `dyingMax`/`gainedConditionValue` (solo per il limite del "+"). Esclusi: `GlobalDiceDisplay*`, `ImpulsePanel*`, `src/i18n/*` salvo stringa nuova indispensabile (chiedi prima).
1. **Condannato (Doomed)**: la regola riduce il valore massimo di Morente del valore di Condannato. Oggi `dyingMax` lo ignora. Applicalo ovunque si usi `dyingMax` (valore iniziale di Morente, "+" disabilitato al massimo, Ferito massimo derivato), senza scendere sotto 1.
   Prova attesa: `dyingMax` base 4, Condannato 1 → 3; Diehard (5) + Condannato 2 → 3; `gainedConditionValue` con Ferito 2 + Condannato 1 → Morente 3 (non 4). Test di componente o di funzione: "+" di Morente disabilitato a 3 con Condannato 1.
2. **"+" su Morente e Ferito**: verifica con la regola se aumentare Morente già presente (es. prova di recupero fallita) deve aggiungere Ferito. Atteso dalla regola: Ferito si somma solo quando *ottieni* Morente, non quando aumenta. Se il codice è già così, aggiungi solo il test che lo fissa; se no, correggi.
   Prova attesa: Morente 1 + Ferito 1, "+" → Morente 2 (non 3).
3. **`restoreHitPoints` con `find`**: con Morente presente due volte (slug `dying` e Foundry `_id`) ne toglie uno solo. Togli tutte le voci di Morente (e di Privo di sensi, come già fa), Ferito +1 una sola volta.
   Prova attesa: condizioni `[dying(slug) 2, dying(_id) 2]`, PF 0 → 5: nessun Morente, Ferito 1.

## Lotto F2: dadi e impulsi (report `docs/report-fix/buff-chiusura-F2.md`)
File modificabili: `src/components/**/GlobalDiceDisplay*`, `src/components/**/ImpulsePanel*`, `src/utils/impulse*`, il CSS del pannello impulsi (vedi `docs/CSS-MAPPA.md` prima), piccoli inserimenti in `src/i18n/en.ts`/`it.ts`. Esclusi: `conditionModifiers*`.
1. **Inno Coraggioso su danno iniziale + persistente** (`GlobalDiceDisplay.tsx` intorno a 491): il +1 di stato va solo sulla parte iniziale, mai sul persistente. Oggi il QA vede un solo +1 nel totale ma non su quale parte. Fissalo con un test (e correggi se serve).
   Prova attesa: impulso con `9d10` iniziale + `7d4` persistente e Inno armato → formula iniziale `9d10+1`, persistente `7d4` senza +1.
2. **Bottoni delle cure degli impulsi** etichettati "Danno"/"Critico": una cura non ha critico; il bottone della cura deve dire "Cura" (stringa già esistente, riusala: niente terminologia nuova) e non avere il bottone critico. Esempio: Pizzico d'Erbe (`dash-of-herbs`), Balsamo dell'Oceano (`oceans-balm`).
   Prova attesa: test di componente o della funzione che costruisce i bottoni: per un tiro di cura c'è un solo bottone con etichetta della chiave "Cura".
3. **Bottone "Danno al mantenimento"** tagliato a destra a 1440 (larghezza 85 px) e parola spezzata a 375: il testo deve stare intero (a capo tra parole, non dentro la parola). Inferno di 1.000.000 Aghi (`hell-of-1-000-000-needles`) a L18. Niente `!important`, niente `style={{}}`. Va in "Da ricontrollare nel browser" con le due larghezze.

Fatto = punti del proprio lotto chiusi con i test della prova attesa verdi, `tsc -b` pulito, `check:delegato` verde, report scritto (con la frase della regola o della `description` per ogni punto di regola, e la sezione "Da ricontrollare nel browser"), commit sul proprio branch, messaggio al coordinatore con hash del commit.
