# fix-qa2-campione — correzioni dal QA di ricontrollo (BRIEF T)

Branch `claude/fix-qa2-campione`, da `origin/lavoro/migliorie-6` (97f2b434a). Fonte: `qa-ricontrollo-97f2b434a.md` (KO 3, KO 2, N-2).

## Esito

1. **#663-7 / F-14 — Campione seconda classe senza divinità: l'incantesimo di devozione ora si sceglie.**
   - `src/utils/featurePlanChoices.ts`: la card `champion-devotion` usa `classFeatSlotOf(character, 'Champion')` invece di `className === 'Champion'`: compare anche con il Campione come seconda classe (Classe Doppia accesa), sotto la riga `secondaryClass`, e senza divinità (opzione unica Scudi dello Spirito; con divinità del canale si aggiungono Imposizione delle Mani / Tocco del Vuoto, come prima).
   - `src/components/desktop/ChampionModal.tsx`: la sezione «Incantesimo di devozione» non dipende più da `deity &&`; senza divinità mostra l'avviso nuovo `champion.noDeityWarning` (EN + IT, `en.ts`/`it.ts`), che dice che la divinità manca e che solo l'incantesimo della fonte divina ne dipende. Nessun CSS toccato (stessa classe `class-description` del testo sopra).
2. **#662-4 / F-10 — la riserva del Campione corrisponde agli incantesimi davvero concessi.**
   - Manuale: Player Core 2, «Champion → Devotion Spells» (riga ~5599-5606 del txt): «The maximum Focus Points your focus pool can hold is equal to the number of focus spells you have». Il punto di focalizzazione arriva solo con l'incantesimo di devozione; la divinità è obbligatoria, ma senza divinità e senza Scudi dello Spirito scelti non c'è nessun incantesimo e quindi nessun punto.
   - `src/utils/focusCalculator.ts` (`classHasOwnFocusSpell`): il caso `'Champion'` ora è `getChampionDevotionSpellNames(character).length > 0` (prima: sempre vero, «l'incantesimo viene con la classe»). Vale anche per il Campione seconda classe (proiezione). Nessun ciclo di import nuovo (`championDevotion` non importa `focusCalculator`).
   - Effetto per chi ha un Campione senza divinità e senza scelta: la riserva passa da 1 a 0 finché non sceglie Scudi dello Spirito o imposta una divinità. Mago (Battaglia) + Campione senza divinità: 1/1 (solo l'incantesimo della scuola); con Scudi dello Spirito scelti dal piano: 2/2 con 2 incantesimi.
3. **N-2 (bassa) — «+» della quantità nella finestra Alchimista.** `AlchemistModal.tsx`: a slot di Alchimia Avanzata finiti il «+» ha il suggerimento `crafting.dailyLimitReached` (lo stesso messaggio di Creazione, già in EN e IT).

## File cambiati

- Codice: `src/utils/featurePlanChoices.ts`, `src/utils/focusCalculator.ts`, `src/components/desktop/ChampionModal.tsx`, `src/components/desktop/AlchemistModal.tsx`, `src/i18n/en.ts`, `src/i18n/it.ts`.
- Test nuovi: `src/utils/featurePlanChoices.championDevotion.test.ts`, `src/components/desktop/ChampionModal.devotion.dom.test.tsx`, `src/components/desktop/AlchemistModal.dailyHint.dom.test.tsx`.
- Test aggiornati perché codificavano «Campione = 1 punto senza incantesimo» (decisione ora corretta sul manuale): `focusPoolFromClassChoice.test.ts`, `focusPoolReload.test.ts`, `focusPoolFirstSource.test.ts`, `focusCalculator.test.ts`, `rifocalizzaDualClass.test.ts` (Campione con Scudi dello Spirito scelto dove serviva la riserva; aggiunti i casi «senza scelta = 0»). `ChampionModal.shieldRune.dom.test.tsx`: solo il mock di `useLocalizedName` (la sezione devozione ora c'è anche senza divinità e usa `PlanChoiceSummary`).
- Fixture QA rigenerate con `QA_FIXTURES_WRITE=1` (`src/utils/qaFixtures.test.ts -t campione`): `scripts/qa/fixtures/Q07-campione-zelo-L16.json`, `QID-07-campione-L8.json`, `QID-07-campione-L8-slug.json`, `O3S2-campione-aure-L14.json`, `O3S2-campione-armamento-L5.json` (Campione senza divinità: riserva −1 nel salvato, ora coerente con il motore). Nessun'altra fixture cambia.

## Comandi eseguiti

- `npx vitest run` (maxForks=2) su: `featurePlanChoices.championDevotion`, `ChampionModal.devotion.dom`, `AlchemistModal.dailyHint.dom`, `championDevotion.noDeity`, `focusPoolFromClassChoice`, `focusPoolReload`, `focusPoolFirstSource`, `focusCalculator`, `rifocalizzaDualClass`, `focusOnlySecondClass`, `focusOnlyCastingRank`, `focusProficiency`, `focusPoolBloodlineSpells`, `sorcererBloodlineSpells`, `classFeatFocusSpells`, `spellSources`, `spellSourcesResidui`, `classFeatSlotDualClass`, `qaFixtures` (intero), `secondClassPanels.dom`, `archetypeSpellFeats`, `innateSpellStats`, `secondClassStats`, `lotto2iDettaglio.dom`, `lotto2jDettaglio.dom`, `fixQaN254Scheda`, `ChampionModal.shieldRune.dom`, `featurePlanChoices.barbarianAnimal`: tutti verdi alla fine.
- `npx eslint` sui file toccati: pulito.
- `test:guardie`: **non lanciato** (il coordinatore non ha ancora dato il PC). `check:delegato`: vedi sotto.

## Checklist

1. Test rosso prima del fix: sì per il piano/riserva (3 rossi) e per il «+» dell'Alchimista (rosso senza `title`); la sezione della finestra Campione: test scritto dopo il fix, non visto rosso (la condizione `deity &&` è ovvia dal diff).
2. Stringhe in entrambe le lingue: sì (`champion.noDeityWarning` in EN e IT, provata in entrambe nel test DOM); il «+» riusa una chiave esistente.
3. Nomi inglesi nell'interfaccia italiana: n.a. (testi italiani scritti con la terminologia del glossario, «Scudi dello Spirito»).
4. Slug e `_id`: n.a. (nessun rilevatore di talento nuovo).
5. Livello: n.a.; la scelta non dipende dal livello (builder: la scelta resta sulla scheda).
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: sì (nessun dato derivato salvato).
8. Desktop e mobile: la card del piano è comune; la finestra Campione è la stessa componente. Da ricontrollare nel browser.
9–16. n.a. (nessun CSS, nessun dato di gioco, nessun nuovo audit).

## Test visti rossi prima del fix

- `featurePlanChoices.championDevotion.test.ts › Campione seconda classe senza divinità: la scelta c'è sotto la seconda classe…` (card assente)
- `… › scegliere Scudi dello Spirito dal piano dà l'incantesimo, … e la riserva (Classe Doppia)` (riserva già 1 senza incantesimo)
- `… › Campione seconda classe con una divinità del canale curativo: le opzioni comprendono Imposizione delle Mani` (card assente)
- `AlchemistModal.dailyHint.dom.test.tsx › a slot finiti è disattivato e dice perché…` (nessun `title`; rimosso e rimesso il `title` per vederlo rosso)
- Non visti rossi: i casi Mago+Campione e Campione prima classe del test del piano (passano anche prima del fix sui valori che già erano giusti o nascono dallo stesso cambio del motore) e il DOM della finestra Campione (vedi checklist 1).

## Da ricontrollare nel browser

- Guerriero + Campione (Giustizia) 5°, Classe Doppia accesa, **nessuna divinità**: nel piano compare «Incantesimo di devozione» sotto la riga della seconda classe, con la sola opzione «Scudi dello Spirito»; sceglierla → linguetta Incantesimi con Scudi dello Spirito, riserva 1/1 (prima della scelta: nessuna riserva). Provare a 1440 e 375, IT ed EN.
- Finestra Campione (come prima o seconda classe) senza divinità: sezione «Incantesimo di devozione» con l'avviso «Nessuna divinità scelta…» e «Non scelto»; con una divinità l'avviso sparisce.
- Mago (Scuola di Battaglia) + Campione seconda classe senza divinità: riserva 1/1 con un solo incantesimo; dopo Scudi dello Spirito dal piano 2/2 con 2 incantesimi; con Sarenrae (divinità del canale curativo) 2/2 con Imposizione delle Mani, senza scelte.
- Campione prima classe senza divinità e senza scelta (fixture Q07): nessuna riserva di focalizzazione; è voluto (Player Core: punti = incantesimi di focalizzazione).
- Alchimista: finestra → Oggetti giornalieri, quantità fino a 8/8: il «+» disattivato mostra «Limite raggiunto: non restano slot di Alchimia Avanzata.» (EN: «Limit reached: no Advanced Alchemy slots left.»).

## Non verificato

- `test:guardie`, suite completa, `tsc -b` completo nei limiti di `check:delegato`; nessun controllo nel browser.
- (Chiuso dopo la revisione B1: il menu «Aggiungi oggetto» della finestra Alchimista ora ha lo stesso suggerimento del «+»; test `AlchemistModal.dailyHint.dom.test.tsx › il menu «Aggiungi oggetto»…` visto rosso senza il `title`.)
- Riserva con una divinità il cui `font` è `none`: il motore restituisce Scudi dello Spirito (invariato).
- Giocatori con un Campione senza divinità né scelta già salvato: la riserva scende a 0 al primo ricalcolo (non provato come migrazione di una scheda già salvata, solo come ricalcolo da zero).
