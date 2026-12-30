# Tranche 2, lotti l61-l63 (avventure): testi italiani delle creature

Sessione delegata dal coordinatore, 2026-12-05. Branch `claude/tranche2-l61-l63`, creato da `origin/lavoro/migliorie-6` (672cba07d) e poi aggiornato con il merge della base a641d342a (fast-forward, prima dei commit dei lotti). PR in bozza verso `lavoro/migliorie-6`: link in fondo.

Ogni lotto l'ha tradotto un subagente sonnet, partendo dallo scheletro e dal brief comune. Il brief era aggiornato anche con la regola sui PNG titolati. Poi ho riletto e corretto io. File toccati:

- `src/data/i18n/creatures-tranche-texts/l61.it.json`, `l62.it.json`, `l63.it.json` (file nuovi; si compila solo il campo `it`);
- `src/data/effectNamesIt.ts`: blocco commentato «Tranche 2, lotti l61-l63», dopo «Monarch Wings», lontano dai blocchi delle altre PR.

## Esito

| Lotto | Fonti | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Righe di nomi | Orario (2026-12-05) |
|---|---|---|---|---|---|---|---|
| l61 | Night of the Gray Death, Crown of the Kobold King, Malevolence | Edgrin Galesong → Mateena Lumlin | 122/122 | 44.164 → 50.423 | 1 falso positivo | 23 | 09:16-09:28 |
| l62 | Prey for Death, Night of the Gray Death | Miss Whisper → Vofnir | 145/145 | 44.976 → 51.183 | 7 falsi positivi | 22 | 09:17-09:33 |
| l63 | Shadows at Sundown, Fall of Plaguestone, Rusthenge, Enmity Cycle, Prey for Death | Zaiho → Vilree | 121/121 | 44.477 → 50.576 | 2 falsi positivi | 28 | 09:17-09:31 |

I subagenti hanno confrontato con uno script il loro file con lo scheletro: `_nota`, `lotto`, `name`, `creatures` ed `en` sono identici, nello stesso ordine.

## Correzioni mie dopo la traduzione

- **Effetti nuovi in `effectNamesIt.ts`**, tutti con il nome della capacità:
  - Commanding Shout = **Grido di Comando** (l62);
  - Inspired Recitation = **Recitazione Ispirata** (l63);
  - Compelled Performance = **Esibizione Obbligata** (l63; nome di capacità già in uso nel bestiario, lasciato libero da `creatureSkillNamesItScan`).
