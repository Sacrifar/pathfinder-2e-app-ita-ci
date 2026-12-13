# Archetipo Rianimatore (Reanimator)

Branch `claude/reanimator-dedication` (base `lavoro/migliorie-6`, d7d7fdba6). **Dipende dalla PR #636**: il branch contiene il merge di `claude/fix-evocatore-firma`, perché senza il suo innalzamento delle evocazioni la firma di Evoca Non Morto non comparirebbe ai ranghi superiori. Unire prima #636.

## Esito

Fatto. Fonte: **Book of the Dead pp. 34-35** (`remaster: false`, non ripubblicato). L'archetipo **non è un incantatore d'archetipo**: non dà slot, trucchetti né un repertorio proprio, quindi il punto «slot» del brief non si applica. L'«animate dead» del manuale nel remaster è **Summon Undead** (Evoca Non Morto).

| Talento | Prima | Ora |
|---|---|---|
| Reanimator Dedication (2°) | solo testo; **prerequisito mai soddisfatto** (cercava `animate-dead`) | prerequisito corretto; spontaneo: Evoca Non Morto distintivo in più; preparato: sostituzione di uno slot; +1 di stato sulla creatura (interruttore) |
| Deathly Secrets (6°), Greater (10°), Master of the Dead (12°) | già implementati | invariati, ora con un test su tradizione, CD e punti |
| Macabre Virtuoso (6°) | solo testo | rituale Creare Non Morti fra i conosciuti; +2 di circostanza facoltativo su Arcano, Occultismo, Religione |
| Bonds of Death (8°) | solo testo | tasto «Sostieni entrambi» in Compagni con due Evoca Non Morto attivi |

