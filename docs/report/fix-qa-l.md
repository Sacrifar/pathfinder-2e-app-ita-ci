# Fix QA giro L: tre basse del Colpo Magico

## Esito
Fatto. Branch `claude/fix-qa-l` (base `origin/lavoro/migliorie-6` 2b256921e), PR in bozza. Corrette le tre anomalie e estesa la guardia che non le vedeva.

## Le tre anomalie
- **(a) Tab Armi del Magus, «Spellstrike Devastante: Emanazione di 5 ft…».** Le righe vengono da `getSpellstrikeFeatEffects` (`src/utils/magusFeatEffects.ts`), oggetti con `nameIt`/`textIt`/`sourceIt` scritti a mano. Corretti nello stesso percorso: nomi dei talenti «Colpo Magico Devastante / Meteorico / Distraente / in Affondo» (come in `feats.it.json`), «Colpo Magico Frantumante» (nei dati era «Incantocolpo Frantumante»: allineato anche `feats.it.json`, riga 3057), distanze con `formatDistance(…, 'it')` («Emanazione di 1,5 m», «emanazione di 3 m» per Sguainare la Luce della Spada), «Colpo Magico in mischia con spada», «Colpo Magico con bastone», «Tensione Superficiale … primo Colpo Magico». Stesso percorso, altri file: `magusSpellstrikeStrike.ts` (`sourceIt`: «Colpo Magico: …», «Colpo Magico Travolgente: ignora resistenza…»), `magusHybridStudy.ts` (2 descrizioni: «Il Colpo Magico può essere un Colpo a distanza…»).
- **(b) Tab Azioni, «Double Spellstrike» in inglese.** `ActionsPanel` mostra `actionNameTranslations[nome] || action.nameIt || action.name`; l'azione di classe «Double Spellstrike» (`actions/class/magus/double-spellstrike.json`) non aveva voce in `actions.it.json` (la voce «DOPPIO COLPO MAGICO» è la riga `SpellstrikeRow` con la chiave `spellstrike.double`, un'altra cosa). Aggiunto `"Double Spellstrike": "Doppio Colpo Magico"` in `actions.it.json`. Nessuna voce duplicata: è la stessa azione, ora tradotta.
- **(c) «Bastone Colpo Magico» base.** Nel file giusto era `equipment-combat.it.json` riga 960 (la 1047 del report L2 era Maggiore/Superiore): «Un bastone del colpo incantato» → «Un bastone Colpo Magico».

## Perché la guardia non li vedeva (limite) e come l'ho estesa
Le guardie del lotto L2 guardavano ternari sulla lingua, `.name`/`.description` nel JSX, valori di `it.ts` e chiamate JSX. Le righe di (a) sono letterali in proprietà `…It` (`nameIt`, `textIt`, `sourceIt`, `descriptionIt`) di oggetti restituiti da funzioni: nessuna guardia le leggeva. Inoltre `Spellstrike` non era ancora nella lista delle parole inglesi quando le scrissi, e nessuna guardia cercava i piedi («5 ft») nel codice italiano. (b) è un dato mancante (azione senza nome italiano), non un testo nel codice: nessuna guardia confrontava i nomi delle azioni con le traduzioni.
- Nuova guardia `src/utils/italianLiteralPropsScan.test.ts` (in `test:guardie`): AST, ogni proprietà il cui nome finisce in `It` (con maiuscola: nameIt, textIt, sourceIt, descriptionIt, labelIt…) in tutto `src` (esclusi test, dati pf2e, dizionari); segnala parole inglesi di gioco (anche minuscole: blast, feat, vessel) e distanze in piedi, anche in template, dopo `.trim()` o in ternari. Test sintetici: vede «Spellstrike Devastante» e «5 ft», non il testo pulito né proprietà non «…It».
- Nuovo test `src/data/magusItalianNames.test.ts`: ogni azione con «Spellstrike» ha un nome italiano «Colpo Magico» (rosso senza la voce di `actions.it.json`: «expected 'Double Spellstrike' to match /Colpo Magico/»).
- Nuovo test in `magusStudyStrikes.test.ts`: nome e testo italiani dei talenti (Devastante «Emanazione di 1,5 m», in Affondo, niente «Spellstrike» né `ft`).
- Risultato della guardia estesa sul codice esistente: **50 voci prima** (13 del Magus, 1 di `rogueRacket.ts`, 36 altre). Corrette: le 13 del Magus + `rogueRacket.ts` («feat» → «talento», 3 occorrenze). **Restano 36 voci in whitelist motivata** (non del Colpo Magico): 30 nomi di giunzioni del Cineticista ancora inglesi (`classSpecializations.ts`), «booming blast» tra parentesi (voluto), 3 «abilità di Lore» in `translations.ts` (da confermare), «Air blast» e «vessel» in `animistApparitions.ts` (da correggere): sono follow-up per il coordinatore.

