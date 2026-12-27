# Lotto C — danno e spunte del tiro (sf2-qa1-c)

## Esito
KO-02, KO-03, KO-04 e B05 corretti, con un test per punto sui dati veri. `tsc -b` e eslint sui file toccati puliti. `check:delegato --audit`: vedi sezione comandi.

## File e comportamento
- **KO-02 (Healing Hands)** — `src/utils/clericDivineFont.ts`: `applyFontHandsDice` confrontava `id === 'heal'`, ma `LoadedSpell.id` è l'`_id` Foundry. Ora accetta slug e `_id` (`rfZpqmj0AIIdkVIs` heal, `wdA52JJnsuQWeyqz` harm). `SpellsPanel.tsx`: la stessa funzione è applicata anche alle righe del repertorio (prima solo agli slot della Fonte divina). Grep degli altri `=== 'heal'/'harm'`: restano solo confronti su `deity.font`, non su id di incantesimi (nessun altro da correggere). Test: `clericPhase2.test.ts` ora usa gli incantesimi veri (`getSpells()`, id ≠ slug).
- **KO-03 (Mira Mortale)** — `recalcModifiers.ts`: per `deadly-aim` il −2 passa al selettore `ranged-attack` (non più a ogni attacco, Pugno compreso) e il +4/+6/+8 diventa il nuovo selettore `ranged-strike-damage` (`types/character.ts`). `conditionModifiers.withStrikeDamageBuffs(buffs, ranged)` lo converte in `damage` solo per armi a distanza; chiamanti aggiornati: `pf2e-math.ts` (tiro), `damageBreakdown.ts` (dettaglio), `strikeData.ts` (bonus già nel tiro). Il +N è quindi nel totale e nel dettaglio del danno dell'arma a distanza con l'interruttore acceso, non per spada/Pugno/incantesimi. Test: `featAdjustModifiers.test.ts` (vecchio test che affermava il contrario riscritto; aggiunti L11 +6 e L15 +8).
- **KO-04 (Cannone Impazzito)** — `situationalEffects.ts`: le regole Foundry del talento (opzione `loose-cannon`, modificatore, note) non compaiono più nel pannello situazionale (`FEATS_WITH_OWN_STRIKE_TICK`); resta la sola spunta `strike-loose-cannon` sulla card, con bonus = dadi e le note di fallimento. Un toggle `loose-cannon` già salvato non crea una seconda spunta. Test: `strikeOutcomeNotes.test.ts` (pannello senza il gruppo; una sola spunta con e senza toggle, con le note).
- **B05 (Castigazione Divina)** — `spellRollModifiers.formatResolvedSpellDamage` ha il parametro `healingLabel`: se cura e danno hanno tipo diverso la cura è etichettata («Cura: 6d8 vuoto · Danni: 6d8 spirituale»). Passato da `SpellRow.tsx` e `SpellsPanel.tsx` (riga e dettaglio). Il tiro era già «spirituale». Test: `spellModifications.castigation.test.ts`.

## Correttivo dopo la revisione (alte 0, medie 1, basse 2)
- **KO-03 (media)**: tolto l'approccio con buff sempre attivo (`ranged-strike-damage` e relative modifiche annullate). Mira Mortale è ora UNA spunta `strike-deadly-aim` sulle card delle armi a distanza (`strikeOutcomeTicks.ts`): −2 al tiro per colpire e +4/+6/+8 al danno, stesso tick con valore per selettore (`bonusBySelector`, `optionalRollStore.optionalBonusFor`), speso dopo che attacco e danno sono stati tirati (`sharedAcross`). Mai su arma in mischia o Pugno. Nessun interruttore nel pannello e nessun buff anche con un toggle `deadly-aim` salvato (`ownStrikeTickFeats.ts`, usato da `situationalEffects.ts` e `recalcModifiers.ts`). Nota fixture 18-09 aggiornata; test in `rangerDeadlyAim.test.ts` (livelli 8/11/15, mischia/Pugno/senza talento, pannello vuoto, −2 attacco e +4 danno armati, consumo dopo entrambi). `situationalToggleCoverage.audit.test.ts`: righe `deadly-aim` e `loose-cannon` in KNOWN_MISSING (eccezione: gestito dalla spunta).
- **KO-02 (bassa)**: il d10 ora sta in `resolveSpellDamage` (punto unico di riga, tiro e dettaglio), quindi vale per slot, repertorio, innati e oggetti; tolto il ritocco locale al repertorio. Test in `clericPhase2.test.ts` su Guarigione/Danno veri (danno e cura d10, senza talento d8, un altro incantesimo invariato).
- **B05 (bassa)**: nel dettaglio di un incantesimo di cura il campo si chiama già «Cura»: il valore non ripete l'etichetta (`spellDamageDisplay(…, labelHealing)` in `SpellsPanel.tsx`, due punti). La riga della colonna la mantiene. Non coperto da test automatico (solo componente).
- Comandi del correttivo: vitest mirati (clericPhase2, rangerDeadlyAim, featAdjustModifiers, strikeOutcomeNotes, castigation, spellRollModifiers, optionalRollStore, weaponFormulaRules, strikeData, situationalToggleCoverage.audit) verdi; `tsc -b` 0 errori; eslint sui file toccati puliti. Audit completo lo lancia il coordinatore dopo l'unione.
- Da ricontrollare nel browser (aggiornato): 18-09 con un arco: spunta «Mira Mortale» sulla card, finestra dei dadi −2 sull'attacco e +4 sul danno, poi la spunta sparisce; spada e Pugno senza spunta; 13-06 anche su riga innata e da oggetto; 13-09 dettaglio di Guarigione: «Cura» una volta sola.

