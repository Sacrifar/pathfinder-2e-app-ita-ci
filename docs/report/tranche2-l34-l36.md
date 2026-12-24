# Tranche 2, lotti l34-l36 (avventure): testi italiani delle creature

Sessione delegata dal coordinatore, 2026-12-05. Branch `claude/tranche2-l34-l36`, creato da `origin/lavoro/migliorie-6` (8e2573ec0). PR in bozza verso `lavoro/migliorie-6`: link in fondo.

Ogni lotto l'ha tradotto un subagente sonnet, partendo dallo scheletro (`scheletro.mjs`) e dal brief comune dei traduttori, aggiornato con la regola dei luoghi. Poi ho riletto e corretto io. I file toccati sono:

- `src/data/i18n/creatures-tranche-texts/l34.it.json`, `l35.it.json`, `l36.it.json` (solo il campo `it`; `names` resta vuoto);
- `src/data/effectNamesIt.ts`: blocco commentato «Tranche 2, lotti l34-l36»;
- `src/utils/creatureTextGuards.ts` e `.test.ts`: guardia dei dadi, vedi sotto.

## Esito

| Lotto | Fonte | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Righe di nomi | Orario (2026-12-05) |
|---|---|---|---|---|---|---|---|
| l34 | Strength of Thousands, Abomination Vaults | Sacuishu → Grave Spinosaurus | 186/186 | 44.747 → 50.829 | 2 falsi positivi | 29 | 07:48-07:59 |
| l35 | Fists of the Ruby Phoenix (Despair on Danger Island, Ready? Fight!) | Hana's Hundreds → Rivka (Yorak) | 151/151 | 44.425 → 49.990 | 2 falsi positivi | 28 | 07:48-08:00 |
| l36 | Fists of the Ruby Phoenix (Ready? Fight!, King of the Mountain) | Shadow Yai → Syndara the Sculptor | 137/137 | 44.957 → 50.423 | 2 falsi positivi | 26 | 07:48-08:04 |

Lo scheletro (`name`, `creatures`, `en`, intestazione) è identico byte per byte in tutti e tre i lotti.

## Correzioni mie dopo la traduzione

