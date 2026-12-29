# Audit: scostamenti da Foundry ricontrollati su Archives of Nethys

Ramo `claude/audit-scostamenti`, da `lavoro/migliorie-6` (946e8c98b). Criterio: `AGENTS.md`, «Manuali» (i .txt possono non avere le errata; se non coincidono col JSON di Foundry decide AoN).

## Esito

| Classe | Voci | Cosa vuol dire |
|---|---|---|
| A | 43 | la fonte (AoN; per lo scudo il .txt di Player Core) dà ragione allo scostamento dell'app |
| B | 4 | AoN coincide con Foundry: scostamento **tolto** in questo ramo |
| C | 3 | AoN non chiaro o non dice: decise dal coordinatore, lo scostamento resta (vedi «Decisioni prese») |
| R | 4 | adattamenti al Remaster di voci Legacy: restano (decisione del coordinatore) |

**Come leggere le colonne.** «Foundry» e «App» sono valori, non citazioni. La colonna «.txt» riporta ciò che dicono commenti e report che hanno introdotto lo scostamento: i .txt **non sono stati riaperti**, salvo Colpo Preciso e il tratto Baluardo. AoN è stato letto soprattutto dall'indice di ricerca del sito, con lettura delle pagine per Colpo Preciso, Take Cover, Baluardo e Twirling Throw. Gli URL sono sotto `https://2e.aonprd.com/`. `ES` = `src/data/errataSystem.ts`.

## B: corretti

| Voce | File:riga | Foundry | .txt / motivo di prima | AoN | URL |
|---|---|---|---|---|---|
| Skysunder (arma reliquia) | ES:533 | tratto letale d4 (in più, il dono Divine Retribution dà un dado) | GM Core: il tratto era stato sostituito dal dado | i Colpi hanno letale d4 | `Equipment.aspx?ID=2660` |
| Colpo Preciso (Spadaccino) | `src/utils/classFeatureChoices.ts` (`EXTRA_PREDICATES`, voce tolta) | nessun panache | panache richiesto (era il testo Legacy APG; il .txt di Player Core 2 non lo chiede) | Remaster: nessun panache; Legacy: richiesto | `Classes.aspx?ID=63` |
| Mighty Bulwark | ES:1645 (riga tolta) | bonus senza tipo | «circostanza», attribuito al tratto Baluardo | né il talento né il tratto nominano un tipo («un modificatore al posto della Destrezza») | `Feats.aspx?ID=6413`, `Traits.aspx?ID=549` |
| Copertura da prono (effetto) | ES:612 | quarta scelta, +4 CA solo contro attacchi a distanza | «left out», nessuna fonte | prono con Take Cover: copertura maggiore contro attacchi a distanza | `Actions.aspx?ID=2307` |

Un commit per voce (`c0ddb1698` + `b9ad587d4` tipo, `bfc6142c0`, `fa203e8a7`, `996083b8b`).

## A: lo scostamento resta