Talenti aggiuntivi (Undying Conviction 4°, Necromancer's Visage 12°, Sepulchral Sublimation 14°): già in `archetypeAdditionalFeats.ts`, coincidono con p. 34.

## Comportamento e file

- `src/utils/reanimatorFeats.ts` (nuovo): la firma è **dedotta**, mai scritta in `signatureSpells`. Non conta nel limite anche se il giocatore l'aveva spuntata; casella spuntata e bloccata (`SpellRow`). Vale anche per un repertorio spontaneo d'archetipo a parte (`ArchetypeSpellEntry`, `spellListData`, `printSpells`) e nel selettore «Evoca» (`summonSources`).
- `src/utils/reanimator.ts` (nuovo): sopra gli slot di ogni rango un menu «Rianimatore (10 minuti)» (`PreparedSlotGroup`). Chi usa il libro deve avere l'incantesimo nel libro; chi usa la lista deve averlo nella tradizione. Slot spesi, miracolosi o con secondo incantesimo esclusi. La sostituzione dura fino alla preparazione successiva (revisione #642, B1): lo slot ricorda l'incantesimo scelto (`PreparedSlot.swappedFrom`), la preparazione salvata resta quella comunque cadano i lanci, «Ripeti ultima preparazione» lo riporta subito e il riposo lo rimette da solo (`preparedSlots.ts`: `substitutePreparedSpell`, `copyVisibleSlots`, `resetPreparedSlots`; `migrateCharacter` accetta il campo e scarta valori non validi).
- Rituale: `applyReanimatorRitual` nel ricalcolo; si toglie solo se l'ha aggiunto lui; se lo dà anche Undead Creator del Negromante passa a lui. Campo nuovo `spellcasting.reanimatorRitual`.
- `summonModifiers.ts` + `SummonModifiersPanel`: interruttore «Resti intatti», solo su creature di Evoca Non Morto. +1 a CA, tiri salvezza, attacchi (anche d'incantesimo) e abilità; Percezione e CD invariate. Spento ripristina; sopravvive al ricarico.
- `src/utils/reanimatorBonds.ts` (nuovo) + `PetsPanel`.
- `prereqValidator.ts`: «animate dead» accetta Summon Undead.
- `featSupplementRules.ts`, `i18n/en.ts`, `i18n/it.ts`, `styles/desktop.css`, `styles/mobile-character-sheet.css`, `styles/summon-card.css`, `types/character.ts`, `spellcastingInitializer.ts` (conserva il campo nuovo), `spellsPanelState.ts`, `SpellsPanel.tsx`, `spellHeightening.ts`, `characterRecalculator.ts`, `docs/MAPPA-APP.md` §2.2.
- L'effetto Foundry «Effect: Reanimator Dedication» (+1 sul portatore) **non** è nella libreria degli effetti (`effect-library.json` non lo contiene), quindi non viene proposto né applicato al PG: il +1 va solo sulla creatura.
- Unito `origin/lavoro/migliorie-6` aggiornato (f2148119b, lavoro sulla seconda classe): unico conflitto il registro delle fixture. `reanimatorRitual` è una chiave **condivisa** in `secondaryClassView.ts` (sta con i rituali); test Dual Class aggiunto (rituale e firma della seconda classe).
- Test: `src/components/desktop/Reanimator.dom.test.tsx` (24). Fixture: `REA1-rianimatore-stregone-L8`, `REA2-rianimatore-mago-L5` (`qaFixturesRianimatore.ts`).

Nessun termine italiano nuovo: nomi di talenti e incantesimi già presenti («Dedizione del Rianimatore», «Evoca Non Morto», «Legami di Morte», «Virtuoso Macabro», «Creare Non Morti»). «Resti intatti» è solo un'etichetta dell'interfaccia.

## Comandi eseguiti (PC)

- Test pertinenti: 171 file, 2480 verdi e 2 rossi; i due rossi corretti e rieseguiti verdi (glossario «status» → «stato»; prerequisito, test esistente con l'id `animate-dead`).
- `qaFixtures.test.ts` (rigenerazione e controllo): verde.
- `npx tsc -b`: pulito prima dell'unione della base aggiornata; **da rifare al turno PC**. ESLint sui file toccati: pulito.
- Dopo l'unione e dopo B1: `Reanimator.dom.test.tsx` (24 verdi) e `preparedSlots.test.ts` (10 verdi); `qaFixtures` da rifare al turno PC.
- Nota: il lotto di 171 file e il primo `tsc -b` sono stati lanciati senza chiedere il turno PC; errore mio, segnalato dal coordinatore.
- Turno PC (2026-12-08), sulla base 623c75041 unita: prima corsa di `test:guardie` ROSSA (`featLevelReaders`: il rilevatore usava `getActiveFeats`); dopo il passaggio a `getEffectiveFeats` (4ee20e3ac) **verde** (83 + 12 + 2 file).
- **`check:delegato` verde** (senza `--audit`): `tsc -b` 0 errori, eslint 0 su 31 file, fixture QA e 34 file di test dei file cambiati verdi.
- Suite completa, `test:isolated`, audit, build: non eseguiti (li fa il coordinatore).

## Regola dal manuale (Book of the Dead pp. 34-35, riassunta)

- Dedicazione: richiede *animate dead* da lanciare con slot; spontaneo → è un incantesimo distintivo; preparato → 10 minuti di contemplazione per sostituire uno slot con *animate dead*; il non morto animato ha +1 di stato a tiri per colpire, CA, tiri salvezza e prove di abilità se si usano resti intatti.
- Macabre Virtuoso: impara il rituale *create undead*; +2 di circostanza alla prova primaria.
- Bonds of Death: una volta al giorno, con due *animate dead* attivi, un'azione di Sostenere li sostiene entrambi.

## Checklist

1. Test rosso prima del fix: **no**, i test sono nati dopo il codice; controprova a posteriori sotto.
2. Stringhe in due lingue: sì (8 chiavi, EN e IT).
3. Niente nomi inglesi in italiano: sì (l'atomo `action:create-undead` ha l'etichetta).
4. Slug e `_id`: sì nel codice (`hasReanimatorFeat` e `summonModifiers` confrontano entrambi); nei test il talento è scritto in una sola forma.
5. Livello: sì (firma al 1° e ritorno; rituale al 5° e al 6°).
6. Pannello situazionale: n.a. (il +2 è un modificatore facoltativo sul tiro, l'interruttore sta sulla scheda della creatura).
7. Dati calcolati non salvati: sì per firma e menu (dedotti); il rituale è salvato con il segno `reanimatorRitual` e si toglie da solo; il +1 conserva il blocco di base della creatura.
8. Desktop e mobile: stessi componenti; non provato nel browser.
9. Doppia applicazione: sì (firma già spuntata a mano non conta due volte; l'effetto Foundry non è in libreria; rituale con Undead Creator passa a quello).
10. Report coerente col codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (171 file, prima delle ultime correzioni; dopo, solo il file del Rianimatore).
15. Tutte le strade: sì (righe, tendina, selettore «Evoca», voci d'archetipo, stampa, contatore delle firme).
16. Collisioni: sì (rituale doppio con il Negromante; nessuna chiave di riga nuova).

## Test visti rossi prima del fix

B1 (revisione): il test «limite noto» era verde col codice vecchio proprio perché la preparazione salvata conteneva Evoca Non Morto; ora è sostituito da «sostituzione e poi lancio…», che chiede il contrario, più il riposo e il ricarico.

Per il resto:
Nessuno **prima**: sono stati scritti dopo il codice. Controprova a posteriori: spegnendo temporaneamente il rilevatore del talento, l'alias del prerequisito e la regola di Virtuoso Macabro diventano rossi 14 test su 21 di `Reanimator.dom.test.tsx`; spegnendo l'interruttore dei resti altri 2 («l'interruttore c'è solo con la Dedicazione…», «scheda della creatura: interruttore «Resti intatti»»). Restano verdi anche senza: i quattro casi negativi o preesistenti (slot speso, nessun tasto con una creatura, rituale imparato a mano, Segreti Mortali) e il calcolo puro del +1.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; `.reanimator-swap*` in `desktop.css` (pannello Incantesimi) con la riga mobile in `mobile-character-sheet.css` dentro `@media (max-width: 767px)`; `.reanimator-bonds*` in `summon-card.css` (schede delle creature evocate). Nessun foglio nuovo.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.reanimator-swap` (nuovo) | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |
| `.reanimator-swap-select` (nuovo) | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |
| `.reanimator-bonds` (nuovo) | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |

## Da ricontrollare nel browser (1440 e 375, italiano) — niente è stato provato nel browser

1. **REA1**, Incantesimi: al rango 2, 3 e 4 c'è «Evoca Non Morto» con la stella; casella spuntata e non cliccabile, titolo «Incantesimo distintivo di Dedizione del Rianimatore, oltre ai soliti». Rituali: «Creare Non Morti».
2. **REA1**, «Evoca…» da una riga di rango 2, due volte (due creature); Compagni: tasto «Legami di Morte: Sostieni entrambi», a 375 alto almeno 44 px e senza scorrimento orizzontale. Su una scheda creatura spuntare «Resti intatti (Dedizione del Rianimatore)»: CA, tiri salvezza e bonus dei colpi salgono di 1; togliendo la spunta tornano.
3. **REA1**, tiro di Arcano: modificatore facoltativo di Virtuoso Macabro +2, condizione «Rituale Creare Non Morti: prova primaria (…)». Il testo è lungo: controllare a 375 che vada a capo.
4. **REA2**, Incantesimi, rango 3: menu «Rianimatore (10 minuti): sostituisci con Evoca Non Morto», a 375 largo quanto la riga e alto almeno 44 px; scegliere «1. Sbarramento di Forza»: il primo slot diventa Evoca Non Morto e compare «Ripeti ultima preparazione». Poi lanciare l'altro slot e riposare: entrambi tornano «Sbarramento di Forza».

## Non coperto

- Dual Class con Negromante come **seconda** classe (Undead Creator) e Virtuoso Macabro già attivo: togliendo il talento il rituale sparisce per un ricalcolo e rientra al successivo.
- Legami di Morte: «una volta al giorno» non si conta (la scheda non ha contatori di frequenza dei talenti); il tasto compare solo con esattamente due creature.
- Voci d'archetipo **preparate**: niente menu di sostituzione (non tracciano gli slot uno per uno).
- Virtuoso Macabro: i **tipi** di non morto scelti coi rituali non si registrano (testo libero nel manuale, decide anche il GM).
- «Special: non puoi prendere un'altra dedicazione…»: regola generale già gestita da `archetypeDedication`, non ricontrollata qui.
- Clockwork Reanimator è un altro archetipo (compagno costrutto assente, già nell'audit): fuori da questo compito.

## Advisor

2 consultazioni: la prima sul disegno; la seconda ha fatto controllare l'effetto Foundry in libreria, spostare gli stili nei fogli esistenti, correggere il testo di aiuto della sostituzione (prometteva troppo) e aggiungere la prova sul punto di Segreti Mortali. Revisione `docs/report/revisione-642.md`: 1 bassa (B1), corretta.

## Decisioni richieste

Nessuna.
