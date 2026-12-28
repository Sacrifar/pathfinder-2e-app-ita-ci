# Lotto K, fixture, kit QA e lista (QA «Seguiti finali 2», primo giro)

**Esito:** completato per fixture (17 corrette + 14 nuove tra varianti e copie), kit (`lib.mjs` + esempio), playbook e lista (30 righe/intestazioni). Nessun codice dell'app toccato. Restano due fixture non fatte (N-05 e gli oggetti di N-07), motivo sotto.

## File cambiati
- Spec: `src/utils/__fixtures__/qaFixturesA.ts` (Q01…Q06), `qaFixturesC.ts` (Q08, Q17a, Q17c nuova, Q18, Q20), `qaFixturesD.ts` (Q21d, Q22c/d/g/h, QLV-06, QLV-07 e QLV-13…16 nuovi), `qaFixturesF.ts` (Q27 corretta; Q10k/l/m/n, Q11b, Q14b, Q19c, Q19d, Q30b nuove), `qaFixtures.ts` (copie `-slug` dei QID, N-09).
- JSON rigenerati in `scripts/qa/fixtures/` (17 modificati, 23 nuovi) con `QA_FIXTURES_WRITE=1`.
- Kit: `scripts/qa/lib.mjs` (nuove funzioni e `launch({ width, height, lang })`), `scripts/qa/examples/fixture-livello-modale.mjs`.
- Docs: `docs/QA-PLAYBOOK.md`, `scripts/qa/fixtures/README.md`.
- Fuori dal repo: `qa-sf2-lista.md` (cartella note condivisa), 30 righe/intestazioni corrette.

