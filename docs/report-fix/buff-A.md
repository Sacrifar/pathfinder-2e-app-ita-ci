# Report lotto A (incantesimi): buff e debuff secondo le regole

Branch: `claude/buff-a-b4db8e` (base `fix/buff-debuff`). Data 2026-11-13. Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

## Esito per punto

1. **Caso 10, condizioni su attacco e CD degli incantesimi: FATTO.**
   - Frase delle regole implementata: Spaventato/Infermo = penalità di stato a tutte le prove e CD; Instupidito = penalità di stato alle prove e CD su Int/Sag/Car, compresi attacco e CD degli incantesimi; Maldestro solo Des; penalità di stato di condizioni diverse non si sommano (vale la peggiore).
   - Attacco e CD della riga principale (`SpellsPanel.tsx`), righe di stato delle entry di archetipo (`renderArchetypeEntry`) e degli incantesimi innati (due strisce), CD di Spellstrike (`getMagusSpellDC`) e CD di Eldritch Shot (`entryDC`, quindi `option.dc`, anche per le entry di archetipo).
   - L'attacco di Spellstrike/Eldritch Shot è il tiro per colpire del Colpo (già penalizzato da `WeaponsPanel`): lì cambia solo la CD.
   - Prove (test): Spaventato 2 → attacco e CD −2; Instupidito 1 → −1 (Int, Car, Sag); Maldestro 2 → invariato; Spaventato 2 + Instupidito 1 → −2.
2. **Caso 1, buff `attack` sull'attacco con incantesimo: FATTO.** `getSpellAttackBuffBonus` = `combineItemBonus(0, buffs, ['attack','spell-attack'])`: i due selettori condividono il pool per tipo. Prove: Eroismo (effetto reale della libreria) → +1; Eroismo + Benedizione → +1; `attack` di stato +1 e `spell-attack` di stato +2 → +2; tipi diversi si sommano. La CD non riceve i bonus ai tiri per colpire.
3. **Caso 2, buff `damage` sui danni degli incantesimi: FATTO.** `applySpellDamageBonus` aggiunge il bonus al primo danno diretto della formula (come già fa il Psichico con la Psiche scatenata: `2d6 fire` → `2d6+2 fire`; il tiro in `GlobalDiceDisplay` lo legge da lì). Non si applica a persistente, schizzo e guarigione (incantesimi con tratto `healing`). Prove: buff di stato +2 → `2d6+2`; due buff di stato +1 e +2 → +2; stato + circostanza si sommano; nessun buff o incantesimo senza danno → invariato; piatto già presente e penalità gestiti.
   - Mostrato/tirato: tiro (dice box, `handleOpenDiceBoxForSpell`), modale dettaglio, anteprima della riga selezionata e righe di innati/oggetti dentro `SpellsPanel.tsx`.

## Giro di correzione dopo la revisione (terzo commit)
1. **Pool di stato unico ai danni.** `getSpellDamageBuffBonus(buffs, extraStatus)` mette la Psiche scatenata (stato, 2 × rango) nello stesso pool dei buff `damage` di stato: vale il più alto, non la somma; i bonus di altro tipo (circostanza, oggetto) si sommano. Il tiro (`handleOpenDiceBoxForSpell`) e la riga (`SpellRow.tsx`) usano ora una sola applicazione (niente più `replace` della Psiche + secondo bonus). La Potenza stregonesca (opzionale di stato nella dice box) passa da `reduceStatusOptionalDamage`: aggiunge solo la parte in più rispetto al bonus di stato già nel tiro (Potenza 3 con stato +1 → +2, totale 3; con stato ≥ Potenza non viene offerta). Prove: Psichico con Psiche rango 3 (+6) + Inno di stato +1 → +6 (tiro `4d6+6`), non +7; Potenza + buff di stato +1 → solo il più alto.
2. **Cura per `kinds`, non per tratto.** Nuovo campo `LoadedSpell.healingOnly` (`src/data/pf2e-loader.ts`, approvato di fatto dal coordinatore nel messaggio sul fix; 4 righe): vero solo se TUTTE le voci di danno hanno kinds `["healing"]` (31 voci nei dati, es. Cornucopia). Heal/Harm (kinds `["damage","healing"]`, 7 voci) NON lo sono: la parte di danno riceve il bonus (la formula è unica nel tiro, il giocatore la usa come danno o come cura). Prove su dati reali: Heal → `1d8+1 vitality` con buff di stato +1; Cornucopia → invariato; Fireball non marcato.
3. **CD dell'Eidolon senza condizioni.** `getMagusSpellDC` è tornato com'era (senza condizioni, usato da `PetsPanel`); la CD che vede Spellstrike è ora `getMagusSpellstrikeDC` (con le condizioni di chi lancia). Test: `getMagusSpellDC` ignora Spaventato/Instupidito; `getMagusSpellstrikeDC` no. `PetsPanel.tsx` non toccato.
Non toccati (come richiesto): penalità di stato da buff + condizioni che si sommano (`conditionModifiers.ts`), CD del Negromante.

