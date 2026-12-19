# Fix dei fuori lista dei QA delle creature (n234, n235, n236)

## Esito

Fatto. Branch `claude/fix-fl-creature-eeccd1` (fix in `1a04c53e1`, `c0f39c5f0`, `d7edce238`, poi report e test delle ricette). PR in bozza verso `lavoro/migliorie-6`.

**Termini nuovi da portare all'utente: 5** (tabella sotto), già applicati con la proposta consigliata.

## File e comportamento

### Punto 1: maiuscole delle condizioni nei testi tradotti

- **Regola scelta:** condizione sempre con la maiuscola, con genere e numero concordati («la creatura è Afferrata», «sono Spaventati»). È la regola 6 di `docs/report/trad-evocati.md:21` ed è quella dei lotti (nelle sole voci miste c'erano già 2-3 maiuscole per ogni minuscola).
- **Causa:** `trad-evocati.md:21` dice «con la maiuscola come nell'inglese», e l'inglese dei dati alterna da solo, perché la maiuscola nasce dai link `@UUID` appiattiti: «Clumsy 2 (1 round) Stage 2 … clumsy 2» (Verme Bentonico, `creatures-summon-texts/lotto-1.it.json:143`) e «grappled, Restrained, or stunned» (Kappa, `creatures-mc-texts/t02.it.json:130`). I traduttori hanno ricopiato l'alternanza.
- **Scansione (script di sola lettura nello scratchpad):** in ogni campo `it` dei testi creatura (mc, bestiary, summon, extra, descriptions) ho cercato le parole-condizione in minuscolo. Elenco: maldestro, afferrato, trattenuto, stordito, spaventato, nauseato, infiacchito, prosciugato, stupefatto, rallentato, abbagliato, accecato, impreparato, immobilizzato, paralizzato, affaticato, affascinato, condannato, assordato, pietrificato, occultato, nascosto, confuso, prono, privo di sensi, in fuga, morente, ferito, invisibile, accelerato, controllato, con tutte le desinenze. A differenza della prima versione non dipendeva dalla parola inglese, così entra anche «grappled» del Kappa. Ho trovato 282 occorrenze minuscole, 233 delle quali in testi con anche una maiuscola.
- **Smistamento a mano, occorrenza per occorrenza:**
  - Restano minuscole 50 occorrenze che non sono la condizione:
    - ferita/ferite/ferito come «wound» o verbo («veleno da ferita», «chiunque abbia ferito»);
    - «che ha afferrato», cioè il verbo;
    - «polline invisibile» e «vista invisibile»;
    - «ricordi confusi o nascosti»;
    - «vermi in fuga»;
    - «movimento maldestro»;
    - «tesoro nascosto», «fisicamente nascosto» e «tiene nascosto»;
    - «ha prosciugato il sangue»;
    - tutte le descrizioni `creatures-descriptions/d01`, che sono testo d'ambiente.
  - Le altre sono diventate maiuscole: **166 voci cambiate** in 8 file (t01 13, t02 6, bestiario lotto 1 30, lotto 2 22, evocazioni lotto 1 25, lotto 2 32, lotto 3 28, lotto 4 10).
  - Le forme composte sono «Privo/Priva di Sensi» e «In Fuga», come nel glossario.
  - In senso inverso: «ricordi … confusi o Nascosti» (`creatures-bestiary-texts/lotto-1.it.json`, voce 382) è tornato minuscolo, perché non è una condizione.
- **Controllo dopo le modifiche (script):** ho confrontato ogni file con `git show HEAD:`. `en`, `name`, `creatures` e `names` sono identici, e ogni `it` è uguale al vecchio ignorando le maiuscole. Nessuna chiave orfana: la chiave è `en`.
- **Stessa classe nel codice:** `src/utils/bestiaryFamilies.ts`, frasi generate dalle regole di famiglia. Balzo diceva «Nascosta, rimane nascosta», ora «rimane Nascosta». Antimagia del Golem ora dice «Rallentato dal/dalla…». Fetore lungo ora dice «finché è Nauseata … dalla condizione Nauseato». I tre test esistenti di `bestiaryFamilies.test.ts` (righe 51, 97 e 103) sono stati riscritti sulla regola e visti rossi prima del fix.
- **Non toccati, per scelta:**
  - I `names` dei lotti del bestiario con le condizioni in minuscolo, per esempio «… che lo rendono maldestro, condannato, prosciugato, indebolito o affaticato». Sono nomi di capacità senza misto.
  - In `monsterTextIt.ts:226`, la condizione con la durata nella riga del Colpo («impreparato per 1 round»), minuscola per scelta del codice.

### Punto 2: Guerriero Coboldo, «Zampettare» in inglese

- **Causa:** il QA n234 girava sulla base `024ed2382`, che non conteneva ancora T1 (`650b770bd`, file `src/data/i18n/creatures-mc-texts/t01.it.json`).
  - Oggi Zampettare del Guerriero Coboldo MC è tradotto (`t01.it.json:22`).
  - Lo è anche quello della Beginner Box (`creatures-bestiary-texts/lotto-2.it.json:4329`).
  - Le versioni PFS (1-14, PFS 1-11, 2-11, 3-99) hanno «Hurried Retreat» = Ritirata Affrettata, già tradotta (`lotto-2.it.json:4227`).
  - Verificato con una sonda sull'archivio: conversione Foundry → GM più `localizeMonsterForDisplay` in italiano, poi cancellata.
- **Altre capacità della creatura:** l'Attacco Furtivo del Guerriero Coboldo (BB) era in inglese («The kobold warrior deals an extra 1d4 damage to creatures that have the Off-Guard condition.»), perché la regola di famiglia richiedeva «precision». Corretto nel punto 3.

### Punto 3: Jinkin di Pathfinder #196, Attacco Furtivo in inglese

- **Causa:** la description dei dati (`season-of-ghosts-bestiary/book-1-the-summer-that-never-was/jinkin.json`) è «The jinkin deals 1d6 extra precision damage to off-guard creatures.</p><hr /><p>@Localize[PF2E.NPC.Abilities.Glossary.SneakAttack]</p>».
  - Il `@Localize` appiattito accoda « Sneak Attack», e la regola di `bestiaryFamilies.ts:81` (che finiva con `\.?$`) non scattava.
  - Non è una voce dei lotti del bestiario: nessun `en` uguale nei file.
- **Correzione (classe di casi):** nuova funzione `withGlossaryTailIt` in `summonLocalization.ts`.
  - Un testo che finisce con «. <nome della capacità>» si traduce così: il corpo con le famiglie, poi il nome italiano in coda («… alle creature Impreparate. Attacco Furtivo»), come già succede per Presenza Spaventosa.
  - Vale per ogni capacità con quella coda. Senza resa del corpo o del nome resta tutto in inglese.
  - Effetto sugli script di estrazione dei lotti, che usano `actionTextFamilyIt` per scartare i testi già resi dalle famiglie: anche i testi con il nome in coda ora contano come tradotti e non finiscono più nei lotti da tradurre.
- **Formulazioni senza «precision» della Beginner Box** (`bestiaryFamilies.ts`, stessa famiglia):
  - «deals an additional 1d6 damage to Off-Guard creatures» → «La creatura infligge 1d6 danni extra alle creature Impreparate.»;
  - «deals an extra 1d4 damage to creatures that have the Off-Guard condition» → «… alle creature che hanno la condizione Impreparato.».
  - La resa è fedele: niente «di precisione», perché il testo dei dati non lo dice.
  - Coprono: Guerriero Coboldo (BB), Kobold Scout (BB), Kobold Trapmaster (anche BB), Kobold Boss Zolgran (BB), Caligni Dancer/Hunter/Skulker (BB), Drow Sneak (BB), Ghoul Stalker (BB), Drow Warden, Runaway Blueblood, Calmont, Omblin Leadbuster.

### Punto 4: Drago Diabolico (Adulto), Fauci «2d6 più 3d12+11»

- **Causa:** è l'ordine del JSON. Nei `damageRolls` delle Fauci viene prima `2d6 fire`, poi `3d12+11 piercing`, e `damageText` (`foundryCreatureToGMMonster.ts:131`) lo seguiva così com'è.
  - Il Monster Core stampa «Damage 3d12+11 piercing plus 2d6 fire» (`PF 2e - Monster Core.txt`, riga 9200).
  - Nei manuali .txt ci sono 291 righe «Damage XdY+N tipo plus XdY tipo», con la base (che ha il modificatore) prima. Nessuna ha l'aggiuntivo senza modificatore prima.
- **Effetto in più:** l'Élite/Debole (`adjustAttackDamage`, `monsterAdjustments.ts:109`) somma ±2 al primo pezzo con dadi. Con l'ordine del JSON il Drago Diabolico Élite avrebbe avuto «2d6+2 fuoco più 3d12+11».
- **Correzione (generale):** `baseDamageFirst` in `foundryCreatureToGMMonster.ts`.
  - Si considerano solo i pezzi del colpo iniziale, cioè non persistenti né splash.
  - Se il primo non ha modificatore fisso e un solo pezzo successivo ce l'ha, quello va in testa.
  - Senza modificatore, o con più pezzi che lo hanno, l'ordine dei dati resta: non si sa quale sia la base.
- **Casi trovati:** nella sonda sull'archivio i Colpi con l'aggiuntivo davanti erano 224 righe distinte (304 Colpi), per esempio Areelu Vorlesh («1d6 spirit plus 1d4 spirit plus 4d4+12 piercing»), Danava Titan e Delight Dragon.
- **Altri lettori controllati:**
  - `attackDamageRolls` (`monsterDisplay.ts`) somma tutti i pezzi iniziali: l'ordine non conta.
  - `adjustAttackDamage` ora prende la base.
  - `monsterDamageTextIt` traduce pezzo per pezzo.

### Punto 5: nomi di creature ancora in inglese

- **Causa comune:** i nomi vengono dalla tabella chiusa `creatures-summon.json` (`names`), più la regola «X Dragon» con `dragonKinds` e i `qualifiers` tra parentesi (`creatureNames.ts`). Non esisteva una regola per «X Archdragon» né per «Weak/Elite X», e nella tabella mancavano i qualificatori di allineamento. I nomi che restavano in inglese non erano in nessun lotto N.
- **Correzioni:**
  - `creatureNames.ts`: «X Archdragon» → «Arcidrago X», con lo stesso tipo di drago (Arcidrago Cornuto, Arcidrago Adamantino; copre 96 nomi con le versioni Spellcaster).
  - `creatureNames.ts`: «Weak X» / «Elite X» → «X Debole» / «X Élite», solo se X ha un nome italiano. Il precedente è «Conte Vampiro Evasivo Debole»; nel glossario weak = Debole, elite = Élite.
  - `creatures-summon.json`, `qualifiers`: i 9 allineamenti più «Neutral».
  - `creatures-summon.json`, `names`: Veterano Biloko, Predone Biloko, Armatura di Cuoio Animata, Pugnale Animato, Armatura Completa Animata, Mano Strisciante Gigante Essiccata, Coccodrillo Mannaro, Pipistrello Mannaro, Cinghiale Mannaro, Squalo Mannaro, Coccodrillo Ghoul.
- **Derivati da regole approvate (non termini nuovi):**
  - Veterano Biloko: ruolo prima (N2), come «Orc Veteran» = Veterano Orco.
  - Armatura di Cuoio Animata, Pugnale Animato, Armatura Completa Animata: nome dell'oggetto da `equipment.it.json` più Animato/a, come Armatura Animata.
  - X Mannaro: regola «-were» del glossario, righe 155 e 333, che cita già Pipistrello Mannaro.
  - X Debole: glossario e precedente in tabella.
- **Residui, lasciati in inglese** (non derivabili senza termini nuovi o fuori dal QA):
  - Animated Blade, Boiler, Cookware, Dragonstorm, Fireplace, Flame, Guardian, Knickknack, Tea Cart, Treasure Swarm;
  - Wereant Disciple/Poisoner/Sentinel, Weredigo, Werendegar, Weremoose;
  - Soulbound Mauler, Guardian e Ruin. I qualificatori di Mauler sono tradotti, il nome base no;
  - Ghoul Antipaladin, Commando, Gnawer e Razorclaw;
  - i «Weak X» con X senza nome italiano (Weak Air Scamp, Weak Green Hag…).

#### Termini nuovi (proposta consigliata già applicata)

**Approvati dall'utente il 2026-12-04** (riferito dal coordinatore). Sono registrati in `docs/GLOSSARIO-IT.md` in una riga, insieme alle voci della revisione di T3.

| Inglese | Proposta consigliata (applicata) | Alternativa | Dove compare |
|---|---|---|---|
| Archdragon | **Arcidrago** + tipo di drago dalla tabella dei draghi (Arcidrago Cornuto, Arcidrago della Palude, Arcidrago Adamantino) | Gran Drago X | 96 nomi del Draconic Codex tra arcidraghi e versioni «(Spellcaster)» = «(Incantatore)» |
| Reaver (Biloko Reaver) | **Predone Biloko**: «Reaver's Howl» è già «Ululato del Predone» nei nomi del bestiario (`creatures-bestiary-texts/lotto-2.it.json`) | Razziatore Biloko | Biloko Reaver (The Mwangi Expanse). «Predone» è anche Marauder (Predone Sedacthy) |
| Desiccated (Desiccated Giant Crawling Hand) | **Mano Strisciante Gigante Essiccata** («essiccato/a» è la forma più usata nei testi creatura, 22 occorrenze) | Disseccata | una creatura |
| Ghoul Crocodile | **Coccodrillo Ghoul**: animale + non morto in coda come «Orso Bruno Zombie» e «Coccodrillo Scheletrico»; ghoul resta in originale (glossario N2) | Ghoul Coccodrillo (come «Ghoul Soldato») | una creatura |
| Qualificatori di allineamento (pre-Remaster) | **Legale Buono, Neutrale Buono, Caotico Buono, Legale Neutrale, Neutrale (True Neutral e Neutral), Caotico Neutrale, Legale Malvagio, Neutrale Malvagio, Caotico Malvagio**, in forma invariabile al maschile: la tabella `qualifiers` è comune a tutte le creature e la parentesi indica l'allineamento, non un aggettivo della creatura | accordo al femminile per la Bambola («Caotica Malvagia»), oppure sigle LB/CM | Bambola Vincolata all'Anima (Chaotic Evil…/True Neutral), Soulbound Mauler (…) |

Nota sul Remaster: non ha allineamenti (glossario, riga 335). Questi qualificatori distinguono solo le varianti del Bestiary che li hanno nel nome.

### Voci in più dalla revisione di T3 (richiesta del coordinatore)

Sono rese già fissate dal glossario, quindi nessun termine nuovo. Ho cercato per chiave inglese e contato tutte le occorrenze nel repo prima di cambiarle.

1. **Wererat:** in `creatures-bestiary-texts/lotto-1.it.json` (names), «Curse of the Wererat» ora è «Maledizione del Ratto Mannaro» (prima «Topo»). Era l'unico «Topo Mannaro» del repo; altrove si usa già «Ratto Mannaro» (`creatures-summon.json`, `werecreatureArchetype.ts`).
2. **Knockdown = Sgambettare** (`GLOSSARIO-IT.md:231`):
   - lotto 2: «Knockdown (Animal Shape)» → «Sgambettare (Forma Animale)»;
   - lotto 1: «Knockdown (Unicorn Form Only)» → «Sgambettare (Solo Forma di Unicorno)»;
   - lotto 1: «Critical Knockdown» → «Sgambettare Critico»;
   - `feats.it.json`: `@UUID[…Item.Knockdown]{Atterrare}` → `{Sgambettare}`. Era l'unico link a Knockdown con un'altra etichetta.
   
   I talenti «Atterramento …» (Whirling, Twin Shot) e i nomi di Takedown («Abbattimento Sacrificale», «Abbattimento Seghettato») restano.
   
   Poi, su richiesta del coordinatore, anche «Knockdown (Wolf Form)» in `creatures-summon-abilities.json`: «Sgambettare (forma di lupo)» → «Sgambettare (Forma di Lupo)», come le altre parentesi delle forme. Era l'unica parentesi di forma in minuscolo nel file.
3. **Pry (fata dei denti):** in lotto 2, «Effetto: Strappo al Dente» ora è «Effetto: Strappo di Denti», come il nome in `creatures-summon-abilities.json`.
4. **Draconic Momentum (Drago Diabolico):** in lotto 2, «Soffio del Fuoco Infernale» ora è «Soffio di Fuoco Infernale», come il nome in `creatures-summon-abilities.json`. Era l'unica occorrenza.
5. **Swipe = Sferzata:** niente da cambiare in questo branch.
   - Le tre voci il cui testo nomina la capacità («A Swipe counts as two attacks…»: Draugr in t02, il veterano Biloko in lotto 1, Alystair Caskwater in lotto 2) dicono già «Una Sferzata conta…», dalla revisione #467.
   - La scansione senza distinzione di maiuscole di tutti i testi creatura non trova altri «swipe» nei testi.
   - Nel branch di T3 (`claude/creature-t03-667bf5`), la voce «Broad Swipe» di t03 non nomina la capacità nel testo.
   - I nomi «X Swipe = Fendente X» restano.

**Merge di `origin/lavoro/migliorie-6` (con T3 dentro):** nessun conflitto, e in fondo al glossario ci sono sia la riga di T3 sia la nostra.

**Regola fissata dalla revisione di #469 (B1):**
- Una condizione si scrive con la maiuscola: «diventa Pietrificata», «è Controllato», «la condizione Rallentato».
- Un participio o un verbo che descrive, e non nomina la condizione, resta minuscolo. Per decidere si guarda l'inglese: «controlled by the incutilis», «after it was petrified», «while grabbing».

**Correzioni conseguenti:**
- t02, Incutilis: «burattino Controllato dall'incutilis» → «burattino controllato dall'incutilis». Inglese «a puppet controlled by the incutilis»; la condizione è nella frase dopo, che resta «Mentre è Controllato».
- t03, Corrupting Spite (wight): «controllato dal wight che lo ha ucciso», minuscolo. Inglese «controlled by the wight that killed it», un participio.
- t03, Calcificazione (coccatrice): «dopo essere stata pietrificata», minuscolo. Inglese «after it was petrified»; il revisore di T3 l'aveva già giudicato corretto. Restano maiuscoli «diventa Pietrificata», «non è Pietrificata» e «resta Pietrificata».
- Nel commit `f1d3e9453` avevo messo la maiuscola a questi due casi di t03, prendendo a modello la frase di t02. Ora sono tornati come nell'unione di T3.

Restano minuscoli in t03 anche «ferita/ferite/ferito» (la lesione) e «mentre tiene afferrata una creatura» (verbo, in inglese «while grabbing»).

Test dopo le aggiunte:
- `glossarioVietati`, `nomiDuplicati`, `creatureTextGuards`, `summonLocalization`, `bestiaryFamilies`, `creatureTextsFl`: 94/94 verdi.
- `bestiaryTexts.orphans` e `summonTexts.orphans` con la config isolata: 3/3 verdi.
- I tre JSON si leggono ancora.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: dati invariati.
- Sonde sull'archivio (`zzSondaFl*.test.ts`, cancellate prima del commit): conversione e resa italiana di Guerriero Coboldo, Jinkin e Drago Diabolico; tutti gli «Sneak Attack» rimasti in inglese; i Colpi con l'aggiuntivo davanti; i nomi delle famiglie del punto 5.
- `npx vitest run src/utils/bestiaryFamilies.test.ts src/utils/summonLocalization.test.ts`: rosso prima del fix, poi verde.
- `npx vitest run --config vitest.isolated.config.ts src/utils/foundryCreatureToGMMonster.test.ts`: 2 rossi prima del fix, poi 29/29 verdi.
- `npx vitest run src/utils/creatureNamesFl.test.ts`: 5 rossi prima del fix, poi verdi. Insieme a `creatureNames.unique`, `creatureOriginal`, `creatureN1/N2/N3`, `summonLocalization` e `nomiDuplicati`: 71/71 verdi.
- Test pertinenti ai testi, 17 file: `bestiaryFamilies`, `summonLocalization`, `creatureTextGuards`, `summonTexts`, `summonTexts.caricamento`, `creatureTextEffettiIt`, `creatureNamesFl`, `creatureNames.unique`, `creatureOriginal`, `nomiDuplicati`, `glossarioVietati`, `GMMonsterStatBlock`, `GMMonsterStatBlock.resaItaliana.dom`, `monsterTextIt`, `monsterAdjustments`, `monsterDisplay`, `fixQaO3G2Testi`. Esito: 277/277 verdi.
- `npx vitest run --config vitest.isolated.config.ts src/utils/summonTexts.orphans.test.ts src/utils/bestiaryTexts.orphans.test.ts src/utils/foundryCreatureToGMMonster.test.ts`: 32/32 verdi.
- `npx vitest run src/utils/creatureTextsFl.test.ts`: 2/2 verdi.
- `npx tsc -b`: pulito.
- `npx eslint` sugli 8 file .ts toccati: pulito.
- Controllo dei file dei testi contro HEAD (script `cond-verify`): OK su tutti gli 8 file.
- `npm run test:guardie`, a PC libero: tutto verde in 228 s.
  - Corsa principale: 63 file, 4276 test passati e 30 saltati.
  - Audit: 12 file, 160 test.
  - Corsa isolata: 1 file, 2 test.
  - `git status` dopo la corsa: nessun file generato modificato.
- `monsterRowsItScan.test.ts`, che non è nel log delle guardie, lanciato a parte con la config isolata insieme a `foundryCreatureToGMMonster.test.ts`, che ora ha anche le asserzioni sulla resa italiana e sull'Élite del drago: 31/31 verdi.
- `creatureTextsFl.test.ts` (con l'Attacco Furtivo MC) e `creatureNamesFl.test.ts`: 8/8 verdi. Lint dei due test toccati: pulito.
- `git fetch` e `git merge-tree` contro `origin/lavoro/migliorie-6`: nessun conflitto. Arriva un solo commit nuovo, che tocca solo l'handoff.

## Checklist

1. **Test rosso prima del fix:** sì per `bestiaryFamilies`, `foundryCreatureToGMMonster` e `creatureNamesFl`. Per `creatureTextsFl` il rosso è indiretto: le frasi vecchie sono in HEAD (`git show HEAD:…` trova «danni da veleno e maldestro 2» e «afferrato, Trattenuto o stordito») e non soddisfano il `toContain`.
2. **Stringhe in entrambe le lingue:** n.a. Nessuna stringa UI nuova; testi e nomi solo in italiano, con l'inglese invariato.
3. **Nomi inglesi nell'interfaccia italiana:** sì, è lo scopo del punto 5. I residui sono elencati.
4. **Slug e `_id`:** n.a. Nessun rilevatore di talenti né registri.
5. **Livello:** n.a.
6. **Righe inerti nel pannello situazionale:** n.a.
7. **Dati calcolati non salvati:** l'ordine dei danni cambia solo alla conversione. Le copie già salvate nel bestiario del GM tengono il vecchio ordine (vedi «Non verificato»).
8. **Desktop e mobile:** lo statblock è lo stesso componente; le ricette valgono a 1440 e a 375.
9. **Doppia applicazione:** n.a.
10. **Il report dice quello che fa il codice:** sì. Conteggi presi dagli script: 166 voci, 50 minuscole lasciate, 96 nomi di arcidraghi.
11. **Regola dal manuale:**
    - Monster Core, riga 9200 del .txt («3d12+11 piercing plus 2d6 fire»).
    - Jinkin: la frase della description è copiata sopra.
    - Casi limite dell'ordine con un test: nessun modificatore, due modificatori, persistente, modificatore negativo.
12. **Advisor:** sì, 2 consultazioni (vedi sotto).
13. **Estensione ad altri oggetti:** gli Attacchi Furtivi della Beginner Box sono elencati per nome, con lo stesso testo-schema. I nomi aggiunti sono elencati uno per uno con la regola che li giustifica.
14. **Test di tutta l'area:** cercati con grep nei test le frasi minuscole e gli ordini di danno cambiati. Trovati e aggiornati 3 test di `bestiaryFamilies` (righe 51, 97, 103), riscritti sulla regola della maiuscola.
15. **Tutte le strade dello stesso dato:**
    - Danni: conversione → `attack.damage` → `monsterDamageTextIt` (resa), `attackDamageRolls` (tiro), `adjustAttackDamage` (Élite/Debole).
    - Nomi: `creatureNameIt` → ricerca (`creatureNameMatches`), ordinamento (`sortByShownName`), nome dello statblock (`localizeMonsterForDisplay`).
16. **Collisioni e doppioni:**
    - Nessuna chiave dei testi cambiata: `en` è identico, verificato con lo script. Le guardie delle chiavi orfane sono verdi.
    - Nomi: `creatureNames.unique` verde. «Predone» ora è anche Predone Sedacthy, ma con nomi completi diversi.

## Test visti rossi prima del fix

- `bestiaryFamilies.test.ts`:
  - «Attacco Furtivo: nome del glossario in coda (@Localize) e formulazioni senza «precision» (fix-fl-creature)»;
  - «Attacco a sorpresa, Difese della Truppa, Balzo…»;
  - «Antimagia del Golem»;
  - «Fetore lungo».
  Gli ultimi tre sono test esistenti, riscritti sulla maiuscola.
- `foundryCreatureToGMMonster.test.ts`:
  - «danno base prima degli aggiuntivi anche se il JSON li ha al contrario (Drago Diabolico Adulto, fix-fl-creature)»;
  - «ordine dei danni: si sposta solo l'unico pezzo con il modificatore fisso…».
- `creatureNamesFl.test.ts`: tutti e 5 i test.
- `creatureTextsFl.test.ts`: rosso indiretto (vedi checklist 1).

## Da ricontrollare nel browser

Tutte in `/gm/monsters?tab=archive` («Archivio creature»), lingua italiana, a 1440 e a 375. Si cerca nel campo «Cerca» e si clicca la riga indicata.

1. **Verme Bentonico.** Cerca «verme bentonico», poi clicca la riga «Verme Bentonico». Nella capacità del veleno (quella con «Stadio 1») ci si aspetta «Stadio 1 3d6 danni da veleno e Maldestro 2 (1 round) Stadio 2 4d6 danni da veleno e Maldestro 2 (1 round) Stadio 3 6d6 danni da veleno e Maldestro 2 (1 round)». Nessun «maldestro» minuscolo.
2. **Kappa** (Monster Core). Cerca «kappa», poi clicca la riga «Kappa». In «Ciotola sulla Testa» ci si aspetta «Se un kappa è Afferrato, Trattenuto o Stordito, un'altra creatura può tentare di rovesciare l'acqua…».
3. **Guerriero Coboldo** (Monster Core, liv. −1). Cerca «guerriero coboldo», poi clicca la riga «Guerriero Coboldo» senza parentesi.
   - In «Zampettare» ci si aspetta «Requisiti Il guerriero coboldo è adiacente ad almeno un nemico Effetto Il guerriero coboldo si Muove fino alla sua Velocità più 1,5 m e ottiene un bonus di circostanza di +2 alla CA…».
   - In «Attacco Furtivo» ci si aspetta «La creatura infligge 1d4 danni extra di precisione alle creature Impreparate.».
4. **Guerriero Coboldo (BB).** Stessa ricerca, poi clicca la riga «Guerriero Coboldo (BB)». In «Attacco Furtivo» ci si aspetta «La creatura infligge 1d4 danni extra alle creature che hanno la condizione Impreparato.», senza «di precisione».
5. **Jinkin di Pathfinder #196.** Cerca «jinkin», poi nel filtro «Fonte» scegli la fonte di Pathfinder #196 (Season of Ghosts, «The Summer That Never Was»; il nome esatto dell'opzione non l'ho visto nel browser) e clicca la riga «Jinkin». In «Attacco Furtivo» ci si aspetta «La creatura infligge 1d6 danni extra di precisione alle creature Impreparate. Attacco Furtivo».
6. **Drago Diabolico (Adulto).** Cerca «drago diabolico», poi clicca la riga «Drago Diabolico (Adulto)».
   - Colpi attesi: Fauci «3d12+11 perforante più 2d6 fuoco»; Artigli «3d8+11 perforante più 2d6 fuoco più Afferrare»; Coda «3d8+11 contundente più 2d6 fuoco più Sgambettare», invariata.
   - Poi, nella barra «Aggiustamento», attiva «Élite»: le Fauci devono essere «3d12+13 perforante più 2d6 fuoco», non «2d6+2 fuoco più …».
7. **Nomi dell'elenco.** Per ogni ricerca, le righe attese:
   - «veterano»: «Veterano Biloko» e «Veterano Biloko (1-16)»;
   - «predone»: «Predone Biloko»;
   - «bambola»: «Bambola Vincolata all'Anima (Caotico Malvagio)», «(Caotico Buono)», «(Caotico Neutrale)», «(Legale Buono)» … «(Neutrale)»; i qualificatori di carattere restano al femminile («(Gentile)»);
   - «arcidrago cornuto»: «Arcidrago Cornuto» e «Arcidrago Cornuto (Incantatore)»;
   - «arcidrago adamantino»: «Arcidrago Adamantino»;
   - «armatura di cuoio»: «Armatura di Cuoio Animata» e «Armatura di Cuoio Animata (4-99)»;
   - «sciame di ragni»: anche «Sciame di Ragni Debole»;
   - «essiccata»: «Mano Strisciante Gigante Essiccata»;
   - «coccodrillo»: anche «Coccodrillo Mannaro» e «Coccodrillo Ghoul».

## Non verificato

- Browser: nessun browser aperto (non richiesto dal brief). Le righe sopra sono per il QA.
- Le copie dei mostri già salvate nel bestiario del GM tengono l'ordine dei danni con cui erano state copiate; cambia solo una copia nuova dall'archivio.
- Le altre circa 40 formulazioni di «Sneak Attack» dell'archivio restano in inglese: possessivi, «who are Off-Guard», «targets/foes/opponents», «precision damage precision damage» duplicato nei dati, «leads». Esempi: Akila Stormheel, Auzmere, Father Skinsaw, Twisted Jack. Sono schemi diversi, fuori dal QA.
- Il Drago Diabolico ha ancora in inglese «Hell's Sting», «Hellfire Breath» e «+2 Status to All Saves vs. Divine» (testo vuoto). Sono testi del Monster Core di livello alto, quindi lotti T successivi.

## Advisor

2 consultazioni.

1. Prima di scrivere codice: la scansione delle maiuscole andava resa indipendente dall'inglese (prima non vedeva il Kappa, «grappled»). Mi ha consigliato le sostituzioni con `replace_all` per file e forma solo dove tutte le occorrenze sono condizioni, e il controllo contro HEAD. Inoltre: niente regola `^Were` (Weredigo, Werendegar), forma invariabile per gli allineamenti e coda lunga dei nomi lasciata come residuo.
2. Prima di chiudere, sul report.
   - Le stringhe attese delle ricette vanno verificate. Le ho rilette dai file (Zampettare, Kappa, Verme Bentonico) e ho aggiunto test per le altre: la resa italiana dei Colpi del Drago Diabolico e l'Élite in `foundryCreatureToGMMonster.test.ts`, l'Attacco Furtivo MC in `creatureTextsFl.test.ts`.
   - Prima della PR bisogna controllare i conflitti con `lavoro/migliorie-6`.
   - In più, la nota sugli script di estrazione dei lotti (punto 3).

## Candidato strumento

Lo stesso testo inglese dei dati alterna maiuscole e minuscole per le condizioni, e ogni lotto nuovo può ricopiare l'alternanza. Uno strumento che lo vedrebbe: una guardia su tutti i `it` dei testi creatura che segnali una condizione minuscola in un testo che ha anche una condizione maiuscola, con una lista chiusa delle eccezioni (ferita, «che ha afferrato», …). Potrebbe stare in `creatureTextGuards.test.ts`.