## Fixture
| ID | Fatto |
|---|---|
| F-01 Q27 | `Undersea Privateer Dedication` (non Marine Marauder); `Falcata` (arma avanzata, solo addestrato); check su `Underwater Marauder` concesso e Predone assente |
| F-02 Q05 | `Monastic Weaponry` nello slot d'archetipo (gli 8 slot di classe sono pieni) |
| F-03 Q06 | `Sawtooth Grapple` + `Cutthroat Grapple` |
| F-04 Q04 | `specialization: 'instinct_giant'` |
| F-05 QLV-06 | due Pistole a pietra focaia impugnate; variante Spadaccino = nuova `QLV-07` (Stocco, Flamboyant Cruelty L8 e Deadly Grace L16 sopra livello) |
| F-06 Q22g | `Dragonet Breath` + `Inhale, Exhale!` (slug `inhale,-exhale!`) |
| F-07 Q22h | `Goring Charge` |
| F-08 Q22c | `Grave Strength` |
| F-09 Q22d | Stocco impugnato (Parata) |
| F-10 Q21d | il talento dello Psichico si chiama `Signature Spell Expansion (Psychic)` (slug `signature-spell-expansion-psychic`, `_id` C6BIHPqYiWM0wlvv): nessuna modifica al builder, basta il nome giusto |
| F-11 Q20 | 4 ikon salvati (`exemplarIkons`), scintilla sul 4°, `Hurl at the Horizon` (**il nome «Hurl Through the Horizon» della lista non esiste**) |
| F-12 Q01 | Spada lunga +1 striking impugnata (con lo Scudo d'acciaio: 2 mani); Spada bastarda +1 striking, Lancia, Balestra, Umbone dello Scudo (è un'**arma**, non un oggetto) e Brocchiere in Pronto/inventario; CA con la Full Plate verificata |
| F-13 Q02 | Balestra; il check verifica che le 5 armi siano in `equipment` |
| F-14 Q03 | `Construct Dynamo` (L12) |
| F-15 Q18 | Balestra, Pistola e Pugnale impugnati |
| F-16 Q08 | `armorClass` ricavato dalla Breastplate (+4, Des max 1, competenza dalla categoria dell'armatura): il ricalcolo NON aggiorna questo campo, la base era la Padded Armor |
| F-17 Q17a | Mutagenista (`tvdb1jkjl2bRZjSp`), Spada lunga +1 greater striking |

Nuove: N-01 `Q17c-inventore-L20` (**Full Automation è un talento di livello 20, non 17**: la fixture è a L20 e la riga 17-05b è L20), N-02 `QLV-13…16`, N-03 `Q11b` (Elfo Veggente), N-04 `Q14b` (il talento si chiama `Seneschal Witch Dedication`, non `seneschal-dedication`), N-06 `Q30b` (`skillIncreases: {3:'Thievery'}`), N-07 `Q10k/l/m/n` (Foxfire, Seedpod, Energy Beam, Sprite's Spark; senza gli oggetti), N-08 `Q19c` (5 Finalizzatori) e `Q19d` (Certain/Shared Stratagem), N-09 8 copie `QID-xx-…-slug` (generate in `qaFixtures.ts` dalle spec QID, id + 100).

**Secondo passaggio (richiesta del coordinatore): N-05 e oggetti di N-07 fatti.** `Q10o` (Hunter's Brooch ufficiale + due oggetti personalizzati Fireball e Heal + Burning Spell), `Q13c` (Harm/Heal da oggetti), `Q10q` (Lavasoul + Bleeding Canines), `Q10r` (Unholy Plate + Lion's Shield), `Q10s` (Blink Charge preparato a rango 5). Per gli oggetti che concedono incantesimi ho **esteso il costruttore** (`kind: 'custom'` + `grants` in `qaFixtureBuilder.ts`): usa `createCustomEquippedItem` dell'app, con id fissi `custom-qa-N`. `itemGrantedSpells` si ricalcola da solo dagli oggetti ufficiali investiti (Hunter's Brooch → Vitality Lash, verificato); gli oggetti personalizzati danno `spellcasting.innateSpells` con `sourceType: 'item'`. Righe lista aggiornate (SS-11, SS-22, 13-10, CC-09, CC-10, CC-13). Restano non fatte solo FA-24, FA-25, FA-29 e le altre fixture «già note» non assegnate a questo lotto.

### Q10/Q13/Q34 «preparedSlots non appaiono preparati»
QA-B2 (`qa-sf2-report-B2.md`, nota in testa) ha concluso: **non è un bug né un formato diverso**. A L20 i ranghi 1-8 sono compressi (`button.spell-rank-toggle[aria-expanded=false]`) e lo stato aperto/chiuso è salvato per PG. Il costruttore scrive già `preparedSlots` come l'app (`{ [rango]: [{ spellId }] }`), quindi non ho cambiato nulla; nel playbook c'è la regola e `expandRanks` nel kit. Nessun bug dell'app da segnalare su questo punto.

### Verifiche
- `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts` (vitest `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=3`): 983 passati, 12 saltati. Le asserzioni sui talenti nuovi sono nei `check`/`effective`/`inactive` delle spec (il test le esegue per ogni spec). Poi rilanciato in modalità verifica nello stesso giro dei test di scansione.
- `recalcIdempotent`, `printSheet`, `printLayout`, `printPages`, `printSpellsPanelParity`, `featPlanCache.recalc`: 6 file, 51 test verdi.
- `npx tsc -b`: nessun errore.
- Lint e `check:delegato`: vedi sotto.

## Correttivo (revisione: 3 alte, 6 medie, 9 basse)
Alte: Q13c ha Divine Castigation + Sarenrae sacra, check su `getSpellModificationsFor('harm'|'heal')` (la chiave è lo slug minuscolo); Q10r investe Unholy Plate (il costruttore investe ora armature/scudi con tratto `invested` equipaggiati) e controlla il Colpo Corna; Q11b ha Widen Spell + Quickened Casting e controlla `getAvailableBarSpellshapes` e l'innato. Medie: test generale «livello dello slot ≥ livello del talento» (ha trovato errori preesistenti in Q23a/Q23b, corretti: Knight Reclaimant Dedication 6, Efreeti Magic 9, Crimson Oath Devotion 14 con la sua Dedizione) e «mani impugnate ≤ 2» (Q35 impugnava 3 mani, corretto); Q10q con retaggio Naari (`_id` perché è un retaggio versatile); Q17c Innovazione Armatura con Offensive Boost; slug come il loader (parentesi tolte) in `lib.mjs` e playbook; Necromante `Q08b` per 08-09; check dei Colpi concessi per Q10k/l/m/n/q/r, innato di Q11b, `itemGrantedSpells` di Q10o. Basse: Q14b con Vampiric Feast (occulto, rango 4: «Vampiric Touch» non esiste), `addItem` con scudo e investitura, selettori del kit anche in EN e attese su condizione in `roll`, `setVariantRule` idempotente, copie `-slug` con il check originale, HP di Kitsune/Leshy/Automaton/Sprite, Q01 e Q18 a 2 mani (Q18b e Q18c come varianti), QLV-07 → `QLV-17`, nota di Q20, esempio e playbook senza Falcata.
Punto aperto: i testi EN dei pulsanti di livello su mobile (`Increase/Decrease … Level`) sono ipotizzati, non provati.

## Ricontrollo (1 alta, 4 medie, 6 basse)
Fatto dopo `git merge lavoro/seguiti-finali-2` (lotti A, B, C, H) e `generate:pf2e-data`. **Alta:** il costruttore usa `equipAndInvestArmor` ed `equipShieldFromInventory` dell'app (armorClass, investitura e limite identici); tolto il patch a mano di Q08; check: la CA di Q01 con la Full Plate coincide con 10 + Des (entro il limite) + bonus + competenza. **Medie:** il test delle mani conta le armi impugnate più la mano dello scudo (`getHandsFreeCounts` è limitato a 0..2 e non vede lo sforamento: la mano dello scudo è ricavata da una copia senza armi), Q01 impugna la Spada lunga con lo scudo e Q07 la Spada bastarda; Q17c con Muscular Exoskeleton (Offensive Boost è un privilegio di livello 9); il test «livello slot ≥ livello talento» vale anche per gli `inactive` (Double Prey di QLV-08 al 12; QFA-17 portata a L16 perché Forestall Curse e Revelation's Focus sono entrambi di livello 14). **Basse:** nessuna investitura automatica degli scudi; Q14b con Vampiric Feast di rango 3 intensificato a 4 e check di Spiritual Secret nella barra; Q23a/Q23b con Dedizioni regolari, Fey in slot di stirpe, Efreeti Magic con Naari; kit con `Loading`/`Search`, attese su condizione in `setVariantRule` e `setLevelAny`; testi (esempio Falcata, README, report); Q10r controlla anche il Colpo del Lion's Shield.