## Chiusura delle voci in whitelist (richiesta del coordinatore)
Una riga per gruppo (le 36 voci erano testo inglese visibile):
- 30 nomi delle giunzioni del Cineticista (`classSpecializations.ts`, 6 elementi × 5): ora «Aria/Terra/Fuoco/Metallo/Acqua/Legno: Giunzione impulso / Giunzione aura / Colpo critico / Resistenza elementale / Giunzione abilità», con i nomi già in `it.ts` (`kineticist.junction.*`, `traits.*`) e `classSpecializationDescriptionsIt.ts`.
- 3 «abilità di Lore» (`translations.ts`: Tradizione Bardica ×2, Investigatore del Sottosuolo) → «abilità di Conoscenza» («al posto di un'abilità di Conoscenza» per l'Investigatore).
- «vessel» (`animistApparitions.ts`, Invocazione della Danza) → «un Incantesimo del Vaso».
- «booming blast» (`classSpecializations.ts`, Magus/Gunslinger Spellstrike a fuoco): non era voluto, `translations.ts` ha già «Esplosione Rimbombante»; descrizione ora «Incantesimo di confluenza: Esplosione Rimbombante.»
- «Air blast» (`animistApparitions.ts`, attacco dell'avatar «Volontà dei Venti»): NON è l'Esplosione Elementale del Cineticista e non esisteva un nome italiano. Decisione del coordinatore (provvisoria, da confermare dall'utente): «Esplosione d'Aria»; nello stesso avatar «Will of the Winds» → «Volontà dei Venti» e «Thunderclap» → «Tuono Fragoroso». Aggiunti a `docs/GLOSSARIO-IT.md` con la nota.
- Whitelist finale della guardia: **vuota** (nessuna voce).

## Revisione di #237 (1 bassa: testi misti nelle righe toccate)
- Corretti i 4 casi indicati: `magusHybridStudy.ts` (Scintilla Volatile: «arma da fuoco concussiva», «Ottieni Cascata di Ricarica»); `magusSpellstrikeStrike.ts` («Scintilla Volatile (concussivo)»); `magusFeatEffects.ts` («+N di stato», «letale d8»).
- Guardia `italianLiteralPropsScan` estesa: (1) parole funzionali inglesi (the, your, with, and… condivise con `itDictionaryEnglishScan`, ora in `localizedTextAst.ts`); (2) tratti di arma e di regole inglesi ricavati da `TRAIT_IT` (deadly, fatal, reach, finesse, thrown, forceful, sweep, backswing, parry, disarm, trip, shove, grapple, propulsive, volley, twin, nonlethal, attached, razing, concussive, melee, ranged, splash, backstabber; agile e versatile restano uguali in italiano) e tipi di bonus (status, circumstance, untyped, «item bonus»); (3) anche le variabili `…It` di testo (`const bonusIt = …`), non le tabelle con chiavi inglesi. Il valore di una proprietà conta, il nome no.
- Rosso prima: 28 voci (+ il caso `bonusIt` ‘status’ visto solo con le variabili). Corrette tutte; una riga per gruppo:
  - Tratti nelle descrizioni del Magus/Ladro/Guerriero/Alchimista, con le traduzioni di `TRAIT_IT`: backstabber → «pugnalata alle spalle», forceful → «vigorosa», parry → «parata», reach → «portata», trip → «sgambetto», grapple → «lotta», Disarm/Grapple/Trip (azioni) → «Disarmare, Lottare, Sgambettare» (`classSpecializations.ts`, `magusHybridStudy.ts`); finesse → «accurata» (`rogueRacket.ts`, 3 descrizioni); volley → «raffica» (`fighterStanceSystem.ts` descrizione e benefici, `translations.ts`); splash → «schizzo» (4 talenti dell'Alchimista in `translations.ts`, anche il nome «Schizzo Calcolato»); melee → «in mischia» (4 descrizioni in `translations.ts`); «Backstabber» → «Pugnalata alle spalle» (`weaponTraitTicks.ts`).
  - Per «concussive» ho seguito l'indicazione del coordinatore («concussiva», «concussivo»), non `TRAIT_IT` («Contundente»), che confonderebbe con il danno contundente nella stessa frase.
  - `pf2e-loader.ts`: «Vista through Clouds and Liquids» (abilità del famiglio) → «Vista attraverso Nuvole e Liquidi».
  - `spellGrantingItemsFixed.ts` (Vischio Primevo, 2 note): «Runic Weapon / Runic Body … One with Plants» → «Arma Runica / Corpo Runico … Unione con le Piante» (nomi di `spells.it.json`).
  - In whitelist (1, motivata): `typeIt: 'impulse'` di `kineticistPlanChoices.ts` (chiave interna, mai mostrata).
- Test: nuovi casi sintetici nella guardia (deadly, concussive, `bonusIt` status, parole funzionali; puliti: «letale, di stato, accurata, portata» e le tabelle con chiavi inglesi).

## Tratto «Concussivo» (decisione del coordinatore, provvisoria)
Un solo nome per il tratto concussive: **«Concussivo»** (era «Contundente» in `TRAIT_IT`, `traitLabel.ts` riga 70, che si confonde col tipo di danno). Una riga per posto: `traitLabel.ts` (`TRAIT_IT` è l'unica mappa dei tratti con «concussive»); `classSpecializationDescriptionsIt.ts` (Colpo Smussato dell'Inventore: «i tratti concussivo e sgambetto a distanza»); `equipment-combat.it.json` righe 886 e 1056 (due armi da fuoco stellari: «pugnalata alle spalle, concussivo, kickback e fatale d12» e «pugnalata alle spalle, concussivo e fatale d12»; `kickback` non ha traduzione in `TRAIT_IT`, lasciato); `magusHybridStudy.ts` e `magusSpellstrikeStrike.ts` già «concussiva/concussivo». Non toccati: i nomi di abilità dei mostri «Colpo Contundente», «Sparo Contundente», «Pugno Contundente» (nomi, non il tratto) e «Gemma Concussiva». Annotato in `docs/GLOSSARIO-IT.md`. Test: `traitLabel.test.ts`, carta di un'arma da fuoco con il tratto (etichette italiane con «Concussivo», senza «Contundente»); scritto dopo la mappa, quindi non visto rosso.

## Tratto «Contraccolpo» (decisione del coordinatore, provvisoria)
`kickback` non era in `TRAIT_IT`: aggiunto `kickback: 'Contraccolpo'` (`traitLabel.ts`), usato nella frase della Cometa di Ghosthand (`equipment-combat.it.json` 886: «pugnalata alle spalle, concussivo, contraccolpo e fatale d12»), aggiunto alla lista dei tratti della guardia e al glossario («da confermare dall'utente»). Controllate le due armi stellari e le frasi toccate: nessun altro tratto inglese (l'unica parola inglese rimasta è «(Earthfall)» tra parentesi dopo «Caduta della Terra», un glossario voluto). Test: `traitLabel.test.ts` ora verifica «Contraccolpo» e che nessun tratto dell'arma da fuoco resti uguale allo slug inglese.

## Seconda revisione di #237 (tratti d'arma, «Concussiva»)
- `TRAIT_IT` (`traitLabel.ts`): `tethered` «Vincolata», `hampering` «Ostacolante», `tearing` «Lacerante» (provvisori); `concussive` ora **«Concussiva»** (femminile come Accurata/Vigorosa); nei testi l'accordo segue il nome: «tratto concussivo», «tratto vincolato», «tratti ostacolante/lacerante». Glossario con nota «da confermare dall'utente».
- `classSpecializationDescriptionsIt.ts` (Weapon Innovation dell'Inventore), 4 posti: «il tratto vincolato» (tethered), «i tratti ostacolante, sgambetto e versatile P», «disarmo, ostacolante e non letale», «lacerante, sgambetto e versatile S».
- Guardia: `englishRuleWordPattern(traitIt, dataSlugs)` include anche gli slug dei tratti d'arma presenti nei dati (`getWeapons()`) che non hanno voce in `TRAIT_IT` o l'hanno diversa; esclusi i gruppi che non sono tratti d'arma (ascendenze, elementi, energie, tradizioni: dalla configurazione Foundry e da `getAncestries()`) e le parole che esistono in italiano («brace»). Trovati con la guardia estesa 3 testi dell'Esemplare (`exemplarIkons.ts`, `transcendenceIt`) con i tratti in inglese tra parentesi: corretti tutti i 14 elenchi di tratti (concentrazione, emozione, mentale, visivo, guarigione, vitalità, predizione, aura, manipolazione, forza, spirito).
- **Da segnalare (non toccato):** nei dati ci sono tratti d'arma senza voce in `TRAIT_IT` (slug con almeno 2 armi): `fatal-aim` (8), `ranged-trip` (7), `relic` (6), `inhaled` (4), `cobbled`, `recovery`, `double-barrel`, `clockwork`, `injection`, `resonant` (3-2); sulla scheda compaiono con il nome inglese capitalizzato. Servono i nomi italiani: da decidere.
- Test: `traitLabel.test.ts` verifica «Concussiva» e le tre nuove etichette; tsc e 30 file di test verdi (210 test).

## Tratti d'arma senza nome italiano (richiesta del coordinatore)
Aggiunti a `TRAIT_IT` (sentence case, come «Mano libera»; il coordinatore li aveva proposti con le maiuscole), con la fonte:
| slug | etichetta | fonte |
|---|---|---|
| fatal-aim | Mira fatale | proposta del coordinatore (nessuna resa esistente) |
| ranged-trip | Sgambetto a distanza | già usato nel Colpo Smussato (`classFeatureDescriptionsIt/inventor.ts`, `classSpecializationDescriptionsIt.ts`) |
| relic | Reliquia | `feats.it.json` «Reliquia Santificata», `equipment.it.json` «Reliquia del Kushtaka» |
| inhaled | Inalato | «tratto inalato» in `feats.it.json` e `spells.it.json` |
| cobbled | Raffazzonata | proposta del coordinatore (nessuna resa esistente) |
| recovery | Recupero | proposta del coordinatore (nessuna resa esistente) |
| double-barrel | Doppia canna | `equipment.it.json` «Moschetto/Pistola a Doppia Canna» |
| clockwork | A orologeria | `equipment.it.json`/`backgrounds.it.json` «a Orologeria» |
| injection | Iniezione | `equipment.it.json` «Lancia a Iniezione», «Serbatoio per Iniezioni» |
| resonant | Risonante | «tratto risonante» in `weaponRunes.ts`, «Chitarra Risonante» |
Guardia a lista chiusa (`traitLabel.test.ts`, in `test:guardie`): ogni tratto d'arma dei dati deve avere una voce in `TRAIT_IT` o `traits.*` di `it.ts`, oppure una voce motivata in `UNTRANSLATED_WEAPON_TRAITS`. Restano lì solo 8 nomi di ascendenza (nomi propri: tripkee, azarketi, conrasu, vanara, kholo, ghoran, vishkanya, geniekin; in `translations.ts` «Kholo» e «Tripkee» hanno `nameIt` uguale al nome inglese). Il test della lista chiusa è stato scritto dopo le dieci voci, non visto rosso.
Altri nove, a seguire (decisione del coordinatore, provvisori): shadow «Ombra» (già «tratto ombra» in `equipment.it.json`), extradimensional «Extradimensionale», tech «Tecnologico», vehicular «Veicolare», climbing «Da scalata», training «Addestramento», infused «Infuso» (già «tratto infuso» in `actions.it.json`), versatile-spirit «Versatile spirituale», versatile-vitality «Versatile vitale»; nessuna resa esistente in `traits.*` di `it.ts` né in `translations.ts` per gli altri. Lista chiusa ora: solo le 8 ascendenze.

## Terza revisione di #237: tratti con due nomi (`traits.*` di `it.ts` contro `TRAIT_IT`)
Confronto automatico di tutte le chiavi: differenze solo su tre tratti. Vale la forma di `traits.*` (quella delle carte):
- **manipulate**: `TRAIT_IT` «Manipolazione» → «Manipolare» (decisione del coordinatore). **polymorph**: «Metamorfosi» → «Polimorfismo» (`traits.polymorph`). **overflow**: `traits.overflow` era «Overflow», `TRAIT_IT` «Sovraccarico»: qui ho portato `it.ts` a «Sovraccarico» (italiano, già in `TRAIT_IT`), contrariamente alla regola «forma di traits.*»: decisione da confermare. Concentrate, move, attack e tutti gli altri: nessuna differenza.
- Mentioni del TRATTO nei testi IT allineate (elenchi tra parentesi «(1 azione, aura, manipolare)», «tratto manipolare», «tratti concentrazione e manipolare», «tratti … polimorfismo»); la parola «manipolazione» come nome comune nella prosa NON è stata toccata. Dopo l'allineamento nessuna delle forme vecchie resta (grep `[(,] manipolazione[,)]`, `tratto manipolazione`, `tratti … metamorfosi`: 0).
| file (menzioni del tratto Manipulate prima) | n. |
|---|---|
| `data/i18n/equipment.it.json` | 228 |
| `data/i18n/equipment-combat.it.json` | 204 |
| `data/i18n/feats.it.json` | 17 |
| `data/i18n/spells.it.json` (+3 «attacco o manipolazione» trovate dalla regola) | 13 |
| `data/i18n/creatures-bestiary-texts/lotto-1.it.json` / `lotto-2.it.json` | 12 / 10 |
| `data/i18n/creatures-summon-texts/lotto-1/2/3.it.json` | 2 / 1 / 2 |
| `data/classFeatureDescriptionsIt/inventor.ts` | 3 |
| `data/i18n/actions.it.json` | 2 |
| `utils/exemplarIkons.ts`, `utils/bestiaryFamilies.ts`, `data/heritageDescriptionsIt.ts` | 1 / 1 / 1 |
| `utils/traitLabel.ts` (mappa `TRAIT_IT`) | 1 |
Polymorph «Metamorfosi» → «Polimorfismo»: ~65 menzioni in `equipment.it.json` (~29), `creatures-bestiary-texts/lotto-1/2` (18/17), `weaponRunes.ts` (3), `classSpecializationDescriptionsIt.ts`, `deities/320-399.it.json`, `spells.it.json`, `traitLabel.ts`.
- Guardia: due regole nuove in `glossario-vietati.json` (`tratto-manipolazione`, `tratto-metamorfosi`: elenchi tra parentesi e dopo «tratto/tratti») sui testi di `it.ts` e di tutti i `*.it.json`; ha trovato 4 casi in più in `spells.it.json` («tratto attacco o manipolazione» ×3, «mutaforma, veleno o metamorfosi»), corretti. Test `traitLabel.test.ts` aggiornato (era fissato su «Manipolazione»).

## Quarta revisione di #237
- `actions.it.json` (tabella di Esibirsi, «Tratti Aggiuntivi»): 4 celle «Uditivo e manipolazione» → «Uditivo e manipolare». Regola `tratto-manipolazione` estesa a «<tratto> e manipolazione» (uditivo, visivo, linguistico, olfattivo, movimento, attacco, concentrazione, emozione, mentale); aggiunta dopo la correzione, quindi non vista rossa. «metamorfosi» lasciato nella prosa (background, proteiforme).
- Overflow: «Sovraccarico» collideva con la condizione Encumbered, con l'Overdrive dell'Inventore e con `status.overloaded` → **«Traboccante»** (provvisorio, nota in glossario; coerente con «Traboccare dell'Essenza» in `feats.it.json`) in `traits.overflow` (`it.ts`), in `TRAIT_IT` e nell'unica menzione del tratto degli impulsi (`actions.it.json`: «impulso con il tratto traboccante»). Controllate le menzioni di «sovraccarico» in tutto `src`: la condizione («sei sovraccarico», `conditions.it.json`, armature/zaini), «Danno Sovraccarico»/«Sovraccarico Esperto» (Overdrive), «più sovraccarico» (Frequenza delle bacchette) e «Sovraccaricare la Vista» NON sono state toccate.

## Test rossi prima del fix
- Guardia `italianLiteralPropsScan`: rossa con le 12 righe del Magus (Spellstrike, 5 ft, 10 ft) prima delle correzioni.
- `magusItalianNames`: rosso («Double Spellstrike»), verificato togliendo la voce da `actions.it.json` e ripristinandola.
- (c): è un testo di dato (JSON), nessun test dedicato; verificato con grep che «bastone del colpo incantato» non compare più in `src`.

## Comandi eseguiti
- `npx tsc -b`: pulito; eslint sui file toccati: pulito.
- `npx vitest run` (maxForks=2): guardia nuova, `magusStudyStrikes`, `magusItalianNames`, `magusSpellstrikeStrike`, tutto `src/i18n` e `src/data/i18n`, `localizedEntityTextScan`: 137 test verdi; `src/utils/magus*`, `rogue*`, componenti Magus/Actions/Spellstrike: vedi sotto.
- `npm run test:guardie`: vedi sotto.

## Checklist
1. Test rosso prima: sì (guardia, azione). 2. Stringhe EN/IT: solo italiano modificato. 3. Nomi inglesi nell'interfaccia italiana: è il fix. 4-7, 9: n.a. 8. Desktop e mobile: n.a. (testi). 10. Il report dice quello che fa il codice: sì. 11. Regola dal manuale: n.a. 12. Advisor: non consultato. 13. Estensione: guardia su tutto `src`. 14. Test dell'area: lanciati.

## Da ricontrollare nel browser
Magus: tab Armi con Colpo Magico Devastante («Emanazione di 1,5 m»), tab Azioni («Doppio Colpo Magico» una volta sola nella lista tradotta), Sfoglia → Bastone Colpo Magico («Un bastone Colpo Magico…»).

## Non verificato
Suite completa, `test:isolated`, audit, build (coordinatore/CI). Nessun controllo nel browser.