- **Alchemical Strike = Pugno Alchemico** (l63 #88, manovale alchemico): il traduttore aveva scritto «Colpo Alchemico», ma `effectNamesIt.test` era rosso, perché «Colpo Alchemico» è già il talento Alchemical Shot. Ho scelto «Pugno», perché il manovale carica con la bomba i suoi attacchi di pugno.
- **Revisione #512 (0 alte, 0 medie, 2 basse, più 2 facoltative), tutto corretto:**
  - B1: in `creatures-bestiary-texts/lotto-1.it.json` il nome della capacità Alchemical Strike passa da «Colpo Alchemico» a «Pugno Alchemico», così la scheda ha un nome solo;
  - B2: tolto il tratto di allineamento «Malvagio» in l63 #29, #67 e #68;
  - facoltative: Graytusk = Zannagrigia (l63 #99); Red Mantis = Mantide Rossa (l62 #77-79).
  - Il coordinatore ha deciso: Greatsword = spadone, Temperbrand = Marchiotempra, Esibizione Obbligata resta.

## Falsi positivi lasciati

- **Maiuscola dopo «Successo critico:» / «Fallimento:»:** in l61 #51 e l63 #30 c'è un nome proprio (Ioseff, Abridan).
- **l62 #50-55 e #87, «roc del gelo» (Frost Roc):** «gelo» è nel nome della creatura, non è un tipo di danno, come «gigante del gelo», «verme del gelo» e «drake del gelo», già approvati. I danni da freddo sono tutti «da freddo».
- **l63 #115, «Fiala di Gelo (Moderata)»:** è il nome approvato dell'oggetto.
- **Scansione mia:** «PF» per HP compare 303 volte nei lotti già approvati. Restano anche i «tiro salvezza di questo tipo» (regole sulle afflizioni): non c'è niente da correggere.

## Nomi nuovi (proposta consigliata, già nei testi)

### l61

| Inglese | Proposta | Voci |
|---|---|---|
| Gray Gardener (organizzazione) | **Giardinieri Grigi** / il Giardiniere Grigio (già in `feats.it.json` e `spellText.ts`) | #94-113 |
| Gray Gardener Assassin / Director General / Enforcer | assassino / direttore generale / esecutore dei Giardinieri Grigi | #94-113 |
| Id Ooze | melma dell'es | #9-12 |
| Tallow Guardian | guardiano di sego | #26-29 |
| The Disciples (PNG titolato) | i Discepoli | #30 |
| Corrupted / Haunted Nosoi; corrupted psychopomp | nosoi corrotto / infestato; psicopompo corrotto | #44-50 |
| Esobok Ghoul | ghoul esobok | #46-48 |
| Undead Brain Collector; phantom brain / brain blisters | collezionista di cervelli non morto; cervello fantasma / vesciche cerebrali | #53, #68-70 |
| Tanglebones | groviglio d'ossa | #63-67 |
| Xarwin's Manifestation; Xarwin Manor (luogo) | manifestazione di Xarwin; Maniero Xarwin | #71-74 |
| Conqueror Worm | verme conquistatore (anche in l62) | #86-93, #119, #122 |
| Guillotine Golem | golem ghigliottina | #114-118 |
| King Merlokrep; Kobold King; Third Seal | Re Merlokrep; Re Coboldo (come «Corona del Re Coboldo»); Terzo Sigillo | #20-22 |
| Cosmic Crypt (luogo) | Cripta Cosmica | #53 |
| malevolence (condizione dell'avventura) | condizione Malevolenza | #74 |
| hand drill | trapano a mano | #61 |

### l62

| Inglese | Proposta | Voci |
|---|---|---|
| Bloodfog | nebbia di sangue | #33-36 |
| Einherji Host | schiera di einherji | #43-49 |
| Frost Roc | roc del gelo | #50-55, #87 |
| Gorumite Infantry / Veteran / Warpriest | fanteria / veterano / sacerdote guerriero gorumita | #57-65 |
| Rage Rider / Roc Rider | cavaliere della furia / del roc | #74-76, #88 |
| Red Mantis Assassin / Conspirator | assassino / cospiratore della Mantide Rossa (dopo la revisione: è la forma più usata nell'app) | #77-79 |
| Valkyrie Tempest | tempesta di valchirie | #132-136 |
| Insult Ordulf; Blade Breath | Insultare Ordulf; Soffio di Lame | #27, #30, #95 |
| Crownhold; Mediogalti Isle (luoghi) | Rocca della Corona; Isola di Mediogalti | #60-66 |
| Mantis Stones; Sarzari access pipes | Pietre della Mantide; condutture d'accesso Sarzari | #66-72 |
| PNG titolati: Bloody Hands, Mantis Keeper, Saint Fang, Silver Saber, The First Blade | Mani Insanguinate, il Custode delle Mantidi, Zanna Santa, Sciabola d'Argento, la Prima Lama (nessuno era già in inglese nell'app) | #37-38, #66-69, #90-95, #106-113, #125-131 |
| Sister Maeri | Sorella Maeri | #114-115 |
| Temperbrand (PNG) | Marchiotempra, come l'oggetto omonimo | #120-124 |

### l63

| Inglese | Proposta | Voci |
|---|---|---|
| Clockwork Belimarius / Serpent Spy | la Belimarius a orologeria / spia serpente a orologeria | #4-8 |
| Primordial Envy | invidia primordiale | #15-17 |
| Rustsworn Initiate | iniziato dei Rustsworn | #18 |
| Strigoi Progenitor / Servant; moroi vampire | progenitore / servitore strigoi; vampiro moroi | #34-36, #63 |
| Ileosa's Shell; Queen Ileosa; Bishop Keppira D'Bear | il guscio di Ileosa; la Regina Ileosa; la Vescova Keppira D'Bear | #38-43 |
| Profane Ghoul; Scarlet Walker; Vlorian Cythnigot | ghoul profano; viandante scarlatto; cythnigot vloriano | #25, #53-60 |
| Sand / Caustic / Mutant Wolf | lupo di sabbia / caustico / mutante | #73-76, #93-94, #106-108 |
| Fiery Leopard; Giant Lightning Serpent; Icy Rat; Stone Horse | leopardo infuocato; serpente del fulmine gigante; ratto gelido; cavallo di pietra | #95-109 |
| Blood Ooze; Alchemical Drudge; Scrapborn; Mechanical Assistant | melma di sangue; manovale alchemico; nato dai rottami; assistente meccanico | #71, #77-78, #87-92 |
| Usij Cultist | il cultista Usij | #81 |
| PNG titolati: The Amalgam, The Behemoth, The Sculptor | l'Amalgama, il Behemoth, lo Scultore | #110-116 |

Graytusk = **Zannagrigia** (dopo la revisione, come Venomfist = Pugno Velenoso, l63 #99). Restano in originale: Erinyes Company, loreavor, dybbuk, noqual, Lord Nar (sul modello di «Lord Guirden»), Ioseff e Anitoli Nostraema (in l61 #41-43 le tre grafie inglesi sono unificate).

## Pre-Remaster

- **l61:**
  - Magic Missile = Sbarramento di Forza (#21);
  - «divinità non malvagia» (#108).
- **l62:** «incantesimi di necromanzia» (#18), resa fedele.
- **l63:**
  - Flame Strike = Immolazione Divina e Sound Burst = Esplosione Sonora (#30);
  - Tanglefoot Bag = Bomba di Colla (#117);
  - tratto di allineamento Evil tolto dopo la revisione (#29, #67, #68), come dice il glossario;
  - «abiurazione / ammaliamento» (#37);
  - «rango» per gli incantesimi (#44, #49).

## Dubbi (facoltativi)

1. **Greatsword, l62 #61-63 e #128:** nel testo c'è «spadone», come in `equipment.it.json`, ma il nome già in uso della capacità #61 dice «Spada a Due Mani». È da uniformare: consiglio «spadone».
2. **Temperbrand = Marchiotempra** sia per il PNG sia per l'oggetto: va bene così, oppure si vuole un nome diverso?
3. **Gray Gardener tradotto** (Giardinieri Grigi): è un'organizzazione, ma l'app la usa già in italiano.
4. **Bubonic Plague, l63 #83:** «danni da sanguinamento», senza «persistenti», come nell'inglese, ma i precedenti t06 e l04 non sono allineati.
5. **Omonimia di Alchemical Strike** nel bestiario (vedi sopra).

## Comandi

- **`controlla.mjs` l61 / l62 / l63:** 122/122, 145/145, 121/121. Restano solo i falsi positivi elencati sopra.
- **`verif-l.cjs`** più la scansione delle regole del brief (Requisiti, Conoscenze, Arcana, sanguinamento, rango, parole vietate, «Punti Ferita di guarigione»): puliti.
- **Guardie pertinenti** (17 file più `creatureSkillNamesItScan`, `maxForks=2`):
  - primo giro: 17/18, con `effectNamesIt.test` rossa su «Colpo Alchemico»;
  - dopo la correzione: 18/18 verdi, 167 test.
- **Orfani** (`bestiaryTexts.orphans`, `summonTexts.orphans`): 2/2 verdi.
- **eslint** su `effectNamesIt.ts`: pulito.
- **`npm run test:guardie`: NON lanciato.** Sul PC gira il controllo completo del coordinatore (circa 1,5 ore), e lui ha chiesto di non lanciare vitest pesanti fino alla fine.

## Non verificato

- `test:guardie`, suite completa, `tsc -b`, build e audit: in CI, oppure nei controlli del coordinatore.
- Nessuna prova nel browser: le frasi sotto sono verificate solo con `includes()` sul file.

## Da ricontrollare nel browser

Per ognuna apri la creatura nel bestiario del GM in italiano, vai alla voce indicata e cerca la frase attesa.

1. **Jekkajak, Smoky Retreat** (l61 #14): «rende Occultate tutte le creature al suo interno».
2. **Ioseff Xarwin, Malevolent Possession** (l61 #56): «Il bersaglio è Controllato da te.»
3. **Gray Gardener Enforcer, Chain Garrote** (l61 #112): «infligge 2d8 danni da sanguinamento».
4. **Bloodfog, Blood Siphon** (l62 #35): «Effetto: Sifone di Sangue (Fallimento critico)».
5. **Saint Fang, Dragon Breath** (l62 #95): «Soffio di Lame (arcano) Soffia una linea di 30 m di lame affilate».
6. **Vofnir, Commanding Shout** (l62): «Effetto: Grido di Comando».
7. **Alchemical Drudge, Alchemical Strike** (l63 #88): «Effetto: Pugno Alchemico».
8. **Aliriel, Drink Essence** (l63 #36): «lo strigoi recupera 21 PF».
9. **Larghezza 375:** le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi delle tre tabelle**, già nei testi con la scelta consigliata.
- **Facoltativo:** i dubbi 1-5. L'1 e il 5 riguardano file fuori da questo lotto.

PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/512