## Ultimo controllo (0 alte, 2 medie, 6 basse)
Dopo un nuovo `git merge lavoro/seguiti-finali-2` e `generate:pf2e-data`. **Medie:** Q01 e Q02 erano ingombrate per peso (Maldestro 1, −3 m): tolti gli oggetti superflui (Q01 senza Spadone, Arco corto e Pugnale; Q02 senza Spada bastarda); test generale «nessuna fixture ingombrata» salvo `encumbered: true` nella spec; il check della CA di Q01 usa le penalità vere (`calculateConditionPenalties(getEffectiveConditions(c))`, come la scheda). `addItem` del kit: `armorClass` (bonus, Des max, itemBonus) dai dati, nessuna investitura degli scudi, peso da `system.bulk`. **Basse:** Q17c con la Power Suit (`wearsInnovationArmor` → `power-suit`, check nel test); righe della lista 01-01/04/05/06/07/13/21, 07-04 (impugnare dall'Equipaggiamento, togliere lo scudo d'acciaio), LV-05, riga PG-07 e la nota sulle fixture non costruite; titolo del test senza parentesi; attese su condizione in `addEffect`, `sitToggle`, `modalTab`, `dumpTabs` (le 4 funzioni riprovate su 5181, 15/15 funzioni del kit OK; `dumpTabs` a volte trova due tab con lo stesso testo: la scheda mostra lo stesso contenuto). Nessun file dell'app toccato (`git diff --name-only lavoro/seguiti-finali-2...HEAD` solo `__fixtures__`, test, `scripts/qa`, `docs`).

