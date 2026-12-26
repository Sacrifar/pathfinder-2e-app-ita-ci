# Brief lotto C: Inno Coraggioso secondo le regole (2026-11-13)

Coordinatore: "Coordinamento progetto illimitato", id `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`: report e domande SOLO a questo id (SendMessage), anche appena il budget sta finendo.
Tipo: implementazione. Regole comuni: `docs/DELEGA.md` (leggilo per intero) e `docs/LEZIONI-AGENTI.md` (leggila prima, aggiornala alla fine).
Analisi: `docs/report-fix/analisi-buff.md`, casi 3, 4, 5 (leggi la decisione utente in cima: si seguono le regole per buff e debuff, i bonus ai danni valgono su ogni tiro per i danni).

## Regola (Courageous Anthem, leggi la description completa nel JSON Foundry)
Voi e gli alleati nell'emanazione: +1 di stato ai tiri per colpire, ai tiri per i danni e ai TS contro paura. Secondo la decisione utente il +1 ai danni vale su ogni tiro per i danni (Colpi, incantesimi, Esplosione e impulsi), con il cumulo di stato già implementato nei lotti A e B (vale il più alto: es. Esplosione a 2 azioni con Cos +4 → l'Inno non aggiunge nulla).
Nome italiano: **Inno Coraggioso** (come `src/data/translations.ts`). Correggi anche `sourceIt: 'Inno del Coraggio …'` in `bardComposition.ts`.

## Punti
1. Casi 4 + 5: una sola voce "Inno Coraggioso" per gli alleati (non bardi) nella libreria effetti o nei preset del `BuffBrowser`, con le tre parti: attacco +1 stato, danni +1 stato, TS contro paura +1 stato come modificatore opzionale sul tiro (condizione "contro effetti di paura"). Togli i due preset legacy "Ispirare coraggio" (nome pre-Remaster, `BuffBrowser.tsx:31,33`) o sostituiscili con la voce nuova; i personaggi salvati con il vecchio preset non devono rompersi (verifica come sono salvati i buff attivi).
   Prova: Cinetista con Inno attivo → attacco d'impulso +1, danno Esplosione a 1 azione +1, a 2 azioni con Cos +4 → +4 (non +5); incantesimo con danno +1; Colpo +1/+1; TS: +1 disponibile solo come opzionale "contro paura", non sempre attivo.
2. Caso 3: per il Bardo, la spunta opzionale dell'Inno (`getCourageousAnthemModifiers`, oggi solo in `weaponOptionalModifiers.ts:112`) va offerta anche nel tiro d'attacco e di danno degli incantesimi e degli impulsi, più il TS contro paura opzionale; nel cumulo di stato vale il più alto (non sommare con altri bonus di stato già nel tiro).
   Prova: Bardo con Inno spuntato → attacco con incantesimo +1, danno incantesimo +1; con Eroismo attivo (stato +1 all'attacco) → attacco +1, non +2.

## File
Modificabili: `src/utils/bardComposition.ts`, `src/utils/weaponOptionalModifiers.ts`, `src/components/desktop/BuffBrowser.tsx`, `src/data/effect-library.json`, `src/components/desktop/SpellsPanel.tsx`, `src/components/desktop/ImpulsePanel.tsx`, `src/utils/spellRollModifiers.ts`, `src/utils/impulseRollModifiers.ts`, i file dei TS se servono per l'opzionale (dimmi quali prima di toccarli), i loro `*.test.ts`, `src/i18n/en.ts`/`it.ts` (piccoli inserimenti in parità). Esclusi: `src/utils/conditionModifiers.ts`, `src/utils/pf2e-math.ts`, `src/utils/classProficiency.ts`, JSON in `src/data/pf2e/`.
Worktree DEDICATO (base `fix/buff-debuff`); `npm install` all'inizio; commit sul tuo branch, niente push. Chiusura: `npm run check:delegato -- --base fix/buff-debuff --allow "<glob dei tuoi file>"` verde. Niente browser né dev server.
Lista dei passi (`update_plan`): piano completo al primo messaggio, avanzamento a ogni passo.
Report: `docs/report-fix/buff-C.md` nel tuo worktree (esito, frase della description implementata, file, comandi, non verificato, "Da ricontrollare nel browser" a 1440 e 375 px, decisioni richieste).
Fatto = test verdi con le prove sopra, `npx tsc -b` pulito, check:delegato verde, commit, report, SendMessage al coordinatore con il branch.