- **Guardia dei dadi** (`creatureTextGuards.ts`): `DICE` era `/\b\d+d\d+\b/` e non vedeva il dado nell'inglese di Hana's Hundreds (l35 #1 Rain of Knives, #2 Run Them Over!: «deals4d6+13», «takes4d8+14»). Nell'italiano corretto («infligge 4d6+13») la guardia segnalava quindi dadi diversi. Ora è `/(?<!\d)\d+d\d+\b/`, con un caso nel test. Non cambia nient'altro: le guardie pertinenti restano verdi.
- **Rango invece di livello per gli incantesimi** (rilievo B3 della revisione #499, applicato qui in anticipo):
  - l35 #84 (slot «del rango più alto», «massimo 6° rango») e #122 («il rango dello slot incantesimo»);
  - l36 #30 («incantesimo da stregone di 5° rango»), #81 («Migrazione di 7° rango») e #106 («di 3° rango o inferiore»).

  I livelli di creatura (l34 #88 «creature di 11° livello») restano «livello».
- **Pre-Remaster con il nome Remaster già nei dati** (come magic missile = Sbarramento di Forza in l25):
  - l34 #71 remove curse = **Purificare Afflizione**;
  - l36 #5 burning hands / ray of frost = **Soffiare Fuoco** / **Morso Gelido**;
  - l36 #40 Tanglefoot Bag (Major) = **Bomba di Colla (Maggiore)**.

  I traduttori li avevano resi alla lettera (Rimuovere Maledizione, Mani Brucianti, Raggio di Gelo, Borsa Impigliante), mentre in l36 #118 e #133 avevano già usato il nome Remaster (Borsa Capiente, Contenimento). Ora il criterio è uno solo.
- **Effetti nuovi in `effectNamesIt.ts`:** Blood Magic = **Magia del Sangue** (l34 #29), Bloodline Magic = **Magia della Stirpe** (l35 #22), Blade Barrage = **Sbarramento di Lame** (l36 #15). Senza queste voci il parser li lasciava in inglese (o, per l34 #29, rendeva solo «Sangue»).

## Falsi positivi di `controlla.mjs` lasciati

- **«Fiala di Gelo»** (l34 #119, l36 #40): nome già approvato; «gelo» non è il tipo di danno.
- **Nome proprio dopo l'esito**: l34 #138 «Successo critico: Brartork»; l35 #40 e #143, l36 #105 «Successo critico: Ran-to». La guardia del repo li accetta.

## Nomi nuovi (proposta consigliata, già nei testi)

### l34

| Inglese | Proposta | Voci |
|---|---|---|
| Shanrigol Behemoth | behemoth shanrigol | #8-11 |
| fleshy slap (Colpo) | schiaffo carnoso | #10, #13 |
| Viscous Black Pudding | budino nero viscoso | #22 |
| Witchfire Warden | fuoco stregato custode | #24 |
| Abomination Vaults (luogo) | Cripte dell'Abominio (già in uso) | #27 |
| Empty Vault (luogo) | Cripta Vuota | #28 |
| Gauntlight (il faro) | Luce del Guanto (come l'oggetto in equipment.it.json; il background dice ancora «Gauntlight») | #31 |
| Gate of Nhimbaloth (luogo) | Cancello di Nhimbaloth | #82 |
| Bright Walker | viandante luminoso | #33-38 |
| Caligni Defender | difensore caligni | #39-42 |
| Deepwater / Dread Dhuthorex | dhuthorex delle acque profonde / del terrore | #43, #47 |
| Dragon's Blood / Reaper Skull Puffball | vescia sangue di drago / teschio mietitore | #46, #95-98 |
| Dread Wisp | fuoco fatuo del terrore | #49-54 |
| Drow Cavern Seer / Hunter / Shootist / Warden | veggente delle caverne / cacciatore / pistolero / guardiano drow | #55-65 |
| Urdefhan Death Scout / Lasher | esploratore della morte / flagellatore urdefhan | #103, #106 |
| Voidbracken Chuul | chuul di Voidbracken (in originale; alternativa «Felce del Vuoto») | #110-111 |
| Agile Warrior | guerriero agile | #112-113 |
| Archery Specialist | specialista del tiro con l'arco | #116-118 |
| Malyass Root Paste | Pasta di Radice di Malyass | #119 |
| Caustic Monitor | varano caustico | #126-129 |
| Dread Roc | roc del terrore | #130 |
| ki adept | adepto del ki | #139 |
| Grave Spinosaurus | spinosauro sepolcrale | #181-185 |
| Lady's Whisper | in originale (creatura unica; alternativa «Sussurro della Signora») | #79-83 |

### l35

| Inglese | Proposta | Voci |
|---|---|---|
| team (Hana's Hundreds) | squadra | #0-3 |
| ki adept / monk weapon | adepto del ki / arma da monaco | #16-19 |
| mage of many styles | mago dei molti stili | #24 |
| mammoth turtle | tartaruga mammut | #25-28 |
| Debilitation (etichetta) | Debilitazione | #30, #125 |
| planar terra-cotta soldier / squadron | soldato / squadrone di terracotta planare | #34-35 |
| garrison | guarnigione | #36-37 |
| watchtower poltergeist / shadow / wraith | poltergeist / ombra / wraith della torre di guardia | #59-71 |
| elephant hawk moth | sfinge della vite | #47 |
| hex (incantesimo di focalizzazione) | maleficio | #48 |
| weapon master / dervish | maestro d'armi / derviscio | #72-74 |
| battle dancer | danzatore di battaglia | #81-83 |
| soul arrow | freccia dell'anima | #88-90 |
| drake courser | drake corridore | #93-98 |
| transmuter / air elemental | trasmutatrice / elementale dell'aria | #105-106 |
| gust / lashing branch (Colpi) | raffica / ramo sferzante | #105, #115-116 |
| wildcat | gatto selvatico | #110 |
| patrono Winter | Inverno | #111 |
| druid order spell | incantesimo d'ordine druidico | #123 |
| master xun | maestro xun | #126-127 |
| melodic squall | burrasca melodica | #128-132 |
| portal eater | divoratore di portali | #136-140 |
| erhu bow | archetto dell'erhu | #144 |

In originale, minuscoli e con l'articolo: hantu belian, hantu denai, sigbin, kongamato, kun, peng, rivka, kaiju. Nomi propri: Hana's Hundreds, Blue Viper, Grandfather Mantis.

### l36

| Inglese | Proposta | Voci |
|---|---|---|
| Glass Lighthouse (luogo) | Faro di Vetro | #118, #132-136 |
| Rai Sho Monastery (luogo) | Monastero di Rai Sho | #34, #93 |
| Certain-Kill (tratto) | Uccisione Certa | #42, #104, #114 |
| Shadow Yai | yai d'ombra | #0-2 |
| Canopy Elder | anziano delle fronde | #48-51 |
| Desecrated Guardian | guardiano profanato | #57-60 |
| Spirit Turtle | tartaruga spirituale | #124-126 |
| (Dancing) Night Parade | parata notturna (danzante) | #56, #82, #84 |
| Rai Sho Disciple / Postulant | discepolo / postulante di Rai Sho | #93-101 |
| Sixth Pillar Student | studenti (del Sesto Pilastro) | #5 |
| Syndara's Reflection | il Riflesso di Syndara | #133 |
| icicle gouge / temple bell / crying temple bell / sal blossom (Colpi) | punta di ghiacciolo / campana del tempio / campana del tempio piangente / fiore di sal | #19-39, #93-96 |
| mantis strike / elemental gateway / lure / phantom hoof (Colpi) | Colpo della mantide / varco elementale / esca / zoccolo spettrale | #31, #132, #85-87, #55 |
| Spatial Pincers Rend | Squarciare con le Chele Spaziali | #123 |
| worldsphere | sfera-mondo | #116, #122 |
| fox marble / battle echoes / nine seals components | perla di volpe / echi di battaglia / componenti dei nove sigilli | #68, #78, #95-98 |
| Accelerate/Decelerate, Deny, Rewind, Rise, Sequester | Accelerare/Decelerare, Negare, Riavvolgere, Ascendere, Isolare | #133 |

In originale: kaminari, gumiho, inmyeonjo, lophiithu, orochi, sanzuwu, sthira, bul-gae, yeti, yokai; il piano Maelstrom; i PNG (Hakusa, Syndara, Cloudsplitter, Jin-Hae, Abbot Tsujon…).

## Pre-Remaster (oltre alle correzioni sopra)

- **l34 #104, #107:** «(Necromanzia)».
- **l35:**
  - ki blasts = Esplosioni di Qi;
  - #29 «allineamento neutrale»;
  - gnoll form = forma di kholo.
- **l36:**
  - #57 «non malvagie»;
  - bag of holding = Borsa Capiente;
  - resilient sphere = Contenimento;
  - wholeness of body = Integrità del Corpo.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **l35 #66:** in coda alla voce c'è «Senso Vitale» (resa di `names`), mentre il nameIt della capacità è «Percezione della Vita (18 m)».
2. **l35 #103:** nel testo c'è «Blocco con lo Scudo», ma il nameIt della voce è ancora «Parata con lo Scudo». È in `it.ts`, che cambia la #495.
3. **l35 #110:** Damage Avoidance = «Evitamento Danni» (da `familiarAbilitiesIt.ts`); `nomi.mjs` dà «Evitare i Danni».
4. **CD pari ai piedi percorsi:** «5 per ogni 1,5 m» o «5 per ogni 3 m» (l35 #39, #142; l36 #103).
5. **l34 Gauntlight:** il faro è «Luce del Guanto», come l'oggetto, ma il background di Otari lo lascia «Gauntlight».

## Comandi

- **`controlla.mjs` l34 / l35 / l36:** 186/186, 151/151, 137/137; restano solo i falsi positivi elencati sopra.
- **`verif-l.cjs`** (scratchpad, regole recenti): pulito, salvo gli stessi falsi positivi e la «runa di Colpo Potente» di l35 #33, che è il nome della runa.
- **Guardie pertinenti** (17 file, `maxForks=2`, compresi creatureTextGuards, luoghiGolarion, glossarioVietati, creatureTextEffettiIt ed effectNamesIt): 17/17 verdi, 161 test.
- **Orfani** (`vitest.isolated.config.ts`, bestiaryTexts.orphans e summonTexts.orphans): 2/2 verdi.
- **eslint** sui tre file di codice toccati: pulito.
- **`npm run test:guardie`:** tutto verde in 380 s (main 71 file, audit 12, isolati 1).

PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/502

## Non verificato

- Suite completa, `tsc -b`, build e audit: girano in CI sulla PR, come da regole.
- Nessuna prova nel browser: le frasi sotto sono verificate solo con `includes()` sul file.

## Da ricontrollare nel browser

Le frasi sono verificate con `includes()` sul campo `it`. Per ognuna: creatura in italiano nel bestiario del GM, voce indicata, frase attesa.

1. **Urevian, Infernal Wound** (l34 #17): «deve riuscire in una prova di controbilanciamento CD 28».
2. **Dread Wisp, Dread Flickering** (l34 #49): «Un fuoco fatuo del terrore, pur essendo naturalmente invisibile».
3. **Belcorra Haruvex, Blood Magic** (l34 #29): «Effetto: Magia del Sangue».
4. **Hana's Hundreds, Rain of Knives** (l35 #1): «infligge 4d6+13 danni perforanti».
5. **Portal Eater, Eat Portal** (l35 #136): «modificatore di controbilanciamento +33, rango di controbilanciamento 9°».
6. **Koto Zekora, Bloodline Magic** (l35 #22): «Effetto: Magia della Stirpe».
7. **Takatorra (Level 13), Blade Barrage** (l36 #15): «Effetto: Sbarramento di Lame».
8. **Sixth Pillar Student, Bludgeoning Energy** (l36 #5): «Soffiare Fuoco, Morso Gelido».
9. **Spinel Leviathan Syndara, Mover of Worlds** (l36 #122): «Scaglia quattro sfere-mondo verso quattro punti qualsiasi entro 150 m».
10. **Larghezza 375:** le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

- Approvare i nomi delle tre tabelle: 83 proposte dei traduttori (l34 29, l35 28, l36 26), raggruppate in righe dove la creatura è la stessa. Ognuna ha già la proposta consigliata nei testi.
- Facoltativo: i dubbi 1-5.
