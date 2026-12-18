# Fix: linguetta «Forma» con un talento senza incantesimo di forma

## Esito

Fatto: gruppi 1-3, più le due correzioni della revisione (`docs/report/revisione-695.md`: B1 elemento del cancello per Elemental Transformation, B2 CA umanoide più alta per Animal Shape). Branch `claude/fix-linguetta-forma-talenti` da `origin/lavoro/migliorie-6` (11489d0c2), base unita 01d2d02e1 (conflitto in `qaFixtures.ts`: tenute sia `QA_SPECS_SACRED_FORM` sia `QA_SPECS_FORME_TALENTI`), PR in bozza https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/695. `test:guardie` e `check:delegato`: vedi «Comandi eseguiti».

Causa: `hasBattleFormTab` apriva la linguetta solo con un incantesimo di forma, con la Forma Selvaggia o con un talento che `hasBattleFormSource` riconosce (tratto `polymorph` **e** «battle form» nel testo). Rampaging Form non ha il tratto metamorfosi, Spirit Guide Form e A Little Bird Told Me... non hanno la frase: con il solo talento la linguetta non c'era, anche se il catalogo ha la loro forma. I talenti che danno «gli effetti di un X di rango N» senza un incantesimo (Rat Form, Form of the Bat...) o non aprivano la linguetta o la aprivano con l'elenco di tutte le forme (ripiego) e con il rango sbagliato.

## File e comportamento