## Secondo correttivo (ricontrollo: media 1, basse 5)
- Mira Mortale, Colpo nuovo: `optionalRollStore.beginStrike(scope)`, chiamata da `GlobalDiceDisplay.handleWeaponAttackRoll`, e `beginWeaponWindow` spendono le spunte condivise dell'arma usate solo a metà (attacco senza danno, o solo danno). Test: mancato + attacco 2, solo danno, tick non ancora usato resta, altra arma non toccata, cambio di finestra, selettore reale `ranged-damage`.
- Il valore −2 / +4/+6/+8 si legge dalle regole del talento (`getFeatById` + `evaluateRuleNumber`), non da una catena di livelli.
- Etichetta della spunta con `bonusBySelector`: «−2 att. / +4 danni» (EN «atk / dmg»), chiavi `situational.tickShortAttack/Damage` in en.ts e it.ts.
- Dettaglio: campo «Cura» → valore senza «Cura:»; campo «Danni» → valore senza «Danni:» ma con «Cura: …» sul ramo cura. Test di componente aggiunto in `SpellsPanel.castigation.dom.test.tsx` (non eseguito qui).
- «Floreale» → «Svolazzo» (testo della spunta e riga nel glossario `docs/GLOSSARIO-IT.md`).
- Righe 30 e 34 del report aggiornate alla spunta.

## Decisione da confermare
B05: ho scelto di **etichettare** il ramo cura (informativo: Danno cura i non morti con vuoto) invece di toglierlo dalla colonna. Se si preferisce la sola formula «6d8 spirituale», basta non passare l'etichetta e filtrare il ramo cura.
KO-04: ho scelto di nascondere l'opzione dal pannello (la spunta sulla card è l'attivazione); alternativa: tenere l'opzione e togliere la spunta propria.

## Comandi
- `npx vitest run` (minForks=1, maxForks=3) su clericPhase2, strikeOutcomeNotes, featAdjustModifiers, rangerDeadlyAim, spellModifications.castigation, spellRollModifiers, archetypeLabels: tutti verdi.
- `npx tsc -b`: nessun errore. `npx eslint` sui 15 file toccati: nessun avviso.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<16 file>" --audit`: area, residui, stili, CSS, i18n, dati, `tsc -b` (0 errori) ed eslint (0 problemi) **OK**; i due controlli audit **ROSSI per ambiente** (`MODULE_NOT_FOUND` nell'avvio di vitest della copia temporanea: questo worktree ha `node_modules` vuoto, vitest sta in `../../../node_modules`). Non è un rosso del codice, ma l'audit NON è stato eseguito: da rilanciare dove `node_modules` è collegato.

## NON verificato
- Nessuna prova nel browser (né desktop né mobile). Suite completa non eseguita (solo il coordinatore).
- Mira Mortale: la finestra dei dadi non è provata nel browser (solo lo store con test su selettori reali `ranged-attack` / `ranged-damage`); il test DOM `SpellsPanel.castigation.dom.test.tsx` non parte in questo worktree (manca `happy-dom`): lo esegue il coordinatore.

## Da ricontrollare nel browser
- 13-06: Q13 L12 con `healing-hands`: riga Guarigione nella Fonte divina e nel repertorio «1d10 vitalità»; il tiro è d10.
- 18-09: Ranger con Mira Mortale: sulla card dell'arco la spunta «−2 att. / +4 danni (Mira Mortale)» (+6 dall'11°, +8 dal 15°); attacco 1 che manca e attacco 2: senza −2 né +4; spada e Pugno senza spunta; nessun interruttore nel pannello.
- 18-19: con Cannone Impazzito il pannello situazionale non ha più l'opzione; la card ha una sola spunta «+N Cannone Impazzito» con le note.
- 13-09: Chierico Abraxas con Castigazione Divina su Danno rango 6: colonna e dettaglio «Cura: 6d8 vuoto · Danni: 6d8 spirituale».

## Lezione nuova
Nessuna.