## File cambiati
- (giro di correzione) `src/data/pf2e-loader.ts` (campo `healingOnly`), `SpellRow.tsx`, `SpellsPanel.tsx`, `spellRollModifiers.ts` e test, `magusSpellstrikeStrike.ts` e test.
- `src/utils/spellRollModifiers.ts` (nuovo) + `.test.ts` (23 test).
- `src/components/desktop/SpellsPanel.tsx`: attacco/CD, bonus ai danni, righe archetipo/innati.
- `src/utils/magusSpellstrikeStrike.ts` + test (3 test nuovi), `src/utils/eldritchShotStrike.ts` + test (3 test nuovi).
- Nessun i18n toccato, nessun CSS, nessun file condiviso (`conditionModifiers.ts`, `pf2e-math.ts`) toccato: ho solo importato `combineItemBonus`, `getBuffBonus`, `getAttackPenalty`, `getDCPenalty`, `calculateConditionPenalties`, `getEffectiveConditions`. `calculateSpellDC` di `pf2e-math.ts` (codice morto) è rimasto com'era: va rimosso o riusato in un altro lotto (nota della Lotto E).

## Comandi eseguiti
- `npx vitest run src/utils/spellRollModifiers.test.ts src/utils/magusSpellstrikeStrike.test.ts src/utils/eldritchShotStrike.test.ts` → 3 file, 51 test verdi (i 6 test di CD erano rossi prima del fix).
- `npx vitest run src/utils/psychicMind.test.ts` → 2 verdi (citava SpellsPanel).
- `npx tsc -b` → pulito. `npx eslint` sui 7 file → 0 problemi.
- `npm run check:delegato -- --base fix/buff-debuff --allow "<7 file + report>"` → VERDE.

## NON verificato / limiti
- Nessun browser né dev server (come da brief): le schermate sotto vanno viste.
- **Aggiornamento (secondo commit, con l'ok del coordinatore): `src/components/desktop/SpellRow.tsx`** ora mostra il bonus ai danni nella colonna "Danno" della lista (ramo normale, ramo a varianti d'azione e ramo Qi), tramite il nuovo `applyCharacterSpellDamageBonus` di `spellRollModifiers.ts` (testato: riga con buff +2 → `2d6+2 fire`, guarigione e personaggio senza buff invariati). Nessun CSS, nessun `className` cambiato. Il test del componente non esiste: la prova è sull'helper.
- Gli incantesimi lanciati da un'entry di archetipo/innata usano per il tiro d'attacco il valore della riga principale (comportamento preesistente, non toccato); le sole righe di stato sono corrette.
- Bonus di classe ai danni degli incantesimi (Psiche scatenata, Sorcerous Potency, Blood Magic…) restano opzionali come prima: non cambiati.
- Il bonus ai danni sulla Guarigione è escluso con il tratto `healing`; un incantesimo di guarigione senza quel tratto (raro) lo riceverebbe.

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda → tab Incantesimi con un incantatore (es. Mago liv 5): aggiungi la condizione Spaventato 2 dal pannello Condizioni → la striscia "Attacco con incantesimo / CD" scende di 2; con Instupidito 1 + Spaventato 2 resta −2; con Maldestro 2 non cambia.
2. Stessa scheda: Buff/Effetti → attiva Eroismo → attacco con incantesimo +1; aggiungi Benedizione → resta +1.
3. Buff personalizzato "+2 di stato ai danni" → apri un incantesimo con danno (es. Raggio di Gelo/Palla di Fuoco) dalla dice box: la formula del tiro danno è `…+2`; anche nel modale dettaglio e nelle righe di innati/oggetti. Un incantesimo senza danno (es. Eroismo) resta senza.
4. Se hai Mago + dedica di Eldritch Archer o Magus: CD di Spellstrike/Eldritch Shot nella riga/modale scendono con Spaventato.
5. Mobile 375 px: le stesse strisce non cambiano di layout (solo i numeri).

## Decisioni richieste
- Nessuna (il permesso per `SpellRow.tsx` è arrivato dal coordinatore). Da vedere nel browser anche: lista incantesimi con buff "+2 di stato ai danni" → la colonna Danno di un incantesimo con danno mostra `…+2` (a 1440 e 375 px; su mobile la scheda a carte riusa la stessa riga).