## Ultimo giro (2 medie, 6 basse)
Dopo un nuovo merge di `lavoro/seguiti-finali-2` e `generate:pf2e-data` (il merge non ha cambiato nessun file fixture esistente: `git status` mostra solo i miei due file nuovi). **Medie:** 01-04 → `Q02b` (Spada bastarda a 2 mani + Balestra, senza Spadone e Lancia, sotto il limite d'ingombro senza dichiarare `encumbered`); `addItem` con uno scudo ed `equip` scrive `shieldState { currentHp, raised: false }` (PF da `system.hp.value`, tetto `system.hp.max`: `steel-shield.json` ha `hp: {max, value}`), provato in memoria e su 5181 (Q05 con Steel Shield: `shieldState.currentHp` 20). **Basse:** righe PG-01 (senza Spadone, Arco corto, Pugnale), PG-02 (senza Spada bastarda), 01-10 (Balestra), PG-17 (anche Q17c/Q17d), CC-12 (togliere la Full Plate prima), 01-06/07/13 senza «da aggiungere» (lo Shield Boss c'è); nota sull'ingombro nel docstring di `addItem`; 17-07 su una variante nuova `Q17d` (Heavy Construction, la modifica d'armatura, a L10 su L8: `hasActiveHeavyConstruction` falso a L8 e vero a L10) e non su Q17c abbassata, perché Q17c ha Manifold Modifications già al suo slot di L8.

