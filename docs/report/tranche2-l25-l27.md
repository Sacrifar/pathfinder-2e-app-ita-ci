# Tranche 2, lotti l25-l27 (avventure): testi delle creature

- **Branch:** `claude/tranche2-l25-l27`, da `origin/lavoro/migliorie-6` (`a1c347eac`; piano: `docs/report/piano-tranche-2.md`).
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/499
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l25.it.json`, `l26.it.json` e `l27.it.json`.
- **Altro file:** `src/data/effectNamesIt.ts`, con il blocco commentato «Tranche 2, lotti l25-l27» (6 voci). Il blocco è vicino a «Energizing Rune», lontano da quello di l10-l12, per evitare conflitti.
- **Come è stato fatto:**
  - Gli scheletri sono generati con `node script/scheletro.mjs l25 l26 l27` nelle note `tranche-2`.
  - Tre subagenti (sonnet) hanno tradotto in parallelo, uno per lotto, con il brief comune e le regole delle avventure: i nomi propri di Golarion (PNG, luoghi, organizzazioni come la Scarlet Triad) restano in originale.
  - Io ho ricontrollato i file, applicato le rese della revisione #496 e lanciato i controlli.
  - I report dei traduttori sono nelle note: `report-l25.md`, `report-l26.md`, `report-l27.md`.

## Esito

| Lotto | Fonte | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Righe di nomi | Orario (2026-12-05) |
|---|---|---|---|---|---|---|---|
| l25 | Kingmaker, Hellknight Hill, Cult of Cinders | Vilderavn Herald → Ekujae Guardian | 144/144 | 44.944 → 51.705 | OK | 22 | 07:11-07:26 |
| l26 | Cult of Cinders, Tomorrow Must Burn, Fires of the Haunted City | Gerhard Pendergrast → Zuferian | 170/170 | 44.558 → 50.774 | 1 falso positivo | 23 | 07:11-07:23 |
| l27 | Against the Scarlet Triad, Broken Promises, The Show Must Go On | Aluum Enforcer → Viktor Volkano | 172/172 | 44.873 → 51.783 | 1 falso positivo | 30 | 07:11-07:26 |

In tutto ci sono 486 voci e 75 righe di nomi.

### Correzioni mie dopo i traduttori

- **Rese della revisione #496:**
  - Performance = **Intrattenere** in l25 #27 (3 volte) e #130 (2);
  - Intimidation = **Intimidire** in l27 #20 e #125.
  - «Blocco con lo Scudo» c'era già (l25 #101).
- **l25 #3:** «prova di controbilanciare» corretto in **«prova di controbilanciamento»**, perché la guardia `glossarioControbilanciare` era rossa.
- **Effetti:** ho messo in `effectNamesIt.ts` le righe «Effetti da aggiungere» dei traduttori, tutte col nome della capacità già in uso:
  - Aura of Disquietude = «Aura di Inquietudine»;
  - Consume Memories = «Consumare i Ricordi»;
  - Twin Parry (Parry Trait) = «Parata Gemella (tratto Parata)», perché il parser dava «(Parry Trait)» in inglese;
  - Xulgath Stench e Ghast Stench = «Fetore», come la capacità Stench;
  - Sting of the Lash = «Morso della Frusta».

### Falsi positivi di `controlla.mjs`

- **l26 #164 e l27 #70:** «Fiala di Gelo (Superiore / Maggiore)» è il nome approvato dell'oggetto.

## Nomi nuovi (proposta consigliata, già nei testi)

Gli indici partono da 0 e sono le righe di `entries`. Restano in originale e non sono in tabella i nomi propri di Golarion, cioè:
- PNG, città e organizzazioni: Scarlet Triad, Promise, Dahak, Ekujae, Saggorak, Jewelgate, Ravounel, Kovlar, Xotani, Candlaron, Ingnovim;
- creature senza traduzione: hellcrown, whimwyrm, grauladon, tixitog, bida, dalos, deculi, ghast, aluum, aiudara, wraith.

### l25 (22 righe)

| Inglese | Proposta | Voci |
|---|---|---|
| Wild Hunt Archer / Horse / Hound / Monarch / Scout | arciere / cavallo / segugio / monarca / esploratore della Caccia Selvaggia | #31-75 |
| wild hunt rider | cavaliere della Caccia Selvaggia | #44 |
| Winged Owlbear | orsogufo alato | #77-78 |
| Emperor Bird | uccello imperatore | #104-105 |
| Doorwarden | guardaporta | #100-103 |
| Graveshell | guscio tombale | #110-113 |
| Bloody Blade Mercenary | mercenario Bloody Blade (compagnia in originale) | #85-87 |
| Skeletal Hellknight | Cavaliere Infernale scheletrico | #121-122 |
| Charau-ka Dragon Priest | sacerdote draconico charau-ka | #137-141 |
| Ekujae Guardian | guardiano Ekujae | #142-143 |
| whiplashing tail (Colpo) | coda sferzante | #29 |
| emerald beam (Colpo) | raggio di smeraldo | #71 |
| shell spikes (Colpo) | aculei del guscio | #111, #113 |
| door (Colpo) | Colpo di porta | #103 |
| ghostly hand (Colpo) | mano spettrale (glossario: Ghostly Hand = Mano Spettrale) | #80 |
| living bow | arco vivente | #37-38 |
| monarch's glaive / horn | glaive del monarca / corno del monarca | #62, #63 |
| raven knight / wolf-raven hybrid | cavaliere corvo / ibrido di lupo e corvo | #2 |
| flytrap pods | baccelli di dionea | #11 |
| dragon pillars | pilastri del drago | #131 |
| spell component pouch | borsa dei componenti per incantesimi | #126 |
| Order of the Nail | Ordine del Chiodo (precedente nei testi) | #122 |

### l26 (23 righe)

| Inglese | Proposta | Voci |
|---|---|---|
| Grippli Archer | arciere grippli | #4 |
| Grippli Greenspeaker | parlaverde grippli | #6 |
| Living Sap | linfa vivente | #13-16 |
| Ghastly Bear | orso orrendo | #33-34 |
| Spawn of Dahak | progenie di Dahak | #25-28 |
| Mercenary Sailor | marinaio mercenario | #48-50 |
| Precentor | precentore | #61-65 |
| Remnant of Barzillai | residuo di Barzillai | #66-67 |
| Scarlet Triad Bruiser / Sneak / Poisoner / Sniper / Thug / Agent | picchiatore / furtivo / avvelenatore / cecchino / scagnozzo / agente della Scarlet Triad | #72-88, #148-150 |
| (Accursed) Forge-Spurned | reietto della forgia (maledetto) | #92-97, #127-131 |
| Carnivorous Crystal | cristallo carnivoro | #98-104 |
| Corrupt Guard | guardia corrotta | #105 |
| Dragonscarred Dead | morto segnato dal drago | #115-117 |
| Duergar Slave Lord | signore degli schiavi duergar | #118-120 |
| Lazurite-Infused Stone Golem | golem di pietra intriso di lapislazzuli | #140-144 |
| Saggorak Poltergeist | poltergeist di Saggorak | #145-147 |
| Brow Gash | Squarcio sulla Fronte | #149 |
| wailing crystals | cristalli lamentosi | #152-153 |
| choir of screams | coro di urla | #63 |
| shadow sanctuary | santuario d'ombra | #112-113 |
| soul chain | catena dell'anima | #92-97 |
| Bellflower crop | raccolto di Campanule | #58 |
| King Harral | Re Harral | #135-137 |

### l27 (30 righe)

| Inglese | Proposta | Voci |
|---|---|---|
| Aluum Enforcer | aluum esecutore | #0-2 |
| Spiritbound Aluum | aluum vincolato alle anime | #23-27 |
| Immortal Ichor | icore immortale | #9-13 |
| Scarlet Triad Boss | capo della Scarlet Triad | #18-19 |
| Scarlet Triad Enforcer | esecutore della Scarlet Triad | #20-22 |
| Xotanispawn | progenie di Xotani | #42-45 |
| Zephyr Guard | guardia Zephyr (corpo di Katapesh, nome proprio) | #46-48 |
| Aiudara Wraith | wraith aiudara | #49-52 |
| Animated Dragonstorm | tempesta del drago animata | #53-56 |
| dragonstorm energy | energia della tempesta del drago | #54, #56, #63, #83, #88 |
| Candlaron's Echo | eco di Candlaron | #57-60 |
| Dragonshard Guardian | guardiano scheggia di drago | #61-62 |
| Dragonstorm Fire Giant | gigante del fuoco della tempesta del drago | #63 |
| Hermean Mutant | mutante hermeano | #67 |
| Ingnovim's Assistant | assistente di Ingnovim | #74 |
| (Lesser) Manifestation of Dahak | manifestazione (minore) di Dahak | #80-89 |
| Promise Guard | guardia di Promise | #98-102 |
| Blood Wolf | lupo sanguinario | #125-126 |
| Corrosive Lizard | lucertola corrosiva | #130-132 |
| Corrupted Priest | sacerdote corrotto | #133-135 |
| Corrupted Retainer | servitore corrotto | #136-138 |
| Drunken Brawler | attaccabrighe ubriaco | #141-142 |
| Luminous Ooze | melma luminosa | #154-157 |
| Smoldering Leopard | leopardo fumante | #166-168 |
| Thundering Kukri Rend | Squarciare con il Kukri Tonante | #6 |
| syringe (Colpo) | siringa | #71 |
| lava bomb (Colpo) | bomba di lava | #121 |
| bowling pin (Colpo) | birillo | #149 |
| baton | bastone | #169-170 |
| Portal Lore | Conoscenza (Portali) | #117 |

## Pre-Remaster (resi alla lettera, oppure col nome Remaster già nei dati)

- **l25:**
  - #74 magic missile = **Sbarramento di Forza**;
  - #18 e #65 livelli degli incantesimi; #65 «effetto di ammaliamento»;
  - #126 componenti materiali e somatici.
- **l26:**
  - #91 «creatura non malvagia», «creature malvagie»;
  - #153 crushing despair = **Ondata di Disperazione**.
- **l27:**
  - #10 «punteggio di Saggezza»;
  - #26 e #32 componenti;
  - #28 «di 5° livello»;
  - #34 bind soul = Afferrare l'Anima;
  - #41 wind walk = **Migrazione** (da confermare: `nomi.mjs` non conosce Wind Walk);
  - #61 e #93 scuole nei tratti del soffio.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **l26 #31:** Summon Fiend = «Evoca Demone», com'è in `spells.it.json`. Fiend però non è demone: sarebbe un seguito sui dati degli incantesimi.
2. **l27 #140:** minion = «creatura tirapiedi» (tratto). Il nameIt della capacità Minion (#152) è invece «Servitore», e «servitore» è anche la resa di retainer.
3. **l27 Zephyr Guard:** in alternativa si può tradurre, «guardia dello Zefiro».
4. **l25 Graveshell:** «guscio tombale». In alternativa resta in originale, per evitare «il guscio del guscio tombale».
5. **l25 #62:** «la glaive» al femminile, come il nome «Richiamare la Glaive». I testi degli oggetti dicono invece «questo glaive».
6. **Errori dell'inglese resi col senso:**
   - l25: i Focus Gaze dicono sempre «del segugio»; #125-127 sono in seconda persona;
   - l26: #90 «Valish» è un refuso di «Vaklish»;
   - l27: #27 dice «aluum enforcer»; #134 «hermit» per il sacerdote; #86 manca una virgola.

## Comandi

- **`node scheletro.mjs l25 l26 l27`:** 144, 170 e 172 voci.
- **`npx vite-node <note>/script/controlla.mjs lNN`:** l25 OK; l26 e l27 «tradotte», ciascuno con 1 falso positivo (Fiala di Gelo).
- **`node verif-l.cjs lNN`** (mio, scratchpad, sola lettura): nessuna segnalazione dopo le correzioni, salvo la Fiala di Gelo.
- **Guardie mirate**, `npx vitest --run --poolOptions.forks.maxForks=2`, 17 file: dopo la correzione di l25 #3 sono tutte verdi. Il primo giro aveva 1 test rosso, `glossarioControbilanciare`. I file sono creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey, nomiDuplicati, i test «glossario*», summonTexts, luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt, summonLocalization ed effectNamesIt.
- **Test isolati** `bestiaryTexts.orphans summonTexts.orphans`: 2 file, 3 test verdi.
- **`npm run test:guardie`** (0 processi vitest prima del via): tutto verde in 565 s. Corsa principale 68 file (4.309 test passati, 30 saltati), audit 12 file (160 test), isolati 1 file (2 test).

## Non verificato

- Nessun controllo nel browser: le ricette sono sotto.
- Non lanciati in locale, per regola: suite completa, lint, build, audit, `tsc -b`.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano e il dev server riavviato dopo il pull. Si cerca il nome inglese della creatura e si apre la scheda.

### l25

1. **Wild Hunt Archer, Focus Gaze** (#36). Atteso: «contro lo Sguardo Selvaggio del segugio della Caccia Selvaggia».
2. **Wild Hunt Monarch, Call Glaive** (#62). Atteso: «una glaive +3 colpo potente maggiore tonante superiore ferente».
3. **Hellcrown, Bleeding Nail** (#114). Atteso: «1d4 danni persistenti da sanguinamento con un fallimento critico».
4. **Whimwyrm, Insult Challenges** (#27). Atteso: «il whimwyrm tira Intrattenere per l'iniziativa».
5. **Dmiri Yoltosha, Twin Parry** (#98). Atteso: il testo finisce con «Effetto: Parata Gemella (tratto Parata)», e il rimando apre l'effetto.

### l26

1. **Gerhard Pendergrast, Whiplash** (#0). Atteso: «se stava volando, cade di 9 m».
2. **Deculi, Create Shadow Sanctuary** (#112). Atteso: «subisce 1d6 danni contundenti ogni 1,5 m di spostamento».
3. **Scarlet Triad Agent, Precise Debilitations** (#149). Atteso: «Squarcio sulla Fronte Il bersaglio diventa Impreparato».
4. **Talamira, Resonant Wail** (#153). Atteso: «per la tristezza schiacciante».

### l27

1. **Spiritbound Aluum, Obliteration Beam** (#24). Atteso: «liberati verso il Grande Aldilà».
2. **Vazgorlu, Demiplane Lair** (#115). Atteso: «In questo semipiano la gravità spinge verso l'esterno».
3. **Luminous Ooze, Bedazzling** (#155). Atteso: «Una melma luminosa emana costantemente una luce multicolore che distrae».
4. **Scarlet Triad Enforcer, Stunning Retort** (#20). Atteso: «tenta una prova di Intimidire per Demoralizzare».
5. **Daring Danika, Sting of the Lash** (#140). Atteso: «Effetto: Morso della Frusta».
6. **Larghezza 375:** le stesse schede senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione delle 75 righe di nomi** (22 + 23 + 30), ciascuna con la proposta consigliata già nei testi.
- **Facoltativo:** i dubbi 1-5.

## Revisione #499 (0 alte, 0 medie, 3 basse, corrette)

- **B1, luoghi:** l27 #85 «Adamantine Fen» (2 volte) → «Palude Adamantina»; l26 #121 «Sanctum of the Starved» → «Santuario degli Affamati». Tutti e due aggiunti a `LUOGHI_INGLESI` in `luoghiGolarion.test.ts`. Promise, Jewelgate, Kovlar, Saggorak, Ravounel ed Earthfall restano come sono.
- **B2:** l27 #125, seconda frase: «prova di Intimidazione» → «prova di Intimidire».
- **B3, rango invece di livello per gli incantesimi:** l25 #18 «fino al 6° rango»; l25 #65 «intensificato al 10° rango»; l27 #28 «di 5° rango o inferiore». I livelli di creature, personaggi, infestazioni e portali restano «livello».
- **Glossario:** nuova riga «Tranche 2 l25-l27» con i nomi approvati in blocco e le rese confermate dal coordinatore (Evoca Demone, tirapiedi, Migrazione, guardia Zephyr, guscio tombale, la glaive).
- **Guardie pertinenti** (17 file, maxForks=2): 17/17 verdi, 161 test.