| Voce | File:riga | Foundry | .txt = app | AoN | URL |
|---|---|---|---|---|---|
| Sprite's Spark, Leungli (testo) | ES:451 | testo: mentale; rules: contundente | contundente | Legacy: contundente (la voce Remaster non elenca Leungli) | `Feats.aspx?ID=2635` |
| Snarecrafter Dedication | ES:1971 | chiede anche Snare Crafting | solo addestrato in Artigianato | uguale all'app | `Feats.aspx?ID=6414` |
| Dueling Dance (Spadaccino) | ES:1968 | Extravagant Parry | anche Dueling Parry (l'app accetta entrambi) | Dueling Parry | `Feats.aspx?ID=1545` |
| Sloth, 6° rango | ES:479 | solo Collective Transposition | anche Teleport | entrambi | `ArcaneSchools.aspx?ID=25` |
| Element Embodied, mani | ES:1406, 1427 | con mani | senza mani | polymorph senza «mani» = senza mani | `Traits.aspx?ID=670` |
| Element Embodied, numeri | ES:1236 | bonus e dadi diversi | +15 e dadi di Impossible Magic | uguale all'app | `Spells.aspx?ID=2687` |
| Daemon Form | ES:1307 | 15 PF temporanei | 20 | 20 (Legacy 15) | `Spells.aspx?ID=2668` |
| Demon Form | ES:1325 | bonus 10; velocità 7,5 m | +12; 9 m (Brimorak, Kithangian) | uguale all'app | `Spells.aspx?ID=2674` |
| Devil Form | ES:1344 | bonus 10; Vordine 9 m | +20 attacco, +12; 7,5 m; condizioni Levaloch | uguale all'app | `Spells.aspx?ID=2675` |
| Angel Form | ES:1291 | al 9° +12 | +20; 40 PF temporanei (Tennin, rango 7) | al 9° +20; 40 base, 60 al 9° (Foundry già 60) | `Spells.aspx?ID=2629` |
| Aberrant Form (solo le fauci di gogiteth e otyugh) | ES:1254 | portata 3 m già al 5° | solo al 6° | al 6° | `Spells.aspx?ID=2627` |
| Dinosaur Form | ES:1378 | 7,5 m; coda contundente | 12 m e 9 m; coda perforante | uguale all'app | `Spells.aspx?ID=1489` |
| Insect Form (mantide) | ES:1375 | contundente | perforante | perforante | `Spells.aspx?ID=1575` |
| Elemental Form | ES:1361, 1424 | mani solo aria/terra/legno; lama versatile S | mani a tutti; versatile P | uguale all'app | `Spells.aspx?ID=1510` |
| Sacred Form (+ a distanza, `src/utils/battleFormSacredWeapon.ts:29`) | ES:1416 | taglia media; senza mani; solo mischia | propria taglia; mani; a distanza +6/+12 | uguale all'app | `Spells.aspx?ID=2020` |
| Ancestral Form | ES:750 | esclude forza e tocco spettrale | esclude anche spirito | uguale all'app | `Spells.aspx?ID=2068` |
| Beastmaster's Sigil (a distanza) | ES:959 | 1d6/1d6/2d6 | 1d6/2d6/3d6 | 1d6/2d6/3d6 | `Equipment.aspx?ID=2226` |
| Chatterer of Follies | ES:1059 | ammaliamento e illusione | illusione e mentale | uguale all'app | `Equipment.aspx?ID=5015` |
| Musical Accompaniment | ES:1073 | −4 status | −4 circostanza | circostanza | `Spells.aspx?ID=2774` |
| Serrate (durata) | ES:1466 | fine turno | inizio del prossimo turno | uguale all'app | `Spells.aspx?ID=2397` |
| Staggering Fire (durata) | ES:1468 | inizio turno | fine turno | uguale all'app | `Feats.aspx?ID=3616` |
| Body of Air (da Vapor Form) | ES:683 | resistenza 8 | 8 + livello oltre | uguale all'app | `Feats.aspx?ID=4218`, `Spells.aspx?ID=1738` |
| Spike Skin | ES:690 | `max(4, livello/2)` | 4, +2 ogni due livelli | uguale all'app | `Feats.aspx?ID=4229` |
| Heart of the Kaiju | ES:1395 | rango da livello 20 | rango 9 | rango 9 | `Feats.aspx?ID=2750` |
| Extract Poison | ES:828 | senza limite | un solo Colpo | un solo attacco | `Spells.aspx?ID=907` |
| Bottled Omen | ES:1043 | non si esaurisce | un tiro salvezza | uguale all'app | `Equipment.aspx?ID=4025` |
| Skinstitch Salve | ES:1038 | +2 a Medicina | solo la prova innescante | uguale all'app | `Equipment.aspx?ID=3359` |
| Whisperer of Souls | ES:1785 | +2 oggetto fisso | nessun bonus fisso | solo attivazioni | `Equipment.aspx?ID=2367` |
| Hopeful Athamaru | `src/utils/auraSelfEffects.ts:66` | l'aura include chi la emana | esclude sé | «non sei alleato di te stesso» | `Rules.aspx?ID=2380`, `Heritages.aspx?ID=285` |
| Rope Runner | `src/utils/situationalEffects.ts:594` | critico solo sulla corda | sempre su Scalare e Stare in Equilibrio | nessuna corda richiesta per il grado | `Feats.aspx?ID=6380` |
| Shield Your Eyes | `src/utils/situationalEffects.ts:646` | successo → successo critico | fallimento critico → fallimento | uguale all'app | `Feats.aspx?ID=7841` |
| Ooze eidolon | `src/data/eidolonTemplates.ts:322` | tradizione occulta | arcana | arcana | `Eidolons.aspx?ID=23` |
| Compliant Gold | `src/utils/strikeReach.ts:75` | +5 ft a tutta la portata, a interruttore | +5 extra solo sull'arma ikon con portata | uguale all'app | `Feats.aspx?ID=7176` |
| Swimming Animal | `src/utils/weaponOptionalModifiers.ts:62` | ogni Colpo | solo senz'armi | solo senz'armi | `Heritages.aspx?ID=291` |
| Core Cannon (20°) | ES:1601 | forza 4d6 | forza 3d6 | 3d6 | `Feats.aspx?ID=3110` |
| Flying Blade | `src/utils/swashbucklerStrike.ts:75` | fino al 3° incremento | solo il 1° | primo incremento | `Feats.aspx?ID=6130` |
| Dragonet Breath (House) | `src/utils/dragonetBreath.ts:62` | Volontà senza «basic» | base | base | `Feats.aspx?ID=8047` |
| Soffio a valanga (testo IT) | `src/data/i18n/creatures-tranche-texts/l16.it.json:71` | numeri scambiati | cono 15 m, CD 44 | uguale all'app | `Monsters.aspx?ID=4097` |
| Serpentfolk Venom (testo IT) | `src/data/i18n/creatures-mc-texts/t05.it.json:126` | TS «basic» | senza «base» | senza «basic» | `Monsters.aspx?ID=3184` |
| Kithangian (testo IT) | `src/data/i18n/creatures-mc-texts/t08.it.json:28` | solo Afferrata, senza «precisione» | Afferrata o Trattenuta, precisione | precisione (la Legacy 2457 non l'aveva) | `Monsters.aspx?ID=4320` |
| Venator, Overloaded Arc (testo IT) | `src/data/i18n/creatures-mc-texts/t11.it.json:93` | TS senza «basic» | base | base | `Monsters.aspx?ID=4014` |
| Wisp del Metallo (testo IT) | `src/data/i18n/creatures-evoc-texts/e01.it.json:56` | tratto Pianta | tolto | senza Pianta | `Monsters.aspx?ID=2642` |
| Lo scudo occupa una mano (brocchiere escluso) | `src/utils/handsFree.ts:13` | il motore conta lo scudo solo in `hands-free:but-really` | lo conta sempre (Player Core .txt ~21083: lo scudo si tiene in una mano, salvo eccezioni come il brocchiere) | pagina non trovata: decide il .txt | - |

## R: adattamenti al Remaster di voci Legacy (restano)

Qui AoN (che ha solo la versione Legacy) coincide con Foundry, ma l'app adatta di proposito al Remaster. Con la lettera della regola sarebbero B: **il coordinatore ha deciso di tenerli tutti e quattro**.

| Voce | File:riga | Cosa fa l'app | URL |
|---|---|---|---|
| Kitsune Spell Familiarity | ES:453 | Figment al posto di Ghost Sound (rinominato) | `Feats.aspx?ID=2619` |
| Student of Perfection Dedication | ES:455 | scelta tra qi spell invece di ki strike | `Feats.aspx?ID=900` |
| Claws of the Dragon | ES:461, 1582 | toglie l'aumento del dado e la resistenza di Dragon Claws (**decisione utente 2026-11-24**) | `Feats.aspx?ID=1941` |
| Incantesimi Legacy delle creature | `src/utils/monsterSpellNames.ts:44` | li sostituisce con quelli Remaster | non controllati uno per uno |

## Fuori dal conteggio

- **Allineamento alla description** (le rules di Foundry non dicono quello che dice il suo testo; non è libro contro Foundry): Golden Greaves, Supramarine e Land-delver's Chair, Berserker's Cloak, Mageslayer, Unusual Anatomy, Funeral Flames, Conductive Weapon, Dragon Wings, bonus di copertura per grado, Follow The Expert, Pact Broker, Daydream Trance, Flamboyant Cruelty, effetti di un solo tiro, parti delle forme da battaglia già nel testo, Thermal Nimbus, Aristocratic Arms, Advanced Trickery, Enhanced Resistance, Dueling Parry, Methodical Magic, Oathbow, Staff of the Dreamlands, regole di impugnatura, Everair Mask, Token of Salt and Earth, Trusty Helmet, vari talenti.
- **Sanguinamento persistente**: anche il motore di Foundry lo rende persistente.
- **Refuso evidente**: «7d6 per level» del Divine Warden di Pharasma (`t05.it.json:148`; anche AoN lo ripete, `Monsters.aspx?ID=4338`).
- **Aggiunte, refusi, parsing**: circa 80 voci di ES. Le tre `PATCHES` non sono collegate.
- **Casi in cui aveva già vinto il JSON** (report precedenti): almeno 7.

### Senza motivo «dal manuale», ma da guardare

- **Bands of Force** (ES:1655): l'app dà tipo «oggetto» all'Atletica dell'attivazione; AoN (`Equipment.aspx?ID=3058`) non nomina un tipo, come Foundry. Il commento la tiene «come prima» perché il totale fisso sostituisce il modificatore. Non toccata.

## Decisioni prese

Le tre voci C (AoN non chiaro o non dice), decise dal coordinatore dopo la revisione della #732: in tutti i casi l'app resta com'è.

| Voce | File:riga | Foundry | App | AoN | Decisione e motivo | URL |
|---|---|---|---|---|---|---|
| Condividere il vantaggio del cacciatore (Precisione): a che livello scalano i dadi | `src/data/allyBuffCatalog.ts:1080` | livello di chi riceve | livello del Ranger (decisione D3) | non lo dice; la voce del vantaggio parla del «tuo» | **livello del Ranger**: si condivide il proprio vantaggio, ed è la lettura più diretta; i gradini dell'11° e del 19° sono quelli della classe del Ranger | `Feats.aspx?ID=4886`, `4899`, `HuntersEdge.aspx?ID=5` |
| Adapt Self (nuoto): arrotondamento | ES:1095 | `round(x/2)` (25 → 13) | multiplo di 5 per difetto (25 → 10) | la regola generale arrotonda per difetto (25 → 12): non coincide con nessuno dei due | **resta 25 → 10 piedi**: ci si muove a quadretti da 5 piedi, quindi 10, 12 o 13 piedi danno comunque 2 quadretti | `Rules.aspx?ID=2266` |
| Twirling Throw: Colpo Preciso oltre il primo incremento | `src/utils/swashbucklerStrike.ts:75` | 3° incremento | solo il 1° | il talento parla solo della penalità di gittata | **solo il 1° incremento**: Flying Blade lo limita lì, e il talento non estende Colpo Preciso | `Feats.aspx?ID=6151` |

Altre decisioni:

- **Copertura da prono**: la scheda non sa se l'attacco è a distanza. Scelta la quarta voce nella Copertura più la spunta «Contro attacchi a distanza» nel pannello situazionale: la CA sale di 4 solo a spunta accesa. La voce è sempre in elenco (Foundry la mostra solo da prono); il nome lo dice.
- **Etichette nuove**: «Maggiore da prono (+4 solo contro attacchi a distanza)», «Contro attacchi a distanza».
- **Test cambiati perché è cambiato il requisito** (con gli URL sopra):
  - Skysunder: `h5SpunteColpo.test.ts`, `strikeAlterationTraits.test.ts` (l'`ItemAlteration` di Foundry ora resta).
  - Colpo Preciso: `classFeatureStrikes.test.ts`, `activeRulesDualClass.test.ts`, `situationalEffects.test.ts` (il gruppo Panache non ha più righe di Colpo Preciso), oracolo dei PG di riferimento (`__reference__/oracle.ts`: la precisione fissa entra nel danno; àncore dello Spadaccino aggiornate), istantanea `strikeDamage.json` (cambiano solo 7 fixture Spadaccino).
  - Mighty Bulwark: `flatModifierDefaultType.test.ts`.
  - Copertura: `activeEffects.test.ts` (quattro scelte).

## Comandi e risultati

- Test mirati per ogni voce, `vitest --poolOptions.forks.maxForks=2`: Skysunder 35/35; Spadaccino, classFeature e riferimenti verdi (riferimenti 1619 passati, 3 saltati); guardiano 113/113; copertura ed effetti 308/308.
- Visti rossi prima della correzione: Skysunder, Colpo Preciso, Mighty Bulwark. **Per la copertura no**: il test è stato scritto e la correzione fatta nello stesso passo.
- Tutti i file di test toccati insieme: 28 file, 1887 passati, 3 saltati. Audit `loader.fidelity`: 15/15.
- `npm run -s generate:pf2e-data`, `npx tsc -b` (exit 0), eslint sui file toccati (un solo avviso, preesistente).

## Non verificato

- Suite completa, `test:isolated`, `test:guardie`, build e gli altri audit degli effetti: non eseguiti.
- `src/audit/k16Occorrenze.baseline.json` elenca ancora Precise Strike tra le regole viste «solo a spunte accese»: l'esito non cambia (il confronto è sull'effetto), la riga si aggiorna al prossimo giro completo.
- Il censimento è partito da parole chiave (circa 1.050 righe in codice, `ES` voce per voce, i report): uno scostamento senza quelle parole può essere sfuggito. Le tranche dei testi creature sono coperte solo in parte.
- Nessuna prova nel browser.

## Da ricontrollare nel browser

1. **Skysunder** equipaggiata: nel pannello situazionale c'è la sua spunta. Spenta: nessun dado in più. Accesa: il Colpo mostra letale d4 e il dado del dono; la spunta si spegne dopo l'attacco.
2. **Spadaccino di 1° con stocco, senza panache**: il danno mostra +2 di precisione.
3. **Guardiano con Mighty Bulwark e armatura Baluardo, Copertura standard**: sul tiro Riflessi contro un effetto ad area il +2 di copertura si somma al +4.
4. **Effetto Copertura → «Maggiore da prono»**: CA invariata; accendendo «Contro attacchi a distanza» la CA sale di 4; spegnendo torna com'era.