## Advisor
Consultato **due volte in questo giro**; nei giri precedenti non l'avevo consultato (errore di processo, già detto al coordinatore).
- **Prima chiamata (prima di scegliere l'approccio):** Q02b invece di una ricetta ingombrata, variante dedicata per 17-07 dopo aver cercato `Heavy Construction` nei sorgenti, leggere `steel-shield.json` prima di scegliere il campo dei PF, cercare nelle righe di Q01/Q02 gli oggetti tolti, rigenerare e rilanciare i test SENZA `QA_FIXTURES_WRITE=1` (i giri precedenti usavano il flag, che fa passare «salvato = rigenerato» per costruzione). Fatto: Q02b, Q17d, PF dello scudo da `system.hp`, rilancio senza flag.
- **Seconda chiamata (prima di consegnare):** ha trovato che Q17d non esercitava la riga 17-07: avevo messo `Heavy Construction` a livello 10 senza leggere `getActiveWeaponModifications` (inventorWeapon.ts:71), che conta la modifica «di livello 8» solo se il talento Manifold Modifications è effettivo. Corretto: la voce sta a livello 8, il talento è preso a L10, e il check ha tre stati (L8 spenta, L10 accesa, L10 senza il talento spenta). Ha chiesto anche di aggiornare nel playbook la tabella fixture (`QLV-07` → `QLV-17`, nuove Q02b/Q17d/Q08b/Q18b/c/Q10o…s/Q13c), la riga di `addItem` (ingombro e `shieldState`) e la riga PG-02 della lista: fatto. Il grep case-insensitive sulle righe di Q01 non trova altre righe stale oltre 01-10.
Dopo la seconda chiamata: rigenerato con il flag, poi rilanciati senza flag fixture e test di scansione (1411 verdi), poi `check:delegato --audit`.

## Kit (`scripts/qa/lib.mjs`)
Nuove esportazioni: `REPO`, `findFeat`, `findItem`, `addFeat`, `addItem`, `setSpec`, `openFixture`, `curLevel`, `setLevelAny`, `setLang`, `closeAllModals`, `openClassModal`, `modalTab`, `stanceChip`, `enterStance`, `addEffect`, `sitList`, `sitToggle`, `expandRanks`, `diceTitles`, `roll`, `pageText`, `zoneText`, `overflowX`, `dumpTabs`, `diffTexts`, `setVariantRule`; `launch` accetta `width`, `height`, `lang`. Firma e riga d'uso sono nei commenti e nella tabella del playbook.

Provato contro il dev server condiviso http://localhost:5181 (non ne ho avviato altri; è un server di altro worktree, ma il PG è seminato da memoria): `examples/fixture-livello-modale.mjs` su `Q27` a 1440 e a 375 (mobile). Funzionano `openFixture` (giro − / +), `curLevel`, `setLevelAny` (mobile), `openClassModal` (desktop e mobile «Privilegi e scelte di classe»), `modalText`, `dumpTabs` (desktop `.character-tab`, mobile `.mobile-sheet-tabs [role=tab]`), `diffTexts`, `sitList`, `overflowX`, `addItem`. **Provate tutte su 5181 a 1440** con uno script breve (Q01, Q05, Q10, QFA-01): al primo giro 4 funzioni erano rotte e le ho corrette: `roll` (`.attack-btn.main-attack` apre solo il pannello: il tiro parte da «Attacco (1d20+N)»), `addEffect` (le tab del +Bonus sono `button.buff-tab`, non `role=tab`), `sitToggle` (si clicca la `label`), `enterStance`/`stanceChip` (nomi IT, la carta `.stance-card`; il Guerriero non ha chip, il Monaco sì), `setLang` (la lingua forzata da `launch` annullava il reload: ora è forzata una sola volta per scheda), `closeAllModals` (ora chiude anche il pannello dadi che copriva la scheda). Esito finale: 13/13 OK.

## Playbook e lista
- Playbook: correzione del modale di classe su mobile, tabella delle funzioni (con colonna «Provata»), sezione «Finestra dadi e CA», trappole (ranghi compressi, slug, bonus manuali, divieto di `taskkill`, regole varianti), «Contesto e report» (testo del DOM, screenshot solo per i KO, report su disco ogni 8-10 righe, colonna «Larghezza effettiva»), righe fixture, variabile viewport 1440.
- Lista (`qa-sf2-lista.md`): corrette 04-08, 06-02, 08-08, 08-09, 10-01, 10-03, 10-08, 10-13, 12-02, 13-04, 13-06, 17-05 (divisa in 17-05a/b), 17-06, 20-04, 20-06, SS-09, FA-05, LV-01, LV-06, U-20, 01-14, 01-21, 03-02, 19-13, 19-19, 19-20, C-02, C-04, nota FA-21/FA-28 e nota 1440 in testa. D10 e D11 scritte come «accettati». Decisioni del lotto H applicate: FA-05 «offerto», FA-06 avviso solo nel FeatBrowser, 13-04 badge «Font Versatile / Entrambi» (0 radio corretto), SS-20 fixture `Q14b` con `seneschal-witch-dedication` (barra con FA acceso o con il talento in slot di classe).

## Cosa NON è verificato
- Le fixture non sono state aperte nel browser (solo test Vitest e seminate nello script d'esempio per Q27). In particolare Q08 (competenza `untrained` per la Breastplate perché il Cinetista non è addestrato nell'armatura media: è il valore dai dati), Q20 (4° ikon utilizzabile a L10, 4/3 solo scendendo a L9) e le nuove stirpi senza retaggio (Q10k/l/m) non sono viste a schermo.
- Il dev server condiviso serviva codice di un altro worktree: l'esempio non prova che le fixture nuove si aprano con il codice di questo branch.
- Le fixture di oggetti (Q10o-s, Q13c) sono verificate dai test (innate da oggetto presenti, `itemGrantedSpells` per Hunter's Brooch) ma non viste a schermo.

## Da ricontrollare nel browser
- Q27 a 1440: spunta «Corsaro Sottomarino» sulla Spada lunga e sulla Lancia, assente sulla Falcata (01-14).
- Q20 a L10 e a L9: scintilla sul 4° ikon e contatore 4/4 → 4/3 (20-04, 20-05).
- Q08: CA di partenza con la Breastplate prima/dopo Body of Air (08-03), numeri ora coerenti con +4/Des max 1.
- Q22g/Q22h: Soffio del Draghetto e Carica Cornuta presenti; Q22c: toggle «Ghoul sazio».
- Q14b: pulsante «Segreto Spirituale» e barra plasmaggi con Palla di Fuoco a rango 3 (decide D02).

## Lezioni
Nessuna lezione nuova. Errore ripetuto (già in `docs/lezioni/dev-server-browser.md:16`): Candidato hook: `import … from 'C:/…/lib.mjs'` in uno script `.mjs` → usare `file:///C:/Pathbuilder2e%20Ita/…` (o copiare `scripts/qa` accanto a `node_modules`).
