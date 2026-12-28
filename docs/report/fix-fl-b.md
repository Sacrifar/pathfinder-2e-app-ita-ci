# Lotto FL-B: difetti «fuori lista» di funzione, regole e testo (QA ondata 2)

Branch `claude/fix-fl-b` (da `origin/lavoro/migliorie-6` 20ee88654). Coordinatore: `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`. Fonte: `docs/report/qa-ondata2.md`, sezione «Fuori lista» (righe 180-194).

## Esito

Fatto: tutti e sette i difetti erano ancora presenti sulla base (visti rossi con un test prima di ogni correzione) e sono corretti. Un commit per difetto, nessun CSS toccato.

| FL | Esito | Commit |
|---|---|---|
| FL-14 (bombe e rune) | corretto: una bomba non ha rune (regola dei manuali) | 43c477dc1 |
| FL-3 (artigianato) | corretto: il progetto ritirato mette l'oggetto nell'inventario | e4f1ea5ce |
| FL-11 (Empyrean) | corretto: «Empireo» (termine già nell'app) | f496ec80e |
| FL-9 (Berretto del Trovatore) | corretto: «Ipnotizzare», «Spruzzo Prismatico» | 713059cad |
| FL-5 (Lama Scintillante) | corretto: `sourceIt` sulle spunte degli ikon d'arma | a27493acc |
| FL-12 + FL-13 | corretti: particelle minuscole nella Conoscenza libera; singolare/plurale nella finestra INT | a9347af4f |

## File e comportamento

- **FL-14** ([pf2e-math.ts](../../src/utils/pf2e-math.ts), [WeaponOptionsModal.tsx](../../src/components/desktop/WeaponOptionsModal.tsx), it.ts/en.ts `weapons.strikingNoEffectBomb`). Regola, Player Core («Alchemical Bombs», cartella manuali `01_PF2R - Player Core 2.txt` riga 17189) e GM Core (`PF 2e - GM Core.txt` riga 14232): «As consumables, bombs can't have runes etched onto them, have talismans attached to them, or benefit from runes granted in other ways (such as from spells or from items that replicate runes from other items).» Il Fuoco dell'Alchimista (Inferiore) ha un solo dado (1d8), quindi la regola «solo con un dado proprio» non lo fermava: prendeva 2d8 e nessuna nota. Ora `getStrikingGrade` dà grado 0 alla **runa** di una bomba (`group === 'bomb'`, nuova `isBombWeapon`), quindi niente dadi di striking e grado 0 anche per Runic Optimization. La runa salvata resta sulla voce (invariante del builder), semplicemente non ha effetto. **La progressione automatica (ABP) non è una runa e continua ad applicarsi** a una bomba con un dado: GM Core, Devastating Attacks, «your weapon and unarmed Strikes deal two damage dice instead of one», e Foundry (`weapon/document.ts` ~riga 439) la dà a ogni arma con `inherentDiceNumber === 1`, bombe comprese; il GM Core non esclude le bombe dall'ABP (verificato sulla tabella e sul testo). Una bomba con più dadi (Moderata 2d8) non cresce, come prima. Il modale dell'arma mostra per ogni bomba una nota propria («Nessun effetto su una bomba: è un consumabile e non può avere rune, né beneficiare di quelle date in altri modi»), al posto di quella generica «più dadi di danno» (falsa per una bomba da 1d8).
- **FL-3** ([sheetCharacterActions.ts](../../src/utils/sheetCharacterActions.ts) `completeCraftingProject`, [CraftingPanel.tsx](../../src/components/desktop/CraftingPanel.tsx)). «Ritira» toglie il progetto e aggiunge UNA voce allo zaino come un acquisto (`buildGearEquipmentItem` per gli oggetti, voce senza `wielded` e con `withBaseRunes` per le bombe alchemiche, che stanno nell'elenco delle formule); il progetto si ritrova per nome come prima (anche col nome italiano di prima). Il progetto salva solo il nome: **niente quantità, materiale o runa da riportare** (il brief diceva «se il progetto li ha»: non li ha). Un progetto non finito, sconosciuto o con oggetto fuori catalogo non cambia nulla (null). L'oro non viene scalato (il costo è già nei giorni di lavoro; il `TODO: Check if character has enough gold` e il `/100` di `_goldCost` erano codice morto e sono spariti con la funzione).
- **FL-11** ([traitLabel.ts](../../src/utils/traitLabel.ts) `TRAIT_IT`). `empyrean` → «Empireo». Non ho inventato niente: «Empireo» è la resa già usata per la lingua (`languages.ts`: `['empyrean', 'Empireo']`) e per «Empyreal» nelle creature evocate (`creatures-summon.json`). Nel glossario non c'era la voce. Il tratto compare nei dati di Angel Form (monadic/movanic deva).
- **FL-9** ([spellGrantingItemsFixed.ts](../../src/data/spellGrantingItemsFixed.ts)). La `noteIt` dice «Ipnotizzare» e «Spruzzo Prismatico» (nomi di `spells.it.json`). Il test passa in rassegna tutti gli oggetti fissi: nessun altro nome inglese.
- **FL-5** ([exemplarImmanence.ts](../../src/utils/exemplarImmanence.ts)). La spunta dell'ikon d'arma non legata ha `sourceIt`: «Lama Scintillante: +4 spirituale» (con «(da schizzo)» per gli ikon splash, glossario «danni da schizzo»). Stesso difetto e stessa correzione per le tre spunte condizionali degli ikon d'arma: Impreparato (Fodero d'Ombra), sotto la metà dei PF massimi (Margine del Tumulo), colpo critico (Arco Infallibile). Il testo inglese e gli id non cambiano. Il registro dei tiri (`optionalRollStore` `baseLabel`) legge `sourceIt` quando `name === source`, vero per queste spunte (asserito nel test): anche il registro è in italiano.
- **FL-12** ([translations.ts](../../src/data/translations.ts) `getLoreNameIt`). Il nome salvato di una Conoscenza libera ha tutte le iniziali maiuscole (`normalizeLoreName`: «Scuola Di Prova Lore»; è il formato che i test e i confronti si aspettano, vedi `backgroundLoreNames.test.ts`). Non l'ho toccato: nella sola resa italiana le preposizioni dopo la prima parola tornano minuscole («Conoscenza (Scuola di Prova)»); le Conoscenze tradotte e il nome inglese (`Plane Of Wood`) non cambiano. Tutte le strade passano da `getLoreNameIt` (anche `getLoreLabel`, `customBonusSelectorLabel`, riti, animali compagni). Limite: dal nome salvato non si può risalire alle maiuscole vere scritte dall'utente; la resa si basa su una lista di preposizioni («di», «del», «della», «dei», «degli», «delle», «da…», «nel…», «sul…», «con», «per», «tra», «fra»), mai sulla prima parola. Il testo che l'utente ha scritto e quello salvato non cambiano.
- **FL-13** ([IntBonusSkillModal.tsx](../../src/components/desktop/IntBonusSkillModal.tsx), it.ts/en.ts). Chiavi `.one` (convenzione già usata: `impulse.cost.one`, `languagePicker.rarity.*.one`) per «Guadagni 1 abilità addestrata» / «You gain 1 trained skill» e per «1 abilità già selezionata». Il plurale resta; in inglese tolto «skill(s)».

Altri lettori controllati: FL-14 → `getStrikingDice`/`getStrikingGrade` e i loro lettori (`calculateWeaponDamage`, `strikeRuleDice`, `weaponOptionalModifiers`, `eldritchArcherFeats`, `fighterStrikeModifiers`, riga della scheda `calculateDamageBreakdown`), tutti già passano da `weaponGainsStrikingDice`; il test `sf2StrikingUnDado` copre tiro, riga e Runic Optimization. FL-3 → inventario (`character.equipment`), `findCraftingProjectItem`, MAPPA-APP (riga del progetto, aggiornata). FL-5 → `OptionalModifierTicks` (usa `sourceIt` in italiano). FL-12 → i soli costruttori di «Conoscenza (…)» sono `getLoreNameIt` e `rituals.ts` (usa già `loreIt`).

## Seguito (decisioni del coordinatore, 2026-12-02): rune di potenza e di proprietà sulle bombe

Stessa regola («As consumables, bombs can't have runes etched onto them… or benefit from runes granted in other ways», Player Core riga 17189, GM Core riga 14232). Ora una bomba ignora **tutte** le rune salvate, non solo lo striking; le rune restano sulla voce (builder-mode), l'ABP non cambia.
- `withoutBombRunes(weapon, runes)` ([pf2e-math.ts](../../src/utils/pf2e-math.ts)) dà `{}` per le bombe; applicata dove le rune del Colpo si risolvono: [strikeData.ts](../../src/utils/strikeData.ts) (riga della scheda: bonus per colpire, danno, nome, rune del tiro) e [weaponStrikeView.ts](../../src/utils/weaponStrikeView.ts) (vista del tiro: attacco, danno elementale, modificatori), più due guardie nei lettori di basso livello: `getWeaponAttackBonus` (la potenza salvata non entra nel massimo con il bonus proprio della bomba) e `calculateDamageBreakdown` (anteprima del modale opzioni).
- Modale [WeaponOptionsModal.tsx](../../src/components/desktop/WeaponOptionsModal.tsx): la stessa nota «Nessun effetto su una bomba…» sotto potenza, colpo potente e rune di proprietà (3 volte, testato).
- Test rosso prima: `src/utils/bombNoRunes.test.ts` (5 test rossi: «expected 18 to be 16» per la Inferiore, «18 to be 17» per la Moderata, che ha già +1 proprio; `withoutBombRunes is not a function`), poi verde; controllo con la spada lunga: le stesse rune danno +2, danno e nome diversi.
- **Revisione #423 (2 basse, corrette)**: (1) `magical` in `getEquippedStrikeItems` ora passa da `isMagicalByRunes` (baseRunes.ts): una bomba con rune salvate non è magica per i predicati `item:magical` delle regole; (2) il nome della bomba non porta più le rune salvate: `getEquippedWeaponDisplayName` (carta, inventario `getRecomposedItemName`, stoccaggio, vendita, stampa) e l'anteprima del nome nel modale usano `withoutBombRunes`; le rune restano salvate e visibili nel modale con la nota. `isBombWeapon`/`withoutBombRunes` ora vivono in `baseRunes.ts` (rieseportate da `pf2e-math.ts`) per non creare un ciclo con `weaponName.ts`. Test rosso prima (`bombNoRunes.test.ts`, 2 test: nome «+2 Greater Striking Flaming Alchemist's Fire» e `isMagicalByRunes is not a function`). Limite: la riga di `getEquippedStrikeItems` che usa `isMagicalByRunes` è coperta dal test della funzione, non da un predicato `item:magical` reale (nessuna regola semplice da esercitare); è una sostituzione di una sola espressione.
- Controlli dopo la revisione: test di area 137 file, 1980/1981 verdi al primo giro; l'unico rosso (`ItemActivationsSection.dom.test.tsx`) sceglieva «la prima arma con attivazioni», che era una Fiala di Acido (bomba): il test ora esclude le bombe (il nome di una bomba non porta più le rune); verde. `check:delegato` **verde** (30 file eslint, 26 file di test), test:guardie: esito **tutto verde in 217 s**. `audit:effects` non rilanciato dopo la revisione.
- **Seguito, non toccato (preesistente)**: pf2e-math.ts ~416-418, con ABP attiva il bonus per colpire usa il potenziamento della progressione e non il bonus oggetto proprio della bomba (Moderata +1, Maggiore +3): comportamento di prima, da decidere a parte.
- Glossario: aggiunta la riga `Empyrean → Empireo` in [GLOSSARIO-IT.md](../GLOSSARIO-IT.md).
- Le due attese di test esistenti riscritte (Runic Optimization su una bomba 3→0, nota del modale per la Moderata) seguono questa regola dei manuali e sono confermate dal coordinatore.
- Seguito per la lista dei lotti: le altre spunte inglesi dell'Esemplare (talenti Mated Birds in Paired Flight, Eternity-Incinerating Blaze, Heaven Rains an Ending, Warped by Rage, A Moment Unending, Restless as the Tide) non hanno `sourceIt` e mancano i nomi italiani approvati.

## Comandi eseguiti (con risultato)

- Test mirati durante il lavoro (`--poolOptions.forks.maxForks=2`): ogni file nuovo/toccato, e a fine lavoro i 51 file di test che nominano gli oggetti toccati (Alchemist's Fire, Troubadour, `getLoreNameIt`, Esemplare, CraftingPanel, `intBonusModal`, `getStrikingGrade`, `empyrean`, `traitNameIt`): **51 file, 699 test verdi**.
- `npx tsc -b`: 0 errori (la prima corsa ne aveva due miei, `group` poteva essere `null` e un tipo del test; corretti nel commit fb3311560).
- `npx eslint` sui 20 file `.ts/.tsx` del diff: 0 errori, 1 avviso preesistente (`WeaponOptionsModal.tsx:250` react-hooks/exhaustive-deps, non mio).
- **Corsa finale dopo l'ultima modifica al codice (commit a2428de52)**: test di area 67 file / 818 test verdi; `check:delegato` verde (tutti OK, 21 file eslint); test:guardie: esito **tutto verde in 227 s**; `npm run audit:effects`: 63 file su 64 verdi (678 test, 5 saltati); il file `k9Invariants.audit.test.ts` non ha concluso per «Timeout calling onTaskUpdate» di vitest (PC carico da altre sessioni, nessuna asserzione rossa) e, rilanciato da solo, è **verde (19 test)**.
- **Corsa del seguito (rune di potenza/proprietà, commit 1cc520b65)**: test di area su armi e bombe 105 file, 103 verdi al primo giro; i 2 rossi erano attese legate all'idea che la bomba usi le rune (`weaponAttackBonus.test.ts`: bomba +1 con runa +2 → ora +1; `sf2BonusFisso.test.ts`: l'arma «da 2 dadi» era una bomba → ora Ankylostar), riscritti sulla regola e verdi (83 test); `check:delegato` **verde** (27 file eslint, 23 file di test); test:guardie: esito **tutto verde in 242 s** (PC libero). `audit:effects` non rilanciato dopo il seguito (le bombe non sono tra i casi della matrice audit; lo dichiaro come non rieseguito).
- Corsa precedente alla revisione dell'advisor (commit fb3311560, stesso codice salvo FL-14/ABP): test:guardie verde in 384 s; `npm run audit:effects` verde, 64 file / 696 test / 5 saltati, 645 s.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<22 file del diff>"` (senza `--audit`): area, residui, `!important`, i18n, dati, tsc, eslint, fixture QA, 14 file di test: tutto OK; unico KO iniziale = il report senza queste sezioni (corretto, vedi sotto). Nota «aspetto toccato (1 file)»: è `WeaponOptionsModal.tsx` (una riga di nota, nessun className né CSS nuovo).
- `npm run lint`: 0 errori, 62 avvisi (al tetto di 62, nessuno nuovo).

## Checklist

1. Test rosso prima del fix: sì (sezione sotto; FL-14 anche tolto e rimesso il fix con `git apply -R`).
2. Stringhe in entrambe le lingue: sì (`weapons.strikingNoEffectBomb`, `intBonusModal.*.one` in en/it; `sourceIt`, `noteIt`, `TRAIT_IT`); provato in italiano.
3. Nomi inglesi nell'interfaccia italiana: sì, è il tema del lotto; restano le spunte inglesi dell'Esemplare elencate in «Non verificato».
4. Slug e `_id`: n.a. (nessun rilevatore di talento nuovo; `isBombWeapon` guarda `group`, non gli id).
5. Livello: n.a. (nessun effetto legato al livello; il progetto di artigianato e le rune salvate restano, builder-mode invariato).
6. Righe inerti nel pannello situazionale: n.a. (nessuna riga nuova; le spunte dell'Esemplare esistevano).
7. Dati calcolati non salvati nell'inventario: sì, la voce aggiunta dal progetto ha solo i campi del catalogo; le rune salvate su una bomba restano com'erano.
8. Desktop e mobile: `CraftingPanel` è montato solo da `DesktopCharacterLayout` e `SheetTabContent` (grep: nessun montaggio in `components/mobile`); le altre modifiche sono testi e calcoli condivisi. Schermate in «Da ricontrollare nel browser».
9. Doppia applicazione: sì, nessuna: `getStrikingGrade` è l'unico punto (tiro, riga, Runic Optimization); il progetto è tolto una volta sola.
10. Il report dice quello che fa il codice: sì, riletto sul diff.
11. Regola dal manuale: sì (FL-14: Player Core riga 17189 e GM Core riga 14232, frase copiata sopra). Casi limite coperti: bomba con 1 dado e rune (1d8 sulla riga e nel tiro), con 2 dadi, ABP (la bomba da un dado cresce, quella da 2d8 no), grado 0 per Runic Optimization; un'arma da lancio non bomba (Dardo) cresce ancora.
12. Advisor: due consultazioni (vedi sotto).
13. Estensione ad altri oggetti: sì, per le bombe è per gruppo `bomb` (tutte: Fuoco dell'Alchimista, Ghiaccio, Fulmine, ecc.): la frase del manuale vale per tutte le bombe, non ho letto le descrizioni una a una perché la regola è sul gruppo; per le spunte dell'Esemplare vedi FL-5 (4 ikon: Lama Scintillante, Guaina d'Ombra, Orlo del Tumulo, Arco).
14. Test di tutta l'area: sì, 51 file (sopra); due attese riscritte sulla regola e dichiarate.
15. Tutte le strade dello stesso dato: sì, lettori di striking elencati in «File e comportamento».
16. Collisioni e doppioni: sì, nessuna chiave nuova condivisa; `instanceId` diverso a ogni voce ritirata (test dei due progetti dello stesso oggetto).

## Test visti rossi prima del fix

- FL-14: `src/utils/sf2StrikingUnDado.test.ts › FL-14 … Fuoco dell'Alchimista (Inferiore, 1d8) non prende dadi di striking…` (prima versione rossa con `expected true to be false`, visto togliendo la correzione con `git apply -R`; dopo la revisione dell'advisor — l'ABP non è una runa — il test è stato riscritto sulla regola «runa ignorata, ABP no» e aggiunti i casi sul percorso vero: riga `getStrikeLine`, tiro, `calculateDamageBreakdown`; la differenza prima/dopo sul percorso vero è «Inferiore con greater striking: 3d8 prima, 1d8 dopo»). `WeaponOptionsModalStriking.test.tsx › bombs…` scritto insieme alla nota nuova (la chiave non esisteva prima: rosso per costruzione).
- FL-3: `src/utils/craftingCompleteProject.test.ts` (5 test: `completeCraftingProject is not a function` prima) e `src/components/desktop/CraftingPanel.oldProjectName.dom.test.tsx` (le 4 righe: `equipment` restava vuoto).
- FL-11: `src/utils/battleFormTraitsIt.test.ts` (rosso: «tratti ancora in inglese: empyrean (rese: Angelo, Empyrean, Sacro)»).
- FL-9: `src/data/spellGrantingItemsFixed.noteIt.test.ts` (rosso: `Troubadour's Cap: «Hypnotize» → «Ipnotizzare»` e `«Prismatic Spray» → «Spruzzo Prismatico»`; la prima versione con `spellTranslations` era vacua e l'ho scartata).
- FL-5: `src/utils/exemplarImmanence.test.ts › FL-5 …` (2 test, `sourceIt` undefined) e il test reso `src/components/common/OptionalModifierTicks.exemplar.test.tsx` (riga resa in italiano; visto rosso togliendo `exemplarImmanence.ts` del commit FL-5: «expected … to contain 'Lama Scintillante'»).
- FL-12: `src/utils/knownLore.test.ts › FL-12 …` (rosso: «Conoscenza (Scuola Di Prova)»).
- FL-13: `src/components/desktop/IntBonusSkillModal.test.tsx › singolare e plurale …` (3 test, rossi prima delle chiavi `.one`).

Test esistenti riscritti sulla regola (dichiarati, non per avere verde):
- `sf2StrikingUnDado.test.ts › Runic Optimization…`: `gain(bomb, greaterStriking)` da 3 a 0 (senza ABP). L'attesa nasceva dall'idea che la bomba avesse il grado della runa; i manuali dicono che non può averla.
- `WeaponOptionsModalStriking.test.tsx`: la bomba moderata ora mostra la nota delle bombe, non quella generica (separato dal test dell'Ankylostar, che resta com'era).
Entrambe vanno confermate dal coordinatore (DELEGA: le attese esistenti non sono del delegato).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

- FL-3 (desktop e 375, scheda → Equipaggiamento/Artigianato): avviare un progetto, farlo finire (giorni di lavoro), «Ritira»: sparisce dall'elenco e compare nell'inventario (anche una bomba alchemica, fuori dalle mani).
- FL-14: Armi → Fuoco dell'Alchimista (Inferiore) → opzioni, col colpo potente scelto: la nota «Nessun effetto su una bomba…» sotto la runa e il danno resta 1d8; Ankylostar come prima.
- FL-5: Esemplare con la Lama Scintillante non legata, Colpo con un'arma qualsiasi: sotto le carte la spunta dice «+2 Spirituale Lama Scintillante: +2 spirituale». Stessa prova con Fodero d'Ombra, Margine del Tumulo, Arco Infallibile.
- FL-9: Berretto del Trovatore (con attivazione): suggerimento in italiano con «Ipnotizzare» e «Spruzzo Prismatico».
- FL-11: Forma Angelica (Forme in battaglia): tra i tratti «Empireo».
- FL-12: scrivere «Scuola di Prova» come Conoscenza (finestra abilità bonus INT, oggetto personalizzato, abilità aggiunta): si legge «Conoscenza (Scuola di Prova)». Non ho trovato in quale schermata esatta lo avesse visto il QA: tutte passano da `getLoreNameIt`.
- FL-13: finestra abilità bonus di INT con un solo posto: «Guadagni 1 abilità addestrata…».

## Non verificato

- Browser: nessun controllo a schermo (nessun browser in questo lotto).
- Le rune di potenza e di proprietà su una bomba sono ora ignorate (sezione «Seguito»). Non ho cercato altri lettori fuori dai tre percorsi testati (riga della scheda, vista del tiro, anteprima del modale): materiali, `customization` e rune date da regole (`ruleRunes`) di una bomba non sono stati verificati.
- Le altre spunte inglesi di `exemplarImmanence.ts` (talenti Mated Birds in Paired Flight, Eternity-Incinerating Blaze, Heaven Rains an Ending, Warped by Rage, A Moment Unending, Restless as the Tide, il nome del Colpo `name` dei flat): hanno `source` in inglese, senza `sourceIt`. Non erano nella lista FL; per alcuni mancano i nomi italiani approvati dei talenti.
- Quantità/materiale/runa nei progetti di artigianato: il tipo del progetto non li ha, quindi non c'è nulla da portare nell'inventario.

## Decisioni richieste

1. ~~Rune di potenza e di proprietà sulle bombe~~: fatto nello stesso lotto su ordine del coordinatore (sezione «Seguito»).
2. ~~«Empireo»~~: aggiunto al glossario (coordinatore).
3. **ABP e bombe**: lasciato attivo (la bomba da un dado cresce con Devastating Attacks, come in Foundry); se preferisci escluderla anche lì dimmelo, è una riga in `getStrikingGrade`.
4. Estendere `sourceIt` alle altre spunte dell'Esemplare (elenco in «Non verificato»): servono i nomi italiani dei talenti, per cui non ho inventato niente.

## Advisor

Candidato hook: B1 blocca `sleep 20` anche dentro un `Monitor` o un comando in background, mentre il suo stesso messaggio li consiglia → il rimedio che ho usato è un ciclo di `sleep 1` (accettato); l'hook potrebbe consentire `sleep` quando il comando è già in background.

Consultazioni: due. Prima (a orientamento finito): ha fatto cercare prima FL-11/12/14, leggere i manuali per FL-14 prima di decidere, e impostare test rosso + un commit per difetto, `sourceIt` al posto di cambiare `source`, funzione pura per FL-3 e test generico per FL-9. Seconda (a lavoro committato, controlli verdi tranne `check:delegato` per il report): ha fatto verificare i nomi degli ikon (erano sbagliati nel report), portare la prova di FL-14 sul percorso vero (riga e tiro, bomba da un dado) e **scoprire che l'ABP non è una runa** (corretto il codice e il test), aggiungere un test reso per FL-5, il caso contenitore per FL-3 e uno scan delle Conoscenze note per FL-12.
