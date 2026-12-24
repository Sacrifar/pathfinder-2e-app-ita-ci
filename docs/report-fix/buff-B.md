# Report lotto B (Cinetista): buff e debuff sull'Esplosione e sugli impulsi

Branch: `claude/buff-b-bddfee` (base `fix/buff-debuff`, 0c2e769b). Implementazione, niente browser né dev server.

## Esito per punto

1. **Caso 9: condizioni sull'attacco d'impulso, Indebolito sul danno di For in mischia: FATTO.**
   - `getImpulseAttackModifier` (nuovo `src/utils/impulseRollModifiers.ts`): penalità delle condizioni via `getAttackPenalty(penalties, 'con')` (Spaventato, Infermo, Prosciugato; Maldestro no) + buff `attack`/`impulse-attack` nello stesso pool tipizzato (`combineItemBonus`, quindi niente somma di bonus/penalità dello stesso tipo). Usato da `getBlastAttackBonus` in `ImpulsePanel.tsx`, quindi vale per Esplosione e impulsi con attacco, nella card, nella modale e nel tiro.
   - Indebolito: nel pool del danno come penalità di stato quando la parte di For si applica (mischia, `thrown`, `propulsive`).
   - Prove (`impulseRollModifiers.test.ts`): Spaventato 1 → −1; Maldestro 2 → 0; Prosciugato 2 → −2; Spaventato 2 + Prosciugato 1 → −2; Indebolito 1 in mischia con For +3 → +2 (−1 sul danno); a distanza → invariato.
2. **Casi 7 + 8: buff `damage` sull'Esplosione e sugli impulsi con danno, un solo pool di stato: FATTO.**
   - `getBlastDamageModifier`: Cos (solo 2 azioni), Consume Power (metà livello), buff di stato ai danni → un solo bonus di stato (vale il più alto); forceful e buff di circostanza competono; item per tipo; senza tipo si sommano; For sommata a parte (non ha tipo).
   - Impulsi con danno (non Esplosione): `getImpulseDamageBuffs` + `appendImpulseDamageFlat` su card, modale e tiro (una volta sola, anche con più `@Damage`).
   - Prove: liv 10 Cos +4 + Consume Power 5 → 2 azioni +5 (non +9), 1 azione +5; buff stato +1 → 1 azione +1, 2 azioni Cos +4 → +4; stato +1 e +2 → +2; circostanza +1 si somma (1 az +1, 2 az +5); buff senza tipo si sommano; buff di altro selettore ignorati.
   - Frase della `description` implementata: Elemental Blast, "If you make a 2-action Elemental Blast, you gain a status bonus to the damage roll equal to your Constitution modifier"; Consume Power, "you gain a status bonus equal to half your level to the damage roll of the next metal impulse you use".

## File cambiati
- `src/utils/impulseRollModifiers.ts` (nuovo), `src/utils/impulseRollModifiers.test.ts` (nuovo, 21 test).
- `src/components/desktop/ImpulsePanel.tsx`: usa i nuovi helper (rimossi `getBlastFlatDamage` e `sumStrikeFlat` dagli import; `getBlastFlatDamage` resta esportato in `kineticistBlast.ts`, ancora usato dai suoi test).
- i18n: nessuna modifica. File condivisi: non toccati.

## Comandi
- `npx vitest run impulseRollModifiers kineticistBlast kineticistBlastInfusion kineticistFeats` → 54/54 verdi.
- `npx tsc -b` → pulito. `npx eslint` sui 3 file → 0 errori (1 warning preesistente su `useMemo` di `blastAccess`, riga ~304).
- `npm run check:delegato -- --base fix/buff-debuff --allow "src/components/desktop/ImpulsePanel.tsx,src/utils/impulseRollModifiers.ts,src/utils/impulseRollModifiers.test.ts,docs/report-fix/buff-B.md"` → ESITO VERDE (area, residui, stili, i18n, dati, tsc, eslint). Commit a6e95aaa.

## Scelte e limiti
- Le penalità delle condizioni e quelle dei buff personalizzati sull'attacco si sommano (come sui Colpi in `WeaponsPanel`); non c'è un confronto "stessa penalità di stato" fra una condizione e un buff negativo di stato sull'attacco. Sul danno invece Indebolito (stato) entra nel pool con le penalità di stato dei buff.
- `propulsive` conta come "usa la For" per Indebolito (la For, dimezzata, entra nel danno).
- Non verificato: comportamento a schermo (nessun browser). Il buff Inno Coraggioso ai danni non è toccato: se è un buff `damage` di stato (lotto C) ora vale sull'Esplosione a 1 azione.
- I buff condizionali (`condition`) restano modificatori opzionali, non entrano nei totali; quelli con filtro per tratti d'arma non valgono sugli impulsi.

## Da ricontrollare nel browser (1440 e 375 px)
- Scheda Cinetista → tab Impulsi, card Esplosione Elementale: aggiungi condizione Spaventato 1 → il bonus d'attacco della card e del tiro cala di 1; Maldestro 2 → invariato.
- Stessa card, "Mischia" spuntato, aggiungi Indebolito 1 → il danno mostrato cala di 1 (a distanza invariato).
- Aggiungi un buff personalizzato +1 di stato ai danni → card 1 azione mostra +1; card 2 azioni (Cos) mostra Cos, non Cos+1. Con Consume Power (metallo, livello 10) card 2 azioni mostra +5 (non Cos+5).
- Un impulso con danno (es. descrizione con `@Damage`) con il buff +1 di stato → formula e tiro hanno +1.

## Decisioni richieste
Nessuna.
