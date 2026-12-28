# Evocazioni E1-E3: testi delle capacità delle altre evocazioni, lotti 1-3 di 10

Branch `claude/evocazioni-e01-e03`, nato da `origin/claude/evocazioni-n5` (`853b26eea`, nomi approvati delle 701 evocazioni). Dopo l'unione della PR #478 ho unito `origin/lavoro/migliorie-6` (`53a21c774`: cambiano solo una riga del glossario e un commento dello script). Perimetro e lotti: [evocazioni-n5.md](evocazioni-n5.md) §2.

## Esito

- **E1** `creatures-evoc-texts/e01.it.json`: 172 voci tradotte su 172. Commit `7f479e7ee`.
- **E2** `creatures-evoc-texts/e02.it.json`: 144 voci su 144. Commit `7423594ec`.
- **E3** `creatures-evoc-texts/e03.it.json`: 148 voci su 148, più 2 rese nel parser degli effetti. Commit `f9abb94b8`.
- **Totale:** 464 testi, 137.316 caratteri inglesi → 156.889 italiani.
- **Termini nuovi:** E1 9, E2 14, E3 18. Per ognuno c'è già nel file la proposta consigliata.
- **Nessuna riga nel glossario**, come chiede il brief.
- **Fuori dai file dei lotti** cambia solo `src/data/effectNamesIt.ts`, con 2 voci (vedi E3). Non sono stati toccati nomi approvati né tabelle.

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/data/i18n/creatures-evoc-texts/e01.it.json`, `e02.it.json`, `e03.it.json` | File nuovi, scritti da `scripts/extract-mc-texts.mjs --set evocazioni` e poi compilati con Edit. In italiano, il selettore delle evocazioni, l'archivio dei mostri del GM e le schede delle creature mostrano questi testi al posto dell'inglese. Arrivano nel chunk `creature-evoc-0.it`, caricato a richiesta, come gli altri `creatures-*-texts` |
| `src/data/effectNamesIt.ts` | `EFFECT_NAME_IT_OVERRIDES` + «Blood Siphon (Critical Failure)» = «Sifone di Sangue (Fallimento critico)» e «Feed» = «Nutrirsi». Prima il parser mostrava «Effetto: Sangue» ed «Effetto: Razione» nei rimandi di Sifone di Sangue e di Nutrirsi; ora i rimandi hanno il nome della capacità |
| `docs/report/evocazioni-e01-e03.md` | questo report |

### Come è stata fatta

Per ogni lotto ci sono quattro subagenti (sonnet) in parallelo, ognuno su un quarto delle voci e sempre con Edit, una voce alla volta. Il materiale di ogni voce viene da uno script di appoggio nello scratchpad:
- nome italiano della capacità (`abilityNameIt`) e delle creature (`creatureNameIt`);
- nomi citati nelle annotazioni;
- fino a 2 testi gemelli già tradotti, cercati per testo; dal lotto E2 vale anche il lotto precedente.

Ci sono anche regole scritte comuni (rese fisse del brief, «tiro salvezza su», condizioni, unità) e una lista delle decisioni prese nei lotti precedenti.

Dopo ogni lotto ho fatto:
1. un controllo di script, che verifica chiavi `en`/`name`/`creatures` invariate rispetto all'estrazione, dadi e CD uguali, niente unità imperiali, niente «tiro salvezza di», niente maiuscola o articolo attaccato dopo gli esiti, niente virgolette dritte;
2. un controllo di coerenza tra i quattro subagenti;
3. le guardie mirate;
4. commit e push.

**Difetto trovato nello script di appoggio, e corretto:** in vite-node, lanciato dallo scratchpad, i file JSON delle traduzioni finivano in un'altra istanza del modulo. Per questo `abilityNameIt` restituiva l'inglese per i nomi che vengono da `actions.it.json` (Hilarious Insult, Consume Flesh, Pack Attack, Nature's Bounty, Speedy Sabotage). L'app non ne è toccata. Lo script ora ripiega sui JSON letti direttamente. In E1 i subagenti hanno ricevuto le rese giuste prima di arrivare a quelle voci: nessuno di quei testi cita il nome della capacità.

## Lotto E1 (`e01.it.json`)

- **Creature:** da **Arghun the Annihilator** (livello -1, `arghun-the-annihilator`, «Arghun l'Annientatore») a **Blarghest** (livello 2, `blarghest`). 112 creature.
- **Testi:** 172 voci.
- **Caratteri:** 46.196 inglesi → 52.774 italiani.
- **Ore:** 20:09 (estrazione) – 20:21 (commit e push).
- **`names`:** Gestalt = «Gestalt», come in `creatures-summon-abilities.json` e nel bestiario.

### Scelte di resa (E1)

- **Construct Armor** nel testo = «armatura del costrutto», come l'intestazione approvata «Armatura del Costrutto». I testi già tradotti sono divisi: 9 «armatura costrutta», 8 «armatura del costrutto». Ho allineato le voci #16 e #37, che un subagente aveva scritto con «costrutta».
- **Attack of Opportunity** (Set Defense del soldato scheletrico) = «Colpo Reattivo», nome Remaster e del glossario. Nei testi già tradotti 48 dicono «Colpo Reattivo» e 18 «Attacco di Opportunità».
- **Cambiare Forma** in forma di blocco statistiche (quasit #123, ygracix #158): una frase per forma («Cinghiale: taglia Media, fiuto (impreciso) 9 m, Velocità 12 m; in mischia zanna +9/+4/-1 (accurata), danni 1d10-1 perforanti.»). Ho tolto il nome della capacità appiccicato in coda all'inglese, come la revisione di T5.
- **Danni persistenti:** «1d4 danni persistenti da veleno» (#155, #161). Lo chiede la guardia `creatureTextEffettiIt`, che vieta «danni da veleno persistenti».
- **Tratti legacy:** «(…, Malvagio, …)» da `TRAIT_IT` (evil = Malvagio).
- **Rimandi «Effetto: …»:** la guardia li confronta con il parser. Tanglefoot Bag (Lesser) = «Effetto: Bomba di Colla (Inferiore)», nome Remaster di `equipment.it.json`.

### Termini nuovi (E1): 9 voci

| inglese | proposta consigliata (già nel file) | alternativa | dove compare |
|---|---|---|---|
| verbal trait (tratto legacy) | tratto verbale | tratto vocale | #1 Stringere la Gola (Arghun l'Annientatore) |
| trailing dorsal fins | pinne dorsali che si trascina dietro | pinne dorsali pendenti | #4 Frustata Dorsale (Elegecide) |
| polluted leshy | leshy inquinato | leshy contaminato | #9, #98 |
| pinned (non è una condizione) | bloccata, minuscolo | immobilizzata, minuscolo | #13 Macchiare (Goccia d'Inchiostro) |
| a square foot of surface | un tratto di superficie di 30 cm di lato | circa 0,1 m² di superficie | #15 Macchia d'Inchiostro |
| healing, vitality Hit Points | «Punti Ferita», senza qualificatori, come i testi già tradotti | «Punti Ferita di guarigione da vitalità» | #24 Esplosione Verdeggiante |
| Fiddle (la melodia) | melodia di violino orecchiabile | — | #95 Violino (Grig) |
| Damage Reduction 3 | Riduzione dei danni 3 | Riduzione del danno 3 | #101 (Arconte Lanterna) |
| broken (oggetti rovinati dalla malattia) | Rotto, maiuscolo come condizione | rotto, minuscolo | #129 |

Non contano come nuovi, perché esistono già:
- lesser tanglefoot bag = bomba di colla inferiore (`equipment.it.json`, Glue Bomb);
- evil = Malvagio (`TRAIT_IT`);
- mindless = senza mente;
- hostile action = azione ostile.

### Errori dei dati inglesi (E1)

| voce | dati | libro / verifica | italiano scritto |
|---|---|---|---|
| #1, #2 Arghun l'Annientatore | Il testo parla di «crawling hand»: è copiato dalla mano strisciante | Creatura di avventura, non nei manuali txt | «mano strisciante», come l'inglese |
| #2 Marchiare la Preda | «when it Seek its quarry» | refuso | «quando Cerca la sua preda» |
| #16 | «objects,a» | refuso | normale |
| #27 | «slashing damage basic reflex save», senza «with» né parentesi | refuso | «(tiro salvezza base su Riflessi CD 10)» |
| #40 Esplosione Verdeggiante | Senza i tratti (Guarigione, Primordiale, Vitalità) che hanno le altre versioni | — | Nessun tratto aggiunto |
| #40-#42 (Clearwater Cleaner) | «vine leshy» | testo copiato | «leshy liana» |
| #49 Essenza dell'Accordo (Wisp del Metallo) | Tratto «(Plant)», copiato dal Wisp del Legno | Rage of Elements, riga 10621: nessun tratto | Senza tratto iniziale |
| #59 | «Enfeebled 1(1 round)» e «,» tra gli stadi | refuso | Forma normale |
| #71 Stick a Fork in It (Sciame di Pentole Animate) | «animated silverware swarm», copiato dallo sciame di posate | Non nei manuali txt | «Lo sciame di pentole animate…», «gli utensili». Alternativa: «posate», come l'inglese |
| #101 Colpo Punitivo (Arconte Lanterna) | Testo Foundry abbreviato («Damage Reduction 3» + rimando al glossario) | Bestiary 1 non nei txt | Alla lettera |
| #103 | «Good allies», allineamento pre-Remaster | — | «alleati buoni», alla lettera |
| #109 | «a grabbed creatures» | refuso | Al singolare |
| #128 | «reeflclaw» | refuso | «reefclaw» |
| #144 Attacco di Branco (Cane Imbalsamato) | Manca «at least» prima di «two allies» | Non nei txt; i gemelli Pack Attack lo hanno | «di almeno due alleati» |
| #148, #149, #165 | «deals ignores», «time-if», «bamboo figuring» | refusi | A senso («ignora…», due punti, «statuetta») |
| #158 Cambiare Forma (Ygracix) | Forme Ratto e Corvo: «Scent» senza distanza | — | «fiuto», senza distanza |
| #159-#160 (Ygracix) | Il testo dice «the imp» (copiato dall'imp) e manda l'anima «to Hell» | Il gemello Remaster (t01) è diverso | Tradotto com'è: «l'imp», «all'Inferno» |

### Incoerenze con nomi o testi già approvati (E1), segnalate e non toccate

- **#101 Retributive Strike:** l'intestazione approvata (`abilityNameIt`) è «Colpo Punitivo», mentre `actions.it.json` e le descrizioni del Campione dicono «Colpo Retributivo». Nel testo ho usato l'intestazione.
- **#2 Mark Quarry:** il gemello del bestiario (`lotto-1`) rende «If the hand ever has no quarry» con «Se la mano non ha mai una preda», che vuol dire il contrario. Qui ho scritto «se in qualsiasi momento la mano resta senza preda». Il gemello va corretto in un lotto di fix.
- **#62 Slink in Shadows:** il gemello del bestiario (`lotto-2`) rende Sneak con «Movimento Furtivo»; qui c'è «Muoversi Furtivamente», resa fissa.
- **Construct Armor:** i gemelli `t01` e bestiario dicono «armatura costrutta» (vedi sopra).
- **#137-#138:** l'inglese dice «headless spore sheep», la creatura è Sporeborn Sheep. Ho scritto «pecora nata dalle spore senza testa», col nome approvato.
- **#154-#156, #161-#162:** l'inglese usa il singolare «abyssal fungus», mentre la creatura è «Funghi Abissali». Ho scritto «un fungo abissale».

## Lotto E2 (`e02.it.json`)

- **Creature:** da **Bloodlash Bush** (livello 2, `bloodlash-bush`, «Cespuglio Frusta di Sangue») a **Dryad (1-16)** (livello 3, `dryad-1-16`). 85 creature.
- **Testi:** 144 voci.
- **Caratteri:** 45.535 inglesi → 52.044 italiani.
- **Ore:** 20:22 (materiale) – 20:32 (commit e push).

### Scelte di resa (E2)

- **Drain Life:** nel testo «Prosciugare la Vita», come l'intestazione approvata. Il rimando in coda resta invece «Effetto: Risucchio Vitale», che è il nome dato dal parser (`effectNamesIt.ts`) e richiesto dalla guardia `creatureTextEffettiIt`. Un subagente aveva scritto «Effetto: Prosciugare la Vita» e la guardia era rossa: corretto (#123).
- **Bleed:**
  - «1d6 bleed» = «1d6 danni da sanguinamento», come le 23 voci già tradotte (#3, #54);
  - «persistent bleed damage» = «danni persistenti da sanguinamento» (#1, #119);
  - #24 (Dretch) dice «danni persistenti da sanguinamento» anche se l'inglese dice solo «bleed»: la stessa capacità del pusk nel Monster Core (righe 6106-6109) dice «persistent bleed damage».
- **Manipulate** (tratto) = «Manipolare», come i 38 testi già tradotti.
- **Freddo:** mild / severe / extreme cold = «freddo lieve / intenso / estremo», come `t01`.
- **Rango Remaster:** «light spell of 3rd level» = «incantesimo di luce di 3° rango o superiore» (#90).
- **Demom** al femminile («la demom», è una madre). Battute: «Non rispondermi!», «Sei in punizione!».

### Termini nuovi (E2): 14 voci

| inglese | proposta consigliata (già nel file) | alternativa | dove compare |
|---|---|---|---|
| dehydration | disidratazione | disidratarsi | #4 |
| energy fist (Colpo del gennayn) | pugno di energia | pugno energetico | #31 |
| planar element / attunes / attunement | elemento planare, si sintonizza, sintonia | elemento dei piani, accordarsi, accordo | #31 |
| slurry | poltiglia | fanghiglia | #39 (Kanker) |
| ice shell (Colpo del ledalusca) | guscio di ghiaccio | corazza di ghiaccio | #45 |
| Haywire come stato | «fuori controllo», minuscolo | — | #47 |
| dehydrated (non è una condizione) | disidratato, minuscolo | essiccato | #53, #54 |
| animated rocking horse | cavallo a dondolo animato | cavallo a dondolo vivente | #60 |
| «(fortitude save DC 18 negates)» | «(un tiro salvezza su Tempra CD 18 riuscito annulla l'effetto)» | «(tiro salvezza su Tempra CD 18 nega)» | #72 |
| frigid vapor | vapore gelido (il danno resta «da freddo») | vapore glaciale | #78 |
| sealed chamber | camera sigillata | stanza sigillata | #92, #94 |
| manifestation (del walcofinde) | manifestazione («è manifestato») | proiezione | #92-#94 |
| red godsrain | Pioggia degli Dei rossa | pioggia divina rossa | #119 |
| crysmal (creatura citata, senza resa) | crysmal, in originale e minuscolo | cristallide | #132 |

### Errori dei dati inglesi (E2)

| voce | dati | libro / verifica | italiano scritto |
|---|---|---|---|
| #15 (Cobbleswarm) | «until the creature until the end», parole ripetute | Non nei txt | A senso |
| #24 Dretch | «1d6 bleed», senza «persistent» | Monster Core, pusk, righe 6106-6109: «persistent bleed damage» | «danni persistenti da sanguinamento» |
| #45 (Ledalusca) | Il Colpo ha solo «1d4 cold», ma il testo parla del danno fisico | Bestiary 3 non nei txt; uguale nel JSON grezzo | Come l'inglese, senza inventare numeri |
| #46 | «ledaluca» | refuso | «ledalusca» |
| #57 (Mummia Bruto) | Il testo dice «mummy shambler» | — | «una mummia barcollante», come l'inglese |
| #61 | «basic Reflex save at basic reflex save DC 14», doppio | refuso | Una volta sola |
| #66 Avvolgere nel Sudario (Strappapelle) | Le CD di Fuggire sono cadute con le annotazioni | JSON grezzo di Edgewatch (dc 16 e 18) e Book of the Dead, righe 10336-10337 | «prova per Fuggire CD 16 … (CD 18 se …)» |
| #84, #100 | L'area è una linea o un cono, poi «each creature in the emanation» | Non nei txt | Alla lettera, «nell'emanazione» (il senso è «nell'area») |
| #85 (Capo delle Fate dei Denti) | «a tooth fairy» | — | Alla lettera |
| #107 (Statua dell'Antenato) | «animated statue» / «elite animated statue» | — | Alla lettera |
| #115 (Beiran) | «2d6+5 cold damage plus 1d4 cold damage» | Uguale nel manuale (Shining Kingdoms, ~riga 12281): stranezza del libro | Alla lettera |
| #123 | «dealt by the wraith»: è il wight | I gemelli dicono wight | «dal wight» |
| #124 | «doesn't have Drain Life or and becomes»: manca Wight Spawn, che compare nell'ultima frase | — | «Non ha Prosciugare la Vita né Progenie del Wight» |
| #132 (Cullitox) | «a crysmal's tail»: testo copiato dal crysmal | Non nei txt | Alla lettera |

### Incoerenze (E2), segnalate e non toccate

- **Drain Life:** intestazione approvata «Prosciugare la Vita», ma parser e gemelli del bestiario dicono «Risucchio Vitale». Il testo segue l'intestazione, il rimando «Effetto:» segue il parser (vedi sopra). Va scelto un nome solo.
- **Percezione Tellurica** (#12, #14, #17) maiuscola come nome del senso; in altri testi già tradotti (ximtal) è minuscola.
- **#114-#115:** il testo dice «frosthunt», mentre l'intestazione è «Beiran». Ho scritto «i beiran».
- **Severe cold:** nei dati di gioco oscilla tra «intenso» e «severo».

## Lotto E3 (`e03.it.json`)

- **Creature:** da **Eerie Skeletal Giant** (livello 3, `eerie-skeletal-giant`, «Gigante Scheletrico Inquietante») a **Shadow of Sezruth** (livello 4, `shadow-of-sezruth`). 76 creature.
- **Testi:** 148 voci.
- **Caratteri:** 45.585 inglesi → 52.071 italiani.
- **Ore:** 20:32 (materiale) – 20:49 (commit e push). L'attesa di un vitest di un'altra sessione è compresa.
- **`names`:** Gestalt = «Gestalt», come in E1.

### Scelte di resa (E3)

- **Rimandi «Effetto: …»:**
  - Il parser dava «Effetto: Sangue» per Blood Siphon (Critical Failure) e «Effetto: Razione» per Feed, perché prendeva un pezzo del nome.
  - Ho aggiunto due voci a `EFFECT_NAME_IT_OVERRIDES` (`src/data/effectNamesIt.ts`): «Sifone di Sangue (Fallimento critico)» e «Nutrirsi», come le intestazioni. È lo stesso rimedio di Blood Soak in T5.
  - Le due chiavi compaiono solo in questo lotto.
  - Drain Life (#61) resta «Effetto: Risucchio Vitale», come in E2.
- **Punti Ferita:** «healing, vitality Hit Points» = «Punti Ferita», come E1 #24 e i testi già tradotti (#57 allineato, #92). «healing Hit Points» = «Punti Ferita di guarigione».
- **Tratti legacy di scuola** da `TRAIT_IT`: enchantment = Ammaliamento, divination = Divinazione, evocation = Invocazione; good = Buono.
- **Rango Remaster:** «at any level up to 5th» = «a qualsiasi rango fino al 5°» (#19).
- **Code dei collegamenti appiattiti** («… Cambiare Forma», «… Colpo Punitivo») tenute come nei testi già tradotti: 122 su 140 le tengono. Le tolgo solo nei blocchi statistiche riscritti come frase.

### Termini nuovi (E3): 18 voci

| inglese | proposta consigliata (già nel file) | alternativa | dove compare |
|---|---|---|---|
| kaseshi (plurale inglese di kasesh) | kaseshi, in originale come il singolare | kasesh, invariato | #19 Gestalt (Kasesh (Stone)) |
| gestalts (nome comune) | i gestalt, minuscolo e invariato | le gestalt | #19 |
| Transcribed scroll / spell | la pergamena / l'incantesimo ottenuto con Trascrivere | la pergamena Trascritta | #36, #37 (Scrivano di Scaglie) |
| bonded prepared / spontaneous caster | incantatore preparato / spontaneo legato | incantatore legato che prepara gli incantesimi | #36 |
| patch of seaweed | chiazza di alghe | ciuffo di alghe | #40 Cambiare Forma (Leshy Alga) |
| superheated gas | gas surriscaldato | — | #49 |
| free-willed | dotato di libero arbitrio | autonomo | #51 |
| tumbleweed (la forma) | erba rotolante, come il nome approvato della creatura | cespuglio rotolante | #58 |
| Greater Barghest | barghest superiore | barghest maggiore | #86 |
| oni (nome comune nel testo) | oni, in originale e minuscolo | — | #87 |
| mold patch | chiazza di muffa | — | #89 |
| ears / kernels / stalks of corn | pannocchie, chicchi di mais, steli di mais | — | #91-#94 |
| remove curse (incantesimo legacy, assente da `spells.it.json`) | rimuovere maledizione, minuscolo come l'inglese | purificare afflizione (nome Remaster, Cleanse Affliction) | #97 Infestare l'Ombra |
| infested shadow | ombra infestata | — | #97 |
| keep (la fortezza di Diggen Thrune) | fortezza | mastio | #108 |
| spell rolls | tiri degli incantesimi | tiri per gli incantesimi | #114 |
| menacing guardian auras | aure di Guardiano Minaccioso, maiuscolo come nome della capacità | minuscolo | #114 |
| skilled alchemist | alchimista abile, per non confonderlo con il grado «esperto» citato subito dopo | alchimista esperto | #140 |

Già nei dati, quindi non nuovi: Elemental Plane = Piano Elementale; Memory Loss = Perdita di Memoria e Subdual = Sottomissione (gemello di `t04`); freddo intenso / lieve (E2).

### Errori dei dati inglesi (E3)

| voce | dati | libro / verifica | italiano scritto |
|---|---|---|---|
| #12 Tocco Annegante | Tiro salvezza su Tempra «contro la CD di Volontà» | Non nei txt | Com'è |
| #13 | Tiro salvezza base su Riflessi «contro la CD di Tempra» | Non nei txt | Com'è |
| #16 | «can't use Breath Weapon again» per Soffio di Fuoco Infernale | Beginner Box non nei txt | «Soffio di Fuoco Infernale», come il gemello del Monster Core |
| #47 (Statua del Guardiano Spirituale) | «animated guardian statue's reach»: testo copiato | — | Alla lettera |
| #50 (Trailgaunt) | Aura di paura con tiro salvezza su Tempra (di solito Volontà) | Bestiary 3 non nei txt | «su Tempra», come i dati |
| #62 Sferzata (Valgomorus) | «A counts as two attacks»: manca «Swipe» | Non nei txt | «Una Sferzata conta…» |
| #95 (Muckrager Demoniaco) | Nomina «the earthen destrier»: testo copiato | Non nei txt | Alla lettera |
| #96 | «Flaw … leave them» | refuso | A senso |
| #125 | «a Athletics DC 23 check» | refuso | «una prova di Atletica CD 23» |
| #128 | «An munsahir's skin» | refuso | «La pelle di un munsahir» |
| #131 (anche Soldato Munsahir) | Il testo nomina lo «gatecrasher» | — | «sfondaporte munsahir», come l'inglese |
| #138 | «an Invisible tether»: maiuscola da aggancio automatico | — | «un legame invisibile», minuscolo |

### Incoerenze (E3), segnalate e non toccate

- **#103:** l'intestazione approvata «Tossina della Venere Acchiappamosche» non va d'accordo con la creatura «Leshy Dionea» né con «dionea» nei testi #100 e #102. Andrebbe valutata «Tossina della Dionea».
- **#107, #111 Frightful Moan:** i gemelli (`lotto-2`, `t04`) dicono «lamento spaventoso» nella prosa; qui c'è «Gemito Terrificante», come l'intestazione.
- **#26:** il gemello del bestiario dice «Colpo con la barba»; qui c'è «Colpo di barba», come la regola dei Colpi nominati.
- **Kasesh (Stone):** nell'app il nome resta tutto in inglese, anche se nel glossario N5 «Stone = Pietra». Il nome base sta in `creatures-original.json` e `creatureNameIt('Kasesh (Stone)')` restituisce «Kasesh (Stone)». Va verificato nei nomi N5; non l'ho toccato.
- **#113 «1d6 bleed»:** ho lasciato «danni persistenti da sanguinamento», come il gemello identico del mefit in E1. Altrove, per «1d6 bleed», c'è «danni da sanguinamento»: le due forme vanno uniformate (sanguinamento è sempre persistente).

## Comandi eseguiti (con risultato)

| Comando | Esito |
|---|---|
| `git checkout -b claude/evocazioni-e01-e03 origin/claude/evocazioni-n5`, poi `npm run generate:pf2e-data` | ok (dati invariati) |
| `npx vite-node scripts/extract-mc-texts.mjs -- --set evocazioni --min-level -1 --max-level 15 --first 1 --parts 10 --part 1 --expect-first arghun-the-annihilator` | 172 voci, prima creatura quella attesa |
| idem `--part 2 --expect-first bloodlash-bush` | 144 voci, prima creatura quella attesa |
| idem `--part 3 --expect-first eerie-skeletal-giant` | 148 voci, prima creatura quella attesa |
| Guardie mirate (E1): `creatureTextGuards`, `creatureChunks`, `creatureTextEffettiIt`, `creatureTextKey`, `creatureTextsFl`, `nomiDuplicati`, `glossarioVietati` (`maxForks=2`) | 1 rossa (danni persistenti, #155/#161) → corretta → verdi |
| Le stesse (E2) | 1 rossa (`Effetto: Prosciugare la Vita`) → corretta → verdi |
| `git merge origin/lavoro/migliorie-6` (dopo l'unione della #478) | senza conflitti |
| Le stesse guardie (E3), più `effectNamesIt.test.ts` ed `effectNamesIt.residui.test.ts` | 1 rossa (`Effetto: Sifone di Sangue (Fallimento critico)`, `Effetto: Nutrirsi`) → voci nel parser → 9 file, 77 test verdi |
| `npm run test:guardie`, a PC libero (zero vitest prima del via) | **tutto verde in 247 s** (20:48-20:53, sullo stato con E3): principale 64 file e 4286 test, audit 12 file e 160 test, isolati 1 file e 2 test |
| Controllo di script per lotto (`check.cjs` nello scratchpad: chiavi, dadi, CD, unità, esiti, «tiro salvezza di», virgolette) | E1, E2, E3 puliti. Restano solo segnalazioni informative: la capacità citata con un altro nome, la CD di Fuggire aggiunta in E2 #66 |

Nota: la prima guardia mirata di E3 è partita con un vitest di un'altra sessione in corso (conto 1). Da lì in poi ho aspettato zero vitest con un ciclo `until`.

## Da ricontrollare nel browser

Lingua italiana, a 1440 e 375. Si apre l'archivio dei mostri del GM (`/gm/monsters`), si cerca la creatura per nome italiano e se ne apre la scheda. In alternativa, nella scheda di un incantatore, il selettore delle evocazioni dell'incantesimo indicato. Nessuna fixture: sono creature dell'archivio. Il testo atteso è nella capacità indicata.

**E1**
- **Arghun l'Annientatore**, Stringere la Gola: «Una creatura Media o più piccola Afferrata dalla mano strisciante fatica a parlare e deve spendere un'azione extra per compiere qualsiasi azione con il tratto verbale.»
- **Flumph**, Sottosopra: «Un flumph che viene buttato Prono deve superare una prova semplice CD 11 o atterrare sul dorso, diventando Impreparato e Immobilizzato. Un alleato adiacente può Interagire per raddrizzare il flumph, rimuovendo entrambe le condizioni.»
- **Segugio Disprezzato**, Percepire il Compagno: «(Individuazione, Occulto) Un segugio disprezzato conosce la direzione in cui si trovano il suo ex padrone o la sua famiglia (purché entrambi siano sullo stesso piano), ma non la distanza.»
- **Blarghest**, Segnaposto: «Il blarghest grida «Blargh!» per produrre gli effetti di un qualsiasi trucchetto che abbia una componente verbale. Questa azione ottiene i tratti di quell'incantesimo.»
- **Quasit**, Cambiare Forma (blocco riscritto come frase), inizio: «(Concentrazione, Divino, Polimorfismo) Il quasit assume una di queste forme. Pipistrello: sensi ecolocalizzazione 12 m, Velocità 4,5 m, volare 9 m; …»

**E2**
- **Cespuglio Frusta di Sangue**, Colpo Rotante: «Il cespuglio ruota su se stesso, sferzando in tutte le direzioni contemporaneamente. Effettua un solo tiro per colpire e confronta il risultato con la CA di ogni creatura entro la sua portata in mischia, tirando i danni una sola volta e applicandoli a ogni creatura colpita.»
- **Kanker**, Troppo Piccolo per Guadare: «Kanker è troppo piccolo per attraversare facilmente la poltiglia di questa stanza. Considera la poltiglia terreno difficile.»
- **Teschio Nato dalle Spore**, Agitare le Spore: «(Veleno) Frequenza una volta ogni 1d4 round Innesco Il teschio nato dalle spore subisce danni contundenti, perforanti o taglienti Effetto L'impatto sparge spore su tutte le creature entro 1,5 m, rendendole Nauseate 1 (un tiro salvezza su Tempra CD 18 riuscito annulla l'effetto).»
- **Vaso da Vino Animato**, Sputare Vino: «(Acqua) Il vaso da vino apre la bocca e soffia un getto di vino in una linea di 4,5 m, infliggendo 2d8 danni contundenti (tiro salvezza base su Riflessi CD 19).»
- **Wight dei Tumuli (PFS 1-20)**, Prosciugare la Vita: il rimando finale si legge «Effetto: Prosciugare la Vita» (aggiornato dopo il QA n240: prima era «Effetto: Risucchio Vitale», vedi `fix-qa-n240-testi.md`).

**E3**
- **Gigante Scheletrico Inquietante**, Fendente Largo: «Il gigante effettua due Colpi con la sua glaive contro due nemici adiacenti, entrambi entro la sua portata. La penalità per attacchi multipli non aumenta finché entrambi gli attacchi non sono stati risolti.»
- **Scrivano di Scaglie**, Macchia d'Inchiostro: «Quando lo scrivano di scaglie infligge danni a una creatura con la sua penna stilografica, la creatura subisce 1d4 danni persistenti da veleno. Quando una creatura che subisce questi danni tenta di eseguire un'azione con il tratto concentrazione, deve riuscire in una prova semplice CD 5, altrimenti l'azione viene interrotta.»
- **Wight (BB)**, Rancore Finale: «Quando il wight è ridotto a 0 Punti Ferita, può usare la sua reazione per effettuare un Colpo prima di essere distrutto. Con questo Colpo non ottiene Punti Ferita da Rancore Corruttore.»
- **Fantasma di Diggen Thrune (3-4)**, Ringiovanimento: «(Divino) Liberare Diggen dai suoi obblighi contrattuali con Nashaxian gli permette di passare all'aldilà.»
- **Nebbia Vampirica**, Sifone di Sangue: il rimando finale si legge «Effetto: Sifone di Sangue (Fallimento critico)», non «Effetto: Sangue».
- **Barghest**, Nutrirsi: il rimando finale si legge «Effetto: Nutrirsi», non «Effetto: Razione».

## Non verificato

- **Browser:** non ho aperto l'app. Le ricette sopra sono da fare.
- **Controlli completi:** suite completa, `test:isolated` (orfani `summonTexts`/`bestiaryTexts`), `tsc -b`, lint e build non li ho lanciati, perché secondo le regole sono controlli pesanti per la CI o per il coordinatore. Ho lanciato solo le guardie mirate e `test:guardie`.
- **Manuali:** molte creature di avventure, scenari della Society, Bestiary 1-3 e Beginner Box non sono nei txt. Gli errori dei dati di quelle creature sono corretti a senso, oppure lasciati alla lettera quando il senso non è certo. Le tabelle dicono quale dei due.
- **Rilettura:** i testi li hanno scritti quattro subagenti per lotto. Ho fatto controlli di script e un confronto mirato sui punti di coerenza (armatura del costrutto, Punti Ferita, bleed, rimandi), non una rilettura riga per riga di tutti i 464 testi.

## Misure

- E1 20:09-20:21, E2 20:22-20:32, E3 20:32-20:49.
- Caratteri: E1 46.196 → 52.774, E2 45.535 → 52.044, E3 45.585 → 52.071 (+14% in italiano).
- Subagenti: 12 (4 per lotto, sonnet), da 140 a 185 mila token l'uno.

## Lezione nuova / Candidato strumento

- **Candidato strumento:** lo script di appoggio dei lotti (materiale per voce con nomi e gemelli, controllo dopo la traduzione, candidati per le ricette) è da riscrivere a ogni lotto nello scratchpad. Come `scripts/creature-lotto-prep.mjs` nel repo, lanciato dalla radice, eviterebbe anche il difetto dei moduli doppi di vite-node descritto in «Come è stata fatta».

## Revisione della PR #481 (0 alte, 0 medie, 1 bassa) e decisioni del coordinatore

I 41 termini nuovi (E1 9, E2 14, E3 18) sono **approvati dall'utente** (riferito dal coordinatore). Le sezioni sopra descrivono lo stato della consegna; quello che cambia dopo la revisione è qui.

- **B1, condizioni maiuscole:**
  - E1 #60 (Frustatore di Liane): «hanno afferrato una creatura» → «tengono Afferrata una creatura».
  - E2 #9 (choker): «della creatura afferrata o trattenuta» → «Afferrata o Trattenuta».
- **1. Drain Life: nessun testo cambiato.** Le due rese esistono già entrambe, e i Monster Core le usano così:
  - «Prosciugare la Vita» è il nome della capacità (`actions.it.json`, intestazione in T6 e T14) e il modo in cui la nominano i testi già tradotti del bestiario (Progenie del Wight);
  - «Risucchio Vitale» è il rimando «Effetto: Drain Life». È il nome dell'incantesimo in `spells.it.json`, dato dal parser e chiesto dalla guardia. T6 (sceaduinar) e T14 (tzitzimitl) chiudono entrambi con «Effetto: Risucchio Vitale».
  - E2 #123, E2 #124 ed E3 #61 seguono già lo stesso schema dei Monster Core.
  - Allineare il rimando al nome della capacità vorrebbe dire cambiare il parser per tutti i testi già approvati. Non l'ho fatto.
  - In più ho notato che `lotto-2` (bestiario) traduce anche **Life Sap** con «Prosciugare la Vita», e così fa il glossario (famiglia «Drain X»): due capacità diverse con lo stesso nome italiano. Da decidere a parte; non l'ho toccato.
- **2. Retributive Strike = «Colpo Retributivo» ovunque:**
  - l'intestazione veniva da `gmCheat.monster.retributive-strike.name` in `src/i18n/it.ts` («Colpo Punitivo»), ora «Colpo Retributivo»;
  - nei testi: E1 #101 ed E3 (arconte cornuto e arconte segugio), compresa la coda;
  - «Colpo Punitivo» resta solo per Punishing Strike (`lotto-2`), che è un'altra capacità.
- **3. Flytrap Toxin = «Tossina della Dionea»:** la voce `names` di `creatures-bestiary-texts/lotto-1.it.json` (era «Tossina della Venere Acchiappamosche»). Nei testi non compariva.
- **4. Kasesh (Stone) → «Kasesh (Pietra)».**
  - Causa: in `creatureNameIt` (`src/utils/creatureNames.ts`), se il nome base non ha resa in `names` la funzione restituiva l'inglese intero, qualificatori compresi. Kasesh è in `creatures-original.json`, quindi non sta in `names`.
  - Correzione: `baseNameIt` restituisce il nome com'è quando è lasciato in originale per scelta (`isLeftOriginal('names', …)` di `creatureOriginal.ts`, modulo foglia con un JSON di 7,6 KB). Così qualificatori e Weak/Elite si traducono.
  - Un nome che manca, cioè né tradotto né in originale, resta inglese per intero come prima.
  - Misura su tutto l'indice delle creature (6.012 nomi): ne cambiano **solo 2**, «Kasesh (Stone)» → «Kasesh (Pietra)» e «Weak Ceustodaemon (PFS 1-01)» → «Ceustodaemon Debole (PFS 1-01)».
  - Test nuovo in `src/utils/creatureN5.test.ts`.
- **5. Bleed = danno persistente ovunque nei miei file:**
  - E2 #3 «1 danno persistente da sanguinamento (2 danni persistenti da sanguinamento …)»;
  - E2 #54 «1d6 danni persistenti da sanguinamento»;
  - E3 #25 «1d4 danni persistenti da sanguinamento».
  - Resta «danni da sanguinamento» solo in E2 #1, dove l'inglese parla del danno immediato pari a quello del sanguinamento persistente («causing the victim to immediately take damage»): non è un danno persistente.

File cambiati in questo giro:
- `e01.it.json`, `e02.it.json`, `e03.it.json`;
- `src/i18n/it.ts` (1 riga);
- `src/data/i18n/creatures-bestiary-texts/lotto-1.it.json` (1 riga di `names`);
- `src/utils/creatureNames.ts`;
- `src/utils/creatureN5.test.ts`;
- questo report.

Controlli: guardie mirate e test dei nomi (`creatureN5`, `creatureNamesFl`, `creatureNames.unique`, `creatureOriginal`, `monsterRowsIt` più le 7 guardie dei testi) verdi, 12 file e 100 test; `test:guardie` **tutto verde in 266 s** (21:13-21:18). Non lanciati: `tsc -b` completo, `test:isolated` (`gameDataModuleScan`: `creatureNames.ts` importa ora `creatureOriginal.ts`, foglia con un JSON piccolo), suite completa, build e browser.