- `src/utils/battleFormTab.ts`
  - `hasBattleFormTab`: in più `hasFeatFormSource` (solo per la linguetta; `hasBattleFormSource` resta com'è perché regge anche la riga manuale «forma da battaglia» del pannello situazionale).
  - `hasFeatFormSource`: un talento effettivo con una forma propria nel catalogo (famiglia = nome del talento) o con una voce di `featBattleForms.ts`.
  - `getBattleFormFamilyOptions`: fonte `feat` anche per le famiglie di `featBattleForms.ts`; varianti limitate a quelle del talento quando il talento è l'unica fonte (Bat Form: forma aerea solo pipistrello); varianti legate all'eredità (`VARIANT_HERITAGE`: Rampaging Form di fuoco per tutti i kitsune tranne il Vento Gelido, di ghiaccio solo per lui).
  - `getBattleFormRankOptions(…, 'feat')`: il rango della forma propria del talento, oppure il rango che il talento dà (fisso, o dal rango della forma fino a metà del livello per Elemental Transformation). Una variante che nessun talento copre non ha ranghi per la fonte talento (Bat Form con anche l'incantesimo Forma Aerea: l'uccello solo dall'incantesimo).
- `src/utils/featBattleFormGrants.ts` (nuovo): talenti effettivi per nome (`effectiveFeatNames`, prima dentro `knownNames`), voci attive di `featBattleForms.ts` (`activeFeatGrants`: livello minimo, talento richiesto), `grantCovers`, `isIndefiniteFeatForm`. Letto da `battleFormTab.ts` e `battleFormState.ts`.
- `src/utils/battleFormState.ts` (`activateBattleForm`): con fonte `feat`, una forma di Cambiare Forma senza scadenza (Animal Shape, Crawling Form, Critter Shape al 4° con Animal Shape) si attiva senza contatore di round («Senza scadenza» / «No time limit» nella linguetta); le altre tengono la durata dell'incantesimo come prima.
- `src/data/featBattleForms.ts` (nuovo): talento → famiglia, rango, varianti, livello minimo, talento richiesto, durata indefinita, `ownAcIfHigher` (Animal Shape), `kineticElementChoice` (Elemental Transformation). Chiave = nome inglese del talento (slug e `_id` si risolvono col nome, come già faceva `knownNames`).
- Revisione B1: `getBattleFormChoices` (nuova, `battleFormTab.ts`) dà le scelte della forma per fonte e rango; con la fonte talento di Elemental Transformation la scelta dell'elemento offre solo gli elementi di `getKineticistElements` (uno, o due col cancello doppio; senza cancello scelto restano tutti). `BattleFormTab.tsx` la usa al posto del filtro che aveva dentro (stesso comportamento per la tradizione di Forma Selvaggia e le opzioni da un rango in su). L'incantesimo Forma Elementale lascia i sei elementi.
- Revisione B2: `computeBattleFormView` (`battleFormView.ts`), con la fonte talento di Animal Shape, confronta la CA della forma con `getAC` del personaggio (stesse penalità di condizione) e usa la più alta: `ac.ownAc`, `ac.total` = quella propria, senza gli interruttori della forma. La linguetta scrive «La tua CA, più alta di quella della forma (35)» (EN «Your own AC, higher than the form's (35)», chiave nuova `battleForm.acOwn`) al posto della formula e nasconde «Sostituisce la tua CA…». Non vale per l'incantesimo Forma Animale né per Critter Shape al 4°.
- `src/utils/__fixtures__/qaFixturesFormeTalenti.ts` (nuovo) + riga in `qaFixtures.ts` + `scripts/qa/fixtures/FT1…FT6*.json` + README: fixture per le ricette del QA.
- `docs/MAPPA-APP.md`: voce «Fonti della linguetta Forma» (riga nuova separata da quella delle forme, che la PR #693 modifica).

### Talenti, uno per uno (checklist 13)

| Talento | Slug / `_id` | Frase della description | Cosa offre la linguetta | Test |
|---|---|---|---|---|
| Rampaging Form (kitsune 17) | `rampaging-form` / `Zl6vDXJEM7Lbp8JQ` | «Once per day, when you Change Shape into a fox, you can instead gain the effects of both the canine form of 5th-rank animal form and 7th-rank fiery body for 1 minute»; Special: «If you are a frozen wind kitsune, your form is ice instead of fire» | famiglia «Rampaging Form», forma di fuoco, oppure di ghiaccio col Kitsune del Vento Gelido; rango della forma | `battleFormFeatSources.test.ts` gruppo 1 (17° sì, 16° no; due eredità), DOM `BattleFormTab.featSources.test.tsx` |
| Spirit Guide Form (Scion of Domora 14) | `spirit-guide-form` / `WKRSBu7H9miAwUaR` | «Frequency once per day … You fuse with your spirit guide, becoming a hybrid being … This effect lasts 1 minute» | famiglia «Spirit Guide Form» (artiglio o fauci dalla scelta della forma) | gruppo 1 (14° sì, 13° no; slot d'archetipo con Archetipo Gratuito spento/acceso), DOM (EN e IT) |
| A Little Bird Told Me... (Venture-Gossip 8) | `a-little-bird-told-me...` / `Vm8Zhwa2zvXhfT5c` | «You transform into a small bird, such as a finch or a sparrow … you can't make Strikes» | famiglia del talento | gruppo 1 |
| Rat Form (ratfolk 9) | `rat-form` / `SuEmijj909yxmYOO` | «You gain the effects of a 1st-rank pest form spell, but you must assume the battle form of a Tiny rat» | Forma di Parassita, rango 1 (prima: tutte le forme, ripiego) | gruppo 2, fixture FT4 |
| Critter Shape (beastkin 1) | `critter-shape` / `F6C25qZ9UNYPw7pj` | «While in critter shape, you gain the effect of a 1st-rank pest form … You can remain in critter shape for up to 10 minutes»; da Animal Shape: «If you have the Critter Shape feat, you can choose to gain the effects of a 4th-rank pest form, can remain in critter shape indefinitely» | Forma di Parassita, rango 1 (10 minuti = quelli di pest form); con Animal Shape anche rango 4, senza scadenza | gruppo 2 (ranghi e durate) |
| Crawling Form (yaoguai 1) | `crawling-form` / `eQl4yt4oZp8U0Sfr` | «You can Change Shape to assume a crawling form. While in crawling form, you gain the effect of a 1st-rank pest form» | Forma di Parassita, rango 1, senza scadenza (Cambiare Forma, nessuna durata nel testo) | gruppo 2 (rango e durata) |
| Form of the Bat (dhampir 13) | `form-of-the-bat` / `H965m1koFvY4FQkF` | «You gain the effects of a 4th-rank pest form, except you always transform into a bat» | Forma di Parassita, rango 4 | gruppo 2 (13° sì, 12° no), DOM |
| Bat Form (Vampire 10) | `bat-form` / `FOk8xTCHcHYyENu2` | «You gain the effects of a 4th-rank pest form spell. At 14th level, … a 4th- or 5th-rank aerial form spell instead (bat form only)» | Parassita rango 4; dal 14° anche Forma Aerea, solo pipistrello, rango 4 o 5 | gruppo 2 (13° e 14°) |
| Animal Shape (beastkin 17) | `animal-shape` / `OpSHTPkoZDrqR0Mq` | «choose either aerial form, animal form, dinosaur form, or insect form … the effects of a 5th-rank casting of your chosen form spell … You can remain in animal shape indefinitely» | le quattro famiglie al rango 5 (Foundry non salva la scelta: sono offerte tutte), senza scadenza; la CA propria quando è più alta («can use your humanoid form's AC if it's higher») | gruppo 2 (16°/17°, slug e `_id`, durata, CA più alta e più bassa), DOM, fixture FT6 |
| Elemental Transformation (kineticist 10) | `elemental-transformation` / `KwYtlupIsQyx7n8Z` | «You're affected by an elemental form spell with the same trait as your kinetic element … You can heighten it to any spell rank up to half your level rounded up» | Forma Elementale dal rango 5 a metà del livello (10° → 5; 13° → 5-7), 1 minuto, solo l'elemento del cancello | gruppo 2 (ranghi, durata, elementi), fixture FT5 |
| Worm Form | `worm-form` | già funzionava (polymorph + «battle form», famiglia del talento) | invariato | sonda |

### Esclusi, con il motivo

- **Animal Rage** (barbaro): «you use your own statistics, temporary Hit Points, and unarmed attacks instead of those granted by animal form». **Dragon Transformation** (barbaro): «except that you use your own AC and attack modifier, you apply your extra damage from Rage». La linguetta mostrerebbe CA e Colpi della forma, che il talento esclude: serve un supporto «statistiche proprie» nella vista (lavoro a parte).
- **Gruppo 4, lotto a parte (deciso dal coordinatore): talenti che fanno LANCIARE l'incantesimo di forma come innato e non sono registrati negli innati.** Mancano anche dalla lista degli incantesimi, non solo dalla linguetta (sonda: `innateSpells` vuoto dopo `recalculateCharacter`; nessuno dei loro `_id` in `innateSpellSources*.ts`). Con la riga di registro la linguetta segue da sola (come Ancestor's Rage, già registrato). Questa PR non tocca `innateSpellSources*.ts`.

  | Talento | Slug | `_id` | File (sotto `src/data/pf2e/feats/`) | Liv. | Incantesimo e rango dalla description |
  |---|---|---|---|---|---|
  | Form of The Sea | `form-of-the-sea` | `Gf8tvmmv7e72A2ws` | ancestry/athamaru/level-17/form-of-the-sea.json | 17 | Elemental Form 7°, innato primordiale 1/giorno, solo acqua |
  | Merge with the Source | `merge-with-the-source` | `Ekk2iEYMAXYT3EK2` | ancestry/centaur/level-17/merge-with-the-source.json | 17 | a scelta: Angel/Daemon/Demon/Devil Form (divino, Faithspeaker) o Elemental/Plant Form (primordiale, Greenspeaker), 7°, 1/giorno (ha un ChoiceSet) |
  | Form of the Beloved Mother | `form-of-the-beloved-mother` | `GDyYYA91A3r80Oec` | ancestry/nagaji/level-17/form-of-the-beloved-mother.json | 17 | Animal Form 5°, innato occulto 1/giorno, solo serpente (+ Slither) |
  | Fey Influence | `fey-influence` | `dIIqejy4JAVuF0I8` | ancestry/shared-ancestry-feats/level-5/fey-influence.json | 5 | solo con la scelta Cat Sith: Pest Form innato primordiale 1/giorno (solo gatto); le altre scelte danno altri incantesimi |
  | Fey Ascension | `fey-ascension` | `IzNyByUBNH94MDOr` | ancestry/shared-ancestry-feats/level-9/fey-ascension.json | 9 | solo con la scelta Cursed Bluebird: 1/giorno Pest Form 4° (solo uccello) su sé o su un alleato consenziente |
  | Skeletal Transformation | `skeletal-transformation` | `TtSLIMiNw1hqMui5` | ancestry/skeleton/level-13/skeletal-transformation.json | 13 | Animal Form innato divino 1/giorno, rango a scelta 3°, 4° o 5° |
  | Trickster Tengu | `trickster-tengu` | `oItG5dqlPEi8wNnR` | ancestry/tengu/level-17/trickster-tengu.json | 17 | Aerial Form (solo uccello) o Cursed Metamorphosis, 7° innato primordiale, 1/giorno in tutto |
  | Stone Form | `stone-form` | `GYvaR6ZD8ZKdQWrF` | ancestry/versatile-heritages/oread/stone-form.json | 17 | Elemental Form 7° innato primordiale 1/giorno, solo terra |
  | Storm Form | `storm-form` | `FBhBnyGX0Uje0tbJ` | ancestry/versatile-heritages/sylph/storm-form.json | 17 | Elemental Form 7° innato primordiale 1/giorno, solo aria |
  | Shape of the Dragon | `shape-of-the-dragon` | `eR0sifECG27CC4do` | archetype/dragon-disciple/shape-of-the-dragon.json | 14 | Dragon Form 7° innato arcano 1/giorno; 8° dal 16° livello, 9° dal 18° |
  | Shape of the Cloud Dragon | `shape-of-the-cloud-dragon` | `1fVKWWYjlVtOECku` | archetype/dragon-disciple/shape-of-the-cloud-dragon.json | 14 | come Shape of the Dragon, drago delle nuvole (Colpi propri nel testo) |
  | Phoenix's Flight | `phoenix's-flight` | `l80R1OduACbaeKtR` | archetype/familiar-sage/phoenixs-flight.json | 16 | Monstrosity Form innato occulto 1/giorno, solo fenice (rango non scritto: quello dell'incantesimo) |

  Lo slug è quello del loader (`LoadedFeat.id`, apostrofo conservato). Shape of the Dragon / Cloud Dragon hanno già un rilevatore in `dragonDisciple.ts` (`SHAPE_OF_THE_DRAGON`), ma nessuna riga di innato.
- **Repertorio**: Walk the Wilds, Wind Seeker, Monstrous Inclinations (animista), Faceless Trickster (bardo) aggiungono l'incantesimo al repertorio: con l'incantesimo nel repertorio la linguetta c'è già.
- **Non fonti**: Dragon Arcana (lista di incantesimi), Magic Warrior Dedication (maschera), Elemental Apotheosis (solo Velocità e scurovisione), Form Retention (durata).
- **Oggetti (lotto a parte, non fatto)**: circa 30 oggetti «lanciano» una forma del catalogo e nessuno è in `spellGrantingItems.ts` (né in altri registri): Bag of Cats (Animal Form 3°, gatto), Cloak of the Bat e Greater (Pest Form 4°), Collar of Inconspicuousness (Pest Form sul compagno), Curious Teardrop (Elemental Form 7°, metallo), Elemental Fragment e Greater/Major (Elemental Form 5°+), Golden Blade of Mzali (Elemental Form 7°, fuoco), Robe of Stone (Elemental Form, terra), Saurian Spike e Greater/Major (Dinosaur Form), Clay Sphere (Major) (Plant Form), Scarab Cuirass (Pest Form 1°, scarabeo), Spirit Bulb e Greater/Major (Plant Form 5°+), The Tyrant (Dragon Form, metà livello), Tooth and Claw Tattoo e Greater/Major (Animal Form 3°+), Wyrm's Wingspan Greater/Major (Dragon Form), Bloodhammer Reserve (tre versioni, Animal Form a caso), Tea Fancies (Pest Form), Pistol of Wonder (Dinosaur Form su un risultato del d100); più i bastoni (Animal/Beast/Fluid Form/Dragonprism/Arboreal/Atmospheric/Cythbikian/Hell Staff, Lini's Leafstick, Wyrm Drinker) e le bacchette, che passano dal sistema dei bastoni. È un terzo percorso di dati (attivazioni degli oggetti): da assegnare a parte. Apricot of Bestial Might e Wand of Hybrid Form: la forma non è nel catalogo.
- **Privilegi di classe e azioni**: la scansione (`classfeatures`, `actions`) non ha trovato fonti di forma oltre a quelle già gestite (Forma Selvaggia del Druido).
- **Eredità kitsune** (Dark Fields, Earthly Wilds): «Your alternate form is a fox, which has the statistics of 1st-rank pest form» (Cambiare Forma dell'ascendenza). Non è un talento: non coperto, candidato per lo stesso lotto degli oggetti o una voce in più di `featBattleForms.ts` letta per eredità.

## Comandi eseguiti (con risultato)

- Sonda temporanea (`src/utils/zzProbeForme.test.ts`, cancellata prima del commit): 44 talenti che citano un incantesimo o un effetto di forma, uno per uno con `recalculateCharacter` → `hasBattleFormTab` / famiglie / innati. Da lì i gruppi 1-4.
- `npx vitest run src/utils/battleFormFeatSources.test.ts`: 13 rossi prima del fix, verdi dopo; poi aggiunti il caso «variante non coperta», Animal Shape con `_id`, Critter Shape + Animal Shape e le durate (3 rossi con la durata indefinita tolta, verdi dopo): 21 verdi.
- `BattleFormTab.featSources.test.tsx`: 5 verdi; il test del nome italiano della forma di ghiaccio è stato visto rosso togliendo la voce di `NAME_IT`.
- Test dell'area (rilanciati dopo l'ultima modifica): `battleFormFeatSources`, `BattleFormTab.featSources`, `battleFormTab`, `BattleFormTab`, `BattleFormTab.angelPicker.dom`, `BattleFormTab.n09.dom`, `battleFormN08` → 97 verdi. Prima ancora, con `battleFormState`, `inventorArmor`, `battleForms`, `battleFormView`, `druidWildShapeBattleForm`, `featLevelDetectors`, `qaFixtures`, `sf2Qa2R5`: il primo giro ha mostrato 7 rossi miei (varianti svuotate con la sola fonte incantesimo, `every()` su lista vuota), corretti.
- `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts -t "FT[1-4]-"`: 4 JSON scritti, 44 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 6 file `.ts/.tsx` toccati: pulito.
- `qaFixtures.test.ts` completo + `inventorArmor`, `battleFormState`, `battleForms` (dopo l'ultima modifica): 2789 verdi, 30 saltati (i saltati c'erano già).
- Revisione: `git merge origin/lavoro/migliorie-6` (01d2d02e1), conflitto in `qaFixtures.ts` risolto tenendo le due liste; `qaFixtures`, `battleFormFeatSources`, `BattleFormTab.featSources`, `battleFormTab` verdi, `tsc -b` pulito.
- Revisione B1/B2: `battleFormFeatSources.test.ts` 25 verdi (4 nuovi); i due test principali visti rossi togliendo `ownAcIfHigher` e `kineticElementChoice` dai dati, verdi dopo. `QA_FIXTURES_WRITE=1 … -t "FT"`: FT5 e FT6 scritti. Tutti i `BattleFormTab*.test.tsx` e `battleForm*.test.ts` più `src/i18n`: 46 file, 480 verdi; con `qaFixtures`, `battleFormView`: 2874 verdi, 30 saltati. `tsc -b` pulito, eslint pulito sugli 8 file toccati.
- Dopo il via (PC libero, W finito), sulla punta 3ff206c3e, uno alla volta:
  - `npm run check:delegato -- --base origin/lavoro/migliorie-6`: **VERDE** (22 file; tsc 0 errori, eslint 0 problemi su 13 file, fixture QA verdi, 13 file di test verdi, chiavi i18n allineate, `src/data/pf2e/` intatto). Note: area saltata (manca `--allow`); un file d'aspetto toccato, da guardare a 1440 e 375 (ricette sopra).
  - `npm run test:guardie` (con gli audit): **tutto verde in 533 s**: principale 90 file, 5107 verdi e 30 saltati; audit 12 file, 160 verdi; isolati 3 file, 14 verdi.

## Checklist

1. Test rosso prima del fix: sì, i 13 di `battleFormFeatSources.test.ts` visti rossi; il test DOM e il 14° nati dopo (vedi «Test visti rossi»).
2. Stringhe in entrambe le lingue: una chiave nuova (`battleForm.acOwn`, IT ed EN, provata dal test DOM nelle due lingue); un nome italiano nuovo di forma («Forma Furiosa (Kitsune del Vento Gelido)», composto da nomi approvati), provato in IT e EN. Il test DOM controlla anche «Forma della Guida Spirituale», «Forma di Parassita», «Forma Furiosa» e l'assenza di chiavi `battleForm.` grezze.
3. Nomi inglesi nell'interfaccia italiana: nessun testo nuovo; le famiglie passano da `getBattleFormNameIt` come prima.
4. Slug e `_id`: sì, ogni talento provato con slug e `_id` (anche `a-little-bird-told-me...` con i puntini); Animal Shape solo slug.
5. Livello: sì, sotto e sopra la soglia (Rampaging 16/17, Spirit Guide 13/14, Form of the Bat 12/13, Bat Form 13/14 per la forma aerea, Elemental Transformation 9/10/13).
6. Righe inerti nel pannello situazionale: n.a.; `hasBattleFormSource` (che regge la riga manuale) non è cambiato apposta.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: le due schede leggono lo stesso `hasBattleFormTab` (`DesktopCharacterLayout`, `MobileCharacterSheet`); ricette a 1440 e 375.
9. Doppia applicazione: n.a. (solo la linguetta; nessun modulo dedicato a questi talenti, controllato con grep).
10. Il report dice quello che fa il codice: sì, conteggi e casi dai test.
11. Regola dal manuale: frasi delle description copiate nella tabella; manuali non consultati (le description bastano, nessun dubbio di regola).
12. Advisor: consultato prima del codice e prima del push, con la checklist davanti (sezione «Advisor»).
13. Estensione ad altri oggetti: sì, una riga per talento nella tabella, con frase e test.
14. Test di tutta l'area: sì, grep degli slug nei `*.test.ts(x)` (`rat-form` in `battleFormTab.test.ts` e `inventorArmor.test.ts`, `Rampaging` in `battleFormState.test.ts`) e lanciati.
15. Tutte le strade dello stesso dato: lettori della linguetta: `DesktopCharacterLayout`, `MobileCharacterSheet`, `SheetTabContent`, `BattleFormTab` (famiglie, ranghi, fonti). Il rango scelto arriva a `activateBattleForm` / `computeBattleFormView` come per gli incantesimi.
16. Collisioni e doppioni: numeri fixture 905-910 (la PR #693 usa 861-864); famiglie uniche per nome nel selettore come prima.

## Test visti rossi prima del fix

- `src/utils/battleFormFeatSources.test.ts`: tutti i 13 test rossi prima del fix (Rampaging/Spirit Guide/A Little Bird: linguetta assente; Rat Form: ripiego; Bat Form, Animal Shape: elenco di tutte le forme; Elemental Transformation: `[5]` invece di `[5, 6, 7]`), verdi dopo.
- `battleFormFeatSources.test.ts` › «Bat Form con anche l'incantesimo Forma Aerea…»: scritto dopo; rosso sulla prima versione del fix (dava `[4]` alla variante uccello), verde dopo la correzione. Sul codice di partenza è rosso (nessuna fonte talento).
- `battleFormFeatSources.test.ts` › «durata: crawling-form», «durata: animal-shape», «Critter Shape con Animal Shape: al 4° rango non scade…»: rossi con la durata dell'incantesimo al posto di `isIndefiniteFeatForm`, verdi dopo.
- `BattleFormTab.featSources.test.tsx` › «Rampaging Form attiva del Kitsune del Vento Gelido: nome tutto italiano…»: rosso senza la voce di `NAME_IT` («Forma Furiosa (Frozen Winds Kitsune)»), verde dopo.
- Revisione: `battleFormFeatSources.test.ts` › «Elemental Transformation: la scelta dell'elemento propone solo quello del cancello…» e «Animal Shape: … CA propria più alta: la vista usa quella»: rossi togliendo `kineticElementChoice` e `ownAcIfHigher` da `featBattleForms.ts`, verdi dopo. Gli altri due casi di Animal Shape (CA più bassa; incantesimo e Critter Shape) controllano che la regola non si allarghi: verdi in tutti e due i modi. Il test DOM «Animal Shape attiva con la CA propria più alta…» scritto dopo il fix.
- `BattleFormTab.featSources.test.tsx`, gli altri: scritti dopo il fix, non visti rossi. Sul codice di partenza fallisce per costruzione: la prima riga di ogni test chiede `hasBattleFormTab` vero (era falso, come mostra il test unitario), e per Form of the Bat il selettore partiva dall'elenco di ripiego («Boar Form» per prima).

## Da ricontrollare nel browser

Fixture in `scripts/qa/fixtures` (generate da `qaFixturesFormeTalenti.ts`). Ogni riga a 1440 (linguetta «Forma» della scheda desktop) e a 375 (scheda mobile, linguetta «Forma» nella barra delle linguette), in IT e in EN.

I numeri delle anteprime sono controllati sul file salvato dal `check` di ogni fixture (`qaFixtures.test.ts`), non scritti a memoria.

1. `FT1-kitsune-rampaging-form-L17`: aprire la scheda. Atteso: la linguetta «Forma» c'è (prima mancava). Aprirla: «Nessuna forma da battaglia attiva. Scegline una qui sotto per vederne i numeri e attivarla.» (EN «No battle form is active. Pick one below…»); selettore «Forma» con una sola voce, «Forma Furiosa» (EN «Rampaging Form»); nessun selettore «Variante»; nessuna riga «Nessuno dei tuoi incantesimi o talenti corrisponde…»; «Rango» bloccato su 9. «Anteprima (la forma non è attiva)»: CA 35, PF temporanei 20, Velocità Terrestre 12 m e Volo 12 m (EN 40 ft), Fauci «Attacco +28» (il Colpo senz'armi del Guerriero batte il +18 della forma) e «Danni 4d8+7» più 1d4 Fuoco, Immunità Fuoco, Debolezze Freddo 5 e Acqua 5, Resistenze Precisione 10. Premere «Attiva forma»: intestazione «Forma Furiosa», «Rango 9 · Durata: 10 round (1 min)» (EN «10 rounds (1 min)»); «Termina forma» la toglie.
2. `FT2-kitsune-vento-gelido-rampaging-form-L17`: come la riga 1, ma: l'unica forma è quella di ghiaccio; Fauci +28 4d8+7 più 1d4 Freddo, Immunità Freddo, Debolezze Fuoco 5 e Acqua 5. «Attiva forma»: intestazione «Forma Furiosa (Kitsune del Vento Gelido)» (EN «Rampaging Form (Frozen Winds Kitsune)»), nessuna parola inglese in italiano.
3. `FT3-guerriero-spirit-guide-form-L14`: aprire la scheda. Atteso: linguetta «Forma» presente; selettore «Forma» con la sola voce «Forma della Guida Spirituale» (EN «Spirit Guide Form»), «Rango» bloccato su 14; selettore «Attacco» (EN «Attack») con artiglio e fauci. Anteprima con l'artiglio: «Attacco +29» (il Guerriero ha +25: vale il +29 della forma), «Danni 3d6+5» Tagliente più 1d6 Forza; con le fauci: +29, 3d10+5 Perforante più 1d6 Forza; Resistenze «Tutti i danni 10». Nessuna CA della forma (resta quella del PG). «Attiva forma» → «Durata: 10 round (1 min)».
4. `FT4-ratfolk-rat-form-L9`: linguetta «Forma». Atteso: selettore «Forma» con la sola «Forma di Parassita» (EN «Pest Form»), «Rango» bloccato su 1; nessuna riga «Nessuno dei tuoi incantesimi o talenti corrisponde a una forma del catalogo: le mostro tutte.» (prima c'era, con l'elenco di tutte le forme). Anteprima: CA 24, Terrestre 6 m (EN 20 ft), Debolezze Fisico 5, nessun Colpo. «Attiva forma» → «Durata: 100 round (10 min)».
5. `FT5-cinetista-fuoco-elemental-transformation-L10` (revisione B1): linguetta «Forma». Atteso: selettore «Forma» con la sola «Forma Elementale» (EN «Elemental Form»), «Rango» bloccato su 5; il selettore dell'elemento ha una sola voce, «Fuoco» (EN «Fire»), e non aria, terra, metallo, acqua, legno. «Attiva forma» → «Durata: 10 round (1 min)».
6. `FT6-guerriero-animal-shape-armatura-L17` (revisione B2; Guerriero 17° con armatura completa e Animal Shape): linguetta «Forma», selettore «Forma» su «Forma Animale» (EN «Animal Form»), «Rango» bloccato su 5. Atteso nell'anteprima: CA **39** con sotto «La tua CA, più alta di quella della forma (35)» (EN «Your own AC, higher than the form's (35)») e senza la riga «Sostituisce la tua CA: contano solo i bonus di stato e di circostanza e le penalità.». Controprova: togliere l'armatura dall'inventario (o disequipaggiarla) e tornare alla linguetta: la CA torna quella della forma, 35, con la formula «18 + livello» e la riga «Sostituisce la tua CA…». «Attiva forma» → «Durata: Senza scadenza» (EN «No time limit»).
7. Nessuna regressione: una fixture con un incantesimo di forma già usata nei QA (per esempio `O3S3-chierico-forma-angelica-L13`): la linguetta «Forma» e il selettore come prima (famiglia Forma Angelica, tre voci in «Variante»).

## Non verificato

- Browser: nessun giro (come da brief); ricette sopra.
- Frequenza («una volta al giorno», «una volta all'ora») dei talenti: la linguetta non la mostra (non la mostrava neanche per gli incantesimi); la durata viene dall'effetto (1 minuto per Rampaging e Spirit Guide).
- Le restrizioni di forma dentro Forma di Parassita (Form of the Bat «sempre pipistrello», Rat Form «ratto Minuscolo», Critter Shape «il tuo animale») non sono imposte: Forma di Parassita non ha varianti nel catalogo. Animal Shape offre le quattro famiglie perché Foundry non salva la scelta (la scelta salvata sul talento è nel secondo lotto).
- Animal Rage e Dragon Transformation, gruppo 4, oggetti, eredità kitsune: fuori da questa PR (vedi «Esclusi»).
- Nessuna fixture per Crawling Form, Critter Shape, Bat Form, Form of the Bat (ascendenze versatili e archetipi difficili da costruire nel generatore): coperti dai test unitari, non dalle ricette. FT6 usa un umano con retaggio «Versatile Human» perché il generatore delle fixture non ha i retaggi versatili (Beastkin); Animal Shape non ha prerequisiti.

## Altri lettori controllati

`DesktopCharacterLayout` (`formTabVisible`), `MobileCharacterSheet` (`hasForm`), `SheetTabContent`, `BattleFormTab` (`usableSources`, `ranks`), `showManualBattleFormToggle` (invariato: legge `hasBattleFormSource`, non toccato). `MAPPA-APP.md` aggiornata (voce «Fonti della linguetta Forma»).

## Decisioni (prese da me, da confermare se serve)

- **Animal Shape offre le quattro famiglie** (aerea, animale, dinosauro, insetto) al 5° rango: il talento dice di sceglierne una per sempre, ma Foundry non salva la scelta. Al tavolo il giocatore prende la sua; aggiungere una scelta al talento è un lavoro di piano/scelte, fuori area.
- **Animal Shape, CA umanoide (revisione B2)**: si confrontano i due totali con le stesse penalità di condizione; gli interruttori «+N CA solo se…» della forma vanno con la forma e spariscono quando vince la CA propria. Non vale per Critter Shape al 4° («just as you can with Animal Shape» riguarda la durata e il ritorno alla forma, non la CA).
- **Elemental Transformation senza cancello scelto (revisione B1)**: se il personaggio non ha ancora un elemento, la scelta resta con i sei elementi invece di sparire.
- **Frequenza non mostrata** («una volta al giorno», «una volta all'ora»): un promemoria nella linguetta toccherebbe `BattleFormTab.tsx`, `en.ts` e `it.ts`, già cambiati da #691 e #693; la linguetta non la mostra neanche per gli incantesimi.
- **Durata**: quella dell'incantesimo di cui il talento dà gli effetti, salvo i Cambiare Forma senza scadenza nel testo (Animal Shape, Crawling Form, Critter Shape al 4° con Animal Shape): lì «Senza scadenza».
- **Nome italiano nuovo**: «Forma Furiosa (Kitsune del Vento Gelido)» per la forma di ghiaccio di Rampaging Form, composto dai nomi già approvati del talento («Forma Furiosa», translations.ts) e dell'eredità («Kitsune del Vento Gelido»). Nessun termine nuovo.
- **Esclusi** come scritto sopra (gruppo 4 al coordinatore; Animal Rage e Dragon Transformation; oggetti; eredità kitsune con forma di volpe).

## Advisor

2 consultazioni. Prima del codice: censimento diviso in gruppi con fix diversi, `hasBattleFormSource` lasciato fuori (riga del pannello situazionale), variante di Rampaging Form per eredità, gruppo 4 subito al coordinatore, censimento degli oggetti da completare. Prima del push: rilettura completa delle description (ha portato alla durata indefinita di Animal Shape/Crawling Form, a Critter Shape con Animal Shape e alla nota sulla CA di Animal Shape), test di A Little Bird senza Colpi, numeri esatti delle anteprime nei `check` delle fixture (che hanno fatto emergere il nome inglese della forma di ghiaccio in italiano), confronto di Rampaging Form con Animal Form canino al 5° prima di dirlo sospetto.

## Candidato strumento

- «Un talento cita un incantesimo di forma o un effetto del catalogo, ma con il solo talento la linguetta non c'è o mostra il ripiego» → un test di guardia che scorre i talenti con `@UUID[...spells-srd.Item.<famiglia del catalogo>]` o `feat-effects` del catalogo e chiede, per ognuno, linguetta + famiglia oppure una voce in una lista chiusa di esclusi motivati (la sonda di questo lavoro, resa permanente).

## Sovrapposizioni

- PR #691 e #693 toccano `BATTLE_FORM_FIXES` in `errataSystem.ts`, `battleFormView.ts` e `BattleFormTab.tsx`: la prima versione di questa PR non toccava nessuno dei tre; le correzioni della revisione toccano `battleFormView.ts`, `BattleFormTab.tsx`, `en.ts` e `it.ts`, dopo l'unione della base che contiene #691 e #693. `docs/MAPPA-APP.md`: #693 cambia la riga «Forme di battaglia»; la mia voce è una riga nuova più sotto, separata da una riga invariata.
- #693 aggiunge la fixture `SF4` con Rampaging Form (numeri 861-864); le mie sono 905-908.
- Testo dell'effetto Foundry di Rampaging Form (non corretto, nessun numero toccato): la description dell'effetto dice «living ice» anche per la versione di fuoco, Speed 30 e Fauci 2d8; le regole danno terra 40 e Fauci 4d8+7, che sono i numeri della forma canina di Animal Form al 5° rango richiamata dal talento (Fauci 2d8 base, due dadi in più e +7 al 5°; Velocità del canide 40). Sbagliato quindi solo il testo dell'effetto; la linguetta mostra i numeri delle regole. Se l'effetto testuale compare da qualche parte a schermo, è un'errata del testo (non mia area).
- `src/data/battleForms.ts`: ho aggiunto una voce a `NAME_IT` (righe 445-449), lontana dai blocchi che cambia #691 (righe 132-714 nei dintorni di `parseDamageDice`/`resolveDamageDice`); #693 non tocca il file.
