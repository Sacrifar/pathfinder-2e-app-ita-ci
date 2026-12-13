# Tranche 2, lotti l10-l12: testi delle creature

- **Branch:** `claude/tranche2-l10-l12`, da `origin/lavoro/migliorie-6` (piano: `docs/report/piano-tranche-2.md`).
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/496
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l10.it.json`, `l11.it.json` e `l12.it.json`.
- **Altro file cambiato:** `src/data/effectNamesIt.ts`, con una voce nuova (vedi l12).
- **Come è stato fatto:**
  - Gli scheletri sono generati con `node script/scheletro.mjs l10 l11 l12` nelle note.
  - Tre subagenti (sonnet) hanno lavorato in parallelo, uno per lotto, con il brief `tranche-2/BRIEF-traduttore.md` e le regole recenti del coordinatore.
  - Io ho ricontrollato i file con un secondo script di sola lettura (forme vietate nei campi `it`), corretto quello che hanno trovato le guardie e lanciato i controlli.
  - I report dei traduttori sono nelle note: `tranche-2/report-l10.md`, `report-l11.md`, `report-l12.md`.
- **Nota sul brief del coordinatore:** il percorso indicato per gli elenchi (`local_fb6e6940…`) non esiste; gli elenchi stanno in `side-session-notes\local_e3ea4b1e-…\tranche-2\`.

## Correzioni della revisione #496 (0 alte, 0 medie, 4 basse)

Il branch è allineato con `origin/lavoro/migliorie-6` (merge) prima delle correzioni.

- **B1, l12 #102:** «Effetto: Parole Guida (Guida)». In `effectNamesIt.ts` c'è la voce `'Guiding Words (Guide)': 'Parole Guida (Guida)'`, nel blocco commentato «Tranche 2, lotti l10-l12» insieme a Flesh Mutation.
- **B2, l11 #42, #57, #65, #71, #131, #138:** «Intrattenere» e «Intimidire» al posto di «Esibizione» e «Intimidazione». In #42 la frase è «può Intrattenere recitando per Impersonare».
- **B3, l11 #26 e #91:** «Blocco con lo Scudo». `it.ts` e glossario li cambia la #495.
- **B4, l12:** «guardacaccia» nelle 7 occorrenze.
- **Rese consigliate dal revisore:**
  - «Veleno della Tessitrice» nei `names` di `lotto-2` e in l10 #104;
  - «Specialista di Immersione» (`lotto-1`);
  - «Carica da Muro» (`lotto-2`);
  - «inventore di congegni talos» in l10 #19;
  - «squadrone di arresto» in l10 #130-131.
  - Erano già così: «conducente», «combriccola» e «tratto celato» minuscolo.
- **Nomi:** approvati in blocco dal coordinatore e aggiunti al glossario, nella riga «Tranche 2 l10-l12». Le tabelle qui sotto riportano la proposta originale; dove differisce vale la resa scritta in questa sezione.
- **Controlli:** guardie mirate (17 file, 161 test) verdi.

## Esito

| Lotto | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Righe di nomi proposti | Orario (2026-12-05) |
|---|---|---|---|---|---|---|
| l10 | Lithic Locus → Beggar | 164/164 | 44.825 → 50.434 | OK | 36 | 06:40-06:52 |
| l11 | Big Boss Goblin → Elven Court Guard | 171/171 | 44.556 → 50.028 | OK | 50 | 06:41-06:54 |
| l12 | Enchanting Ritualist → Humanitarian Hermit | 155/155 | 44.459 → 51.375 | 2 falsi positivi (sotto) | 54 | 06:41-06:57 |

In tutto ci sono 490 voci e 140 righe di nomi da approvare. Quasi tutte le creature di l11 e l12 vengono dall'NPC Core e non avevano ancora un nome italiano.

### Correzioni mie dopo i traduttori

- **l10, «bonus di status»:** tre casi (#46 due volte, #160) portati a «bonus di stato».
- **l10 #54, «colpitore mitico»:** cambiato in **«assaltatore mitico»**. «colpitore» è vietato da `glossario-vietati` (regola `runa-colpo-potente`). La proposta cambia di conseguenza (tabella l10).
- **l12 #6, «invoca il suo status diplomatico»:** riscritto «fa valere la sua posizione diplomatica», perché «status» è vietato.
- **l12 #44, Effect: Flesh Mutation:** il parser conosceva solo «Effect: Flesh» e dava «Effetto: Carne» (guardia `creatureTextEffettiIt` rossa). Ho aggiunto `'Flesh Mutation': 'Mutazione della Carne'` a `src/data/effectNamesIt.ts`, come l04 ha fatto per Blood Wake. Il nome è quello della capacità, già in uso. L'ho messa vicino a «Bolster Flesh» e non in fondo al file, per non andare in conflitto con le righe che aggiunge il branch l04-l06.

### Falsi positivi di `controlla.mjs` (l12)

- **#1 Fool's Feast, «Metamorfosi»:** è il nome dell'incantesimo «Metamorfosi Maledetta» (Cursed Metamorphosis, resa di `nomi.mjs`), non il tratto Polimorfismo.
- **#44 Flesh Mutation:** lo script prova i prefissi e trova «Effetto: Carne». Con la voce nuova della mappa la guardia vera (`creatureTextEffettiIt`) passa.

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi; le creature vanno nel testo in minuscolo, con l'articolo. Gli indici partono da 0 e sono le righe di `entries`.

### l10 (36 righe)

| Inglese | Proposta | Voci |
|---|---|---|
| Lithic Locus | locus litico | #0-2 |
| ancient stone (Colpo) | pietra antica | #1 |
| Lomori Sprout | germoglio lomori | #3-5 |
| Nightwood Guardian | guardiano del legno notturno | #10-13 |
| Ore Louse | pidocchio del minerale | #14-18 |
| oxidizing spit (Colpo) | sputo ossidante | #17 |
| Talos Gadgeteer | inventore talos | #19 |
| Vault Builder | costruttore della cripta | #20, #22, #24 |
| Vault Keeper | custode della cripta | #21, #23, #25-28 |
| Immortal Trickster | Truffatore Immortale (titolo, maiuscolo) | #42-51 |
| sensory animal | animale sensoriale | #43, #49 |
| mythic ambusher / striker / brute | imboscatore / **assaltatore** / bruto mitico | #52, #54, #60 |
| Mythic Gogiteth / Griffon / Lich / Ogre Boss | gogiteth / grifone / lich / ogre capo mitico | #53, #55-62 |
| Oliphaunt of Jandelay | Oliphaunt di Jandelay («l'Oliphaunt») | #63-73 |
| Sublime Breath | soffio sublime | #74-82 |
| thought spike (Colpo) | spuntone di pensiero | #99 |
| Weaver of Webs | Tessitrice di Ragnatele (nel testo è «she») | #100-108 |
| Abbot of Abadar | abate di Abadar | #109-111 |
| Accuser Agent | agente accusatore | #112-114 |
| Acrobat | acrobata | #115-118 |
| Advisor | consigliere | #119 |
| Aiuvarin Translator | traduttore aiuvarin | #120-122 |
| Apothecary | speziale | #123-124 |
| Apprentice | apprendista | #125 |
| Archer Sentry | sentinella arciera | #126 |
| Arms Dealer | mercante d'armi | #127-129 |
| Arrester Squadron / arresters | squadra di arresto / gli agenti | #130-133 |
| Artillerist | artigliere | #134-137 |
| Assassin / Ambush Assassin | assassino | #138-141 |
| Astronomer | astronomo | #142-143 |
| Avuncular Professor | professore bonario | #144-145 |
| Bandit / Bandit Gang | bandito / banda di banditi | #146-154 |
| Beast Tamer | domatore di bestie | #161-162 |
| Beggar | mendicante | #163 |
| Aim / Load (armi d'assedio) | Mirare / Caricare | #134 |
| Engineering / Explosive / Astronomy / Academia / Legal Lore | Conoscenza (Ingegneria / Esplosivi / Astronomia / Accademia / Legge) | #136, #142, #145, #157 |

Restano in originale: murajau, zuhra, talos, lomori, gogiteth, lich, eidolon, Agyra, Vulot, Verex-That-Was, Jandelay, Abadar.

### l11 (50 righe)

| Inglese | Proposta | Voci |
|---|---|---|
| Big Boss Goblin | gran capo goblin | #0-2 |
| Bill-Band | combriccola (alternativa: in originale, «la bill-band») | #3-6 |
| Black Belt | cintura nera | #7-10 |
| Blasphemer of Zon-Kuthon | blasfemo | #11-12 |
| Bleachling Survivor | sopravvissuto sbiancato | #13-14 |
| Bone Mother | madre delle ossa | #15 |
| Bone Scavenger | razziatore d'ossa | #16 |
| Captain of the Guard / Hryngar Officer | capitano della guardia | #24-27 |
| Castaway | naufrago | #28-30 |
| Catfolk Name Collector | collezionista di nomi | #31-32 |
| Champion of Rovagug / Shelyn | campione | #33-41 |
| Chronicler | cronista | #43-44 |
| City Guard Squadron | guardie cittadine (squadrone) | #45-48 |
| Combat Engineer | geniere da combattimento | #49-51 |
| Conscript Squad | squadra di coscritti | #53-54 |
| Conspiracist | complottista | #55-58 |
| Construction Worker | operaio edile | #59-61 |
| Court Historian | storico di corte | #62-64 |
| Court Jester | giullare di corte | #65-67 |
| Courtesan | cortigiana | #68-72 |
| Coven Aspirant | aspirante della congrega | #73-74 |
| Crime Kingpin | capobanda criminale («il capobanda») | #75-80 |
| Cult Leader / cultist | capo del culto / cultista | #81-82 |
| Curse Monger | mercante di maledizioni | #83-85 |
| Dancer | ballerino | #86-87 |
| Dedicated Druid | druido devoto | #88-89 |
| Deific Champion of Iomedae | campione divino | #90-95 |
| Deific Vessel of Urgathoa | recipiente divino | #96-101 |
| Deluded Mob | folla illusa | #102-106 |
| Departmental Chair | direttore di dipartimento | #115-116 |
| Despot | despota | #117-119 |
| Diver | tuffatore | #120-126 |
| Dockhand | scaricatore di porto | #127-128 |
| Drill Sergeant | sergente istruttore | #129-132 |
| Driver | conducente | #133-137 |
| Dromaar Lorekeeper | custode del sapere dromaar | #138-139 |
| Drover | mandriano | #140-142 |
| Druid Initiate | iniziato druido | #143 |
| Drunkard | ubriacone | #144-145 |
| Dwarf Battalion / General / Smith | battaglione / generale / fabbro nanico | #146-159 |
| Dynamo | dynamo (in originale) | #160-162 |
| Eldritch Emeritus | emerito arcano | #163-166 |
| Elven Court Guard | guardia di corte | #167-170 |
| Effect: Under Command | Effetto: Sotto Comando | #24 |
| naval pike | picca navale | #17 |
| dynamite (stick of) | (candelotto di) dinamite | #110 |
| wall charge | carica da muro | #111 |
| gaff hook / impact driver / spinning blade | raffio / avvitatore a impulsi / lama rotante | #162 |
| deadfall | trappola a caduta | #30 |
| «is a Nth-level challenge» | «è una sfida di N° livello» (anche in l10 e l12) | 10 voci |

Già in uso, quindi non proposte: nostromo, scassinatore, ciarlatano, popolano, cacciatore di taglie, demolitore, guerriero sterminademoni.

### l12 (54 righe)

| Inglese | Proposta | Voci |
|---|---|---|
| Enchanting Ritualist | ritualista ammaliatore | #0-1 |
| Enigmatic Conspirant | cospiratore enigmatico | #2-4 |
| Envoy | inviato | #5-6 |
| Equestrian Constable | conestabile a cavallo | #7-9 |
| Executioner | boia | #10-12 |
| Exiled Revolutionary | rivoluzionario esiliato | #13-16 |
| Expedition Leader | capo spedizione | #17-21 |
| Exuberant Apprentice | apprendista esuberante | #22 |
| False Priest | falso sacerdote | #23-26 |
| Farmer | contadino | #27 |
| Fiend Caller | evocatore di immondi | #31-34 |
| Fisher | pescatore | #35 |
| Flamboyant Thief | ladro stravagante | #36-42 |
| Fleshwarper / fleshwarping | deformatore di carne / deformazione della carne | #43-45 |
| Forlorn Artist | artista sconsolato | #49-51 |
| Gadgeteer | inventore di congegni | #52-53 |
| Gambling Companion | compagno d'azzardo | #54-56 |
| Gamekeeper | guardiacaccia | #57-60 |
| Gendarme | gendarme | #61-64 |
| Globetrotting Scholar | studioso giramondo | #65-66 |
| Gnome Conservationist | conservazionista gnomo | #67-68 |
| Gnome Daredevil | temerario gnomo | #69 |
| Gnome Philomath | filomate gnomo | #70-72 |
| Goblin Chef | cuoco goblin | #73-75 |
| Goblin Get Gang | banda goblin | #76-79 |
| Goblin Scavenger | rovistatore goblin | #80-83 |
| God Caller | invocatore di dei | #84-87 |
| Beast Eidolon | eidolon bestia | #84 |
| Grand Inquisitor | grande inquisitore | #88-93 |
| Grandmaster | gran maestro | #94-98 |
| Gravedigger | becchino | #100 |
| Guildmaster | maestro della gilda | #103-105 |
| Gunwitch | strega pistolera (femminile) | #110-115 |
| Halfling Head Chef | capocuoco halfling | #116-119 |
| Halfling Smuggler | contrabbandiere halfling | #120-122 |
| Halfling Yarnspinner | cantastorie halfling | #123-126 |
| Harbormaster | capitano di porto | #127-128 |
| Harrow Reader | lettore di tarocchi Harrow | #129-131 |
| Hero Hunter | cacciatore di eroi | #132-135 |
| High Priest of Pharasma | sommo sacerdote di Pharasma | #136-140 |
| High Roller | giocatore d'alto bordo | #141-144 |
| Hobgoblin Battalion | battaglione hobgoblin | #145-147 |
| Hobgoblin Spellbreaker | spezzaincantesimi hobgoblin | #148-150 |
| Hobgoblin Vanguard | avanguardia hobgoblin | #151 |
| Humanitarian Hermit | eremita umanitario | #152-154 |
| pitchfork (Colpo) | forcone | #27 |
| fishing line (Colpo) | lenza | #35 |
| fleshwarping concoction | intruglio di deformazione della carne | #44 |
| Spongy Flesh / Caustic Blood / Sprouting Eyes / Mutated Mind | Carne Spugnosa / Sangue Caustico / Occhi Germoglianti / Mente Mutata | #44 |
| Flash Bang / Glider / Makeshift Key / Recorder / Shocking Rod | Granata Accecante / Aliante / Chiave di Fortuna / Registratore / Verga Folgorante | #53 |
| Transfer (tattica dell'eidolon) | Trasferire | #87 |
| bull's-eye lantern | lanterna cieca | #100 |
| embalming flask | fiasca d'imbalsamazione | #99 |
| minion | tirapiedi (come il tratto in `traitLabel.ts`) | #32 |

Già in uso, quindi non proposte: ricettatore (Fence), guida (Guide), foraggiatore, predatore di tombe, armaiolo.

## Pre-Remaster

Nessun caso nei tre lotti.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **l10 #104, #108:** la Weaver of Webs è femminile, ma il nome già in uso è «Veleno del Tessitore». Il traduttore propone «Veleno della Tessitrice»; il nome non l'ho toccato.
2. **l11, nameIt sospetti (non toccati):**
   - #121 «Specialista di Picchiata»: è un tuffatore, sarebbe meglio «di Immersione»;
   - #111 «Carica dal Muro»: è una carica esplosiva, meglio «da muro».
3. **l11, Driver:** l'app lo rende già come Autista (Effect), Conducente (nameIt) e Pilota (#134). Nel testo è «conducente».
4. **l11, Bill-Band:** «combriccola» è una proposta libera; in alternativa resta in originale.
5. **Refusi dell'inglese:**
   - l10: #119 «claming» (letto «calming»), #85 frase rotta;
   - l11: #147 «he dwarf battalion», #122 «driver» per il tuffatore;
   - l12: #2-4 «conspiracist» per «Conspirant».
   Sono resi col senso corretto.
6. **l10 #97:** «tratto celato» in minuscolo, come la maggioranza dei testi già tradotti (9 a 2).

## Comandi

- **`node scheletro.mjs l10 l11 l12`** (note): 164, 171 e 155 voci.
- **`npx vite-node <note>/script/controlla.mjs lNN`:** l10 OK, l11 OK, l12 con i 2 falsi positivi descritti sopra.
- **`node verif-l.cjs lNN`** (mio, scratchpad, sola lettura sui campi `it`): dopo le correzioni nessuna segnalazione, salvo «Metamorfosi Maledetta» (nome di incantesimo).
- **Guardie mirate**, `npx vitest --run --poolOptions.forks.maxForks=2`: 16 file e 150 test verdi, dopo le correzioni. Prima erano rosse `glossarioVietati` (colpitore, status) e `creatureTextEffettiIt` (Flesh Mutation). I file sono creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey, nomiDuplicati, glossarioVietati, summonTexts (2 file), luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt, summonLocalization ed effectNamesIt (2 file).
- **Test isolati**, `bestiaryTexts.orphans summonTexts.orphans`: 2 file, 3 test verdi.
- **`npm run test:guardie`** (0 processi vitest prima del via): tutto verde in 402 s. Corsa principale 68 file (4.309 test passati, 30 saltati), audit 12 file (160 test), isolati 1 file (2 test).

## Non verificato

- Nessun controllo nel browser: le ricette sono sotto.
- Non lanciati in locale, per regola: suite completa, lint, build, audit, `tsc -b`.
- La raccolta del piano (script `t2/raccolta.mjs`) sta nello scratchpad di un'altra sessione e non l'ho rifatta.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano e il dev server riavviato dopo il pull. Si cerca il nome inglese della creatura e si apre la scheda.

### l10

1. **Agyra, Soffio di Fulmini.** Atteso: «Ogni linea è lunga 36 m, e le due linee possono essere rivolte in direzioni diverse.»
2. **Oliphaunt of Jandelay, Barrito Esplosivo.** Atteso: «Successo: la creatura subisce 7d10 danni sonori ed è Assordata per 1 round.»
3. **Vulot, Soffocato da Mille Respiri.** Atteso: «…che non hanno il tratto celato.»
4. **Vault Builder, Creare una Bacchetta di Cristallo.** Atteso: «…Bastone della Terra (Maggiore) +3 colpo potente superiore.»
5. **Mythic Griffon, Deadly Striker** (nome della capacità già in uso). Atteso: «Un assaltatore mitico infligge 1d6 danni di precisione aggiuntivi…».

### l11

1. **Big Boss Goblin, Non Io!** Atteso: «Il gran capo goblin strattona il goblin davanti all'attacco».
2. **Deific Vessel of Urgathoa, Freddo Sepolcrale.** Atteso: «le rune +2 colpo potente superiore, Decadimento e Gelida».
3. **Drill Sergeant, Imposizione Castigatrice.** Atteso: «con un modificatore di controbilanciamento di +18».
4. **Dynamo, Protesi Modulari.** Atteso: «raffio (perforante; lotta)» e «Soglia di Rottura 36».

### l12

1. **Farmer, Pitch Bale.** Atteso: «Effetto Il contadino sposta la creatura colpita con il forcone fino a 1,5 m, e il bersaglio cade Prono.»
2. **Fisher, Fishhooked.** Atteso: «Finché subisce danni persistenti da sanguinamento dal Colpo di lenza del pescatore».
3. **Grandmaster, Disrupt Qi.** Atteso: «la creatura subisce 3d6 danni persistenti da vuoto ed è Infiacchita 2».
4. **Fleshwarper, Mutazione della Carne.** Atteso: il testo finisce con «Effetto: Mutazione della Carne», e il rimando apre l'effetto, non «Carne».
5. **Envoy.** Atteso: «L'inviato fa valere la sua posizione diplomatica.»
6. **Larghezza 375:** le stesse schede senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione delle 140 righe di nomi** (36 + 50 + 54). Se un nome cambia, si correggono le voci indicate.
- **Facoltativo:** i nameIt sospetti del punto 2 dei dubbi e «Veleno della Tessitrice».
