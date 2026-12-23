# Brief lotti A e B: buff e debuff secondo le regole (2026-11-13)

Coordinatore: "Coordinamento progetto illimitato", id `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`: report e domande SOLO a questo id (SendMessage), anche appena il budget sta finendo.
Tipo: implementazione. Regole comuni: `docs/DELEGA.md` (leggilo per intero) e `docs/LEZIONI-AGENTI.md` (leggila prima, aggiornala alla fine).
Analisi di partenza: `docs/report-fix/analisi-buff.md` (casi citati sotto; leggi la decisione utente in cima).

## Decisione dell'utente (vale per entrambi i lotti)
"Segui le regole per i buff, per qualsiasi cosa" e "anche per i debuff":
- I bonus ai tiri per colpire valgono su ogni tiro per colpire (Colpi, incantesimi, impulsi); i bonus "ai danni" valgono su ogni tiro per i danni (Colpi, incantesimi, Esplosione, impulsi con danno).
- Condizioni e penalità valgono su ogni tiro e CD a cui la regola le applica.
- Cumulo: bonus e penalità dello stesso tipo (stato, circostanza, oggetto) non si sommano, vale il più alto bonus e la peggiore penalità; quelli senza tipo si sommano.

## Worktree e verifiche
- Worktree DEDICATO (branch di base `fix/buff-debuff`); `npm install` all'inizio. Puoi committare sul tuo branch, niente push.
- File condivisi `src/utils/conditionModifiers.ts` e `src/utils/pf2e-math.ts`: NON li modifica nessuno dei due lotti. Se ti serve un helper nuovo, mettilo nei tuoi file; se serve davvero cambiare quelli condivisi, finisci il resto e scrivi al coordinatore.
- `src/i18n/en.ts`/`it.ts`: solo piccoli inserimenti, in parità.
- Chiusura: `npm run check:delegato -- --base fix/buff-debuff --allow "<glob dei tuoi file>"` verde.
- Lista dei passi (`update_plan`): piano completo al primo messaggio, avanzamento a ogni passo.

## Lotto A: incantesimi
File modificabili: `src/components/desktop/SpellsPanel.tsx`, `src/utils/magusSpellstrikeStrike.ts`, `src/utils/eldritchShotStrike.ts`, i loro `*.test.ts`, un eventuale nuovo `src/utils/spellRollModifiers.ts` (+ test), i18n come sopra. Esclusi: `ImpulsePanel.tsx`, `kineticistBlast.ts`, `WeaponsPanel.tsx`, i file condivisi.
1. Caso 10: condizioni su attacco e CD degli incantesimi (tutte le entry, comprese Spellstrike ed Eldritch Shot).
   Prova: Spaventato 2 → attacco e CD −2; Instupidito 1 (incantatore a Int/Sag/Car) → −1; Maldestro 2 → invariato; Spaventato 2 + Instupidito 1 → −2 (entrambe penalità di stato: vale la peggiore).
2. Caso 1: buff `attack` sull'attacco con incantesimo (con `spell-attack`, cumulo per tipo).
   Prova: Eroismo → +1; Eroismo + Benedizione → +1, non +2.
3. Caso 2: buff `damage` sui danni degli incantesimi (cumulo per tipo).
   Prova: buff personalizzato +2 di stato ai danni → incantesimo con danno 2d6 mostra/tira 2d6+2; due buff di stato +1 e +2 → +2; incantesimo senza danno invariato.
Report: `docs/report-fix/buff-A.md` nel tuo worktree.

## Lotto B: Cinetista
File modificabili: `src/components/desktop/ImpulsePanel.tsx`, `src/utils/kineticistBlast.ts`, i loro `*.test.ts`, un eventuale nuovo `src/utils/impulseRollModifiers.ts` (+ test), i18n come sopra. Esclusi: `SpellsPanel.tsx`, `magusSpellstrikeStrike.ts`, `eldritchShotStrike.ts`, `WeaponsPanel.tsx`, i file condivisi.
1. Caso 9: condizioni sull'attacco d'impulso; Indebolito sulla parte di For del danno in mischia.
   Prova: Spaventato 1 → attacco −1; Maldestro 2 → invariato; Indebolito 1 in mischia → danno −1; a distanza invariato.
2. Casi 7 + 8: buff `damage` sul danno dell'Esplosione e degli impulsi con danno, con un solo pool di bonus di stato: a 2 azioni Cos, Consume Power (metà livello) e i buff di stato ai danni non si sommano, vale il più alto; i bonus di altro tipo si sommano.
   Prova: liv 10 Cos +4 con Consume Power → 2 azioni +5 (non +9), 1 azione +5; buff di stato +1 ai danni → 1 azione senza Consume Power +1, 2 azioni Cos +4 → +4 (non +5); buff di circostanza +1 → si somma in entrambi i casi.
Report: `docs/report-fix/buff-B.md` nel tuo worktree.

## Report (entrambi)
Esito per punto; file cambiati; comandi eseguiti con risultato; cosa NON è verificato; sezione "Da ricontrollare nel browser" (dove, cosa fare, cosa aspettarsi, a 1440 e 375 px); decisioni richieste. Niente browser né dev server.
Fatto = tutti i punti con test verdi, `npx tsc -b` pulito, `check:delegato` verde, commit sul tuo branch, report scritto e SendMessage al coordinatore con il nome del branch.
