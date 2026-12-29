# Evocazioni N5: le 701 altre creature evocabili (perimetro, lotti E, nomi)

Stato: **nomi approvati dall'utente il 2026-12-04 e scritti** (tutte le opzioni consigliate, casi D1-D16 compresi; riferito dal coordinatore). Branch `claude/evocazioni-n5` da `origin/lavoro/migliorie-6` (`6dfdbe95f`, poi unito di nuovo `origin/lavoro/migliorie-6` prima di scrivere i nomi). Piano di partenza: [piano-creature.md](piano-creature.md), «Fuori dalla tranche 1» e decisione 1.

## Esito

- **Nomi scritti (2026-12-04, dopo l'approvazione):** 181 nomi tradotti, 17 qualificatori e 102 Colpi in `creatures-summon.json`; 102 nomi e il tratto `ghul` in `creatures-original.json`; tratti `inevitable` e `wraithvine` in `TRAIT_IT`; 4 frasi già tradotte allineate (D1, D2); riga «Creature N5» nel glossario; test `creatureN5.test.ts`. Rimisura con `n5names.ts`: 693 righe su 701 col nome completo; le 8 restanti sono le sigle di fonte del caso D16, che restano come sono. Dettagli in «Dopo l'approvazione».

- **Perimetro verificato:** il selettore delle evocazioni (15 incantesimi al rango 10, `filterSummonCandidates`) offre **1.506 creature**: 388 animali di Evoca Animale, 551 dei Monster Core 1 e 2, **701 altre**. Gli stessi numeri del piano.
- **Testi:** 1.455 testi di capacità distinti da tradurre (456.945 caratteri inglesi), in **10 lotti E** da 44-47 k caratteri.
- **Nomi da approvare:** **283 nomi base** (308 righe di creatura), **17 qualificatori**, **102 Colpi**, **3 tratti** (405 voci). Dei nomi base, 181 sono proposti tradotti e 102 in originale; 16 casi dubbi hanno l'opzione consigliata.
- **Codice:** `scripts/extract-mc-texts.mjs` ha l'opzione `--set evocazioni` (stesso criterio dei lotti T, cartella `creatures-evoc-texts/`, file `eNN.it.json`) e `--elenco` (elenco generato dell'insieme). Il test dei chunk conta anche la cartella nuova. Nessun altro elenco da aggiornare: app, guardie e audit leggono le cartelle `creatures-*-texts/` con un glob.
- **Elenco esatto delle 701 creature** (livello, fonte, incantesimi, lotto, testi, caratteri): [evocazioni-n5-elenco.md](evocazioni-n5-elenco.md), generato dallo script.

## File cambiati e comportamento

| File | Cosa cambia |
|---|---|
| `scripts/extract-mc-texts.mjs` | Opzione `--set mc` (il valore di partenza, comportamento invariato) o `--set evocazioni` (insieme, cartella, prefisso dei file e nota diversi; il resto è lo stesso codice). Opzione `--elenco <file>` (tabella dell'insieme, anche con `--dry`). La riga di riepilogo stampa anche il totale dell'insieme |
| `src/utils/creatureChunks.test.ts` | I 10 lotti `creatures-evoc-texts/e01…e10` finiscono in 2 chunk `creature-evoc-0/1.it`; il conto di tutti i chunk delle creature sale da 12 a 13, sempre sotto `maxEntries` 48 della cache del service worker |
| `docs/report/evocazioni-n5.md` | questo report |
| `docs/report/evocazioni-n5-elenco.md` | elenco generato delle 701 creature |
| `docs/lezioni/shell-comandi.md` | una riga: `git commit -F -` con la here-string in PowerShell |
| `src/data/i18n/creatures-summon.json` | (dopo l'approvazione) `names` +181, `qualifiers` +17, `strikes` +102 (compresi «Flame Of Justice» e «Hunk of Meat», uguali alle voci con le altre maiuscole): selettore delle evocazioni, archivio dei mostri del GM e schede delle creature mostrano i nomi italiani |
| `src/data/i18n/creatures-original.json` | (dopo l'approvazione) `names` +102, `traits` + `ghul`: nomi lasciati in originale per scelta, l'audit dei testi italiani non li segnala |
| `src/utils/traitLabel.ts` | (dopo l'approvazione) `TRAIT_IT`: inevitable = Inevitabile, wraithvine = Liana dei Wraith |
| `src/data/i18n/creatures-bestiary-texts/lotto-1.it.json`, `lotto-2.it.json` | (dopo l'approvazione) 4 testi già tradotti allineati ai nomi: «erinys» → «erinni» (Rope Snare), «cairn wight» → «wight dei tumuli» (Drain Life, Final Spite, Funereal Dirge), e in quei testi «tiro salvezza di» → «tiro salvezza su» |
| `docs/GLOSSARIO-IT.md` | (dopo l'approvazione) riga «Creature N5 (altre evocazioni)» dopo quella di N3 |
| `src/utils/creatureN5.test.ts` | (dopo l'approvazione) test nuovo: casi D, qualificatori, sigle, nomi in originale, Colpi con le due maiuscole, tratti |

Prima dell'approvazione nessun file letto dall'app cambiava; dopo, cambiano i nomi a schermo (vedi «Da ricontrollare nel browser»).

## 1. Perimetro

Creature che il selettore offre al rango 10 con almeno uno dei 15 incantesimi (comuni, senza varianti Debole/Élite, un nome per creatura con la Remaster preferita), tolte quelle di Evoca Animale e quelle dei due pacchetti dei Monster Core. Definizione unica: la funzione `inSet` di `extract-mc-texts.mjs`, che l'elenco e i lotti usano entrambi.

| Incantesimo | Creature nel selettore | di cui in N5 |
|---|---|---|
| Evoca Animale | 388 | 0 |
| Evoca Costrutto | 83 | 56 |
| Evoca Fata | 90 | 51 |
| Evoca Pianta o Fungo | 100 | 74 |
| Evoca Non Morto | 193 | 145 |
| Evoca Servitore Inferiore | 59 | 20 |
| Evoca Elementale | 161 | 106 |
| Evoca Celestiale | 44 | 15 |
| Evoca Drago | 211 | 137 |
| Evoca Entità | 81 | 43 |
| Evoca Demone | 130 | 75 |
| Evoca Gigante | 44 | 22 |
| Evoca Monitor | 33 | 9 |
| Evoca Anarca | 25 | 25 |
| Evoca Assioma | 43 | 43 |

Nomi italiani degli incantesimi come nell'app (`getContentNameIt('spell', …)`). Una creatura può stare sotto più incantesimi (diavoli: Evoca Demone ed Evoca Assioma). Le colonne non si sommano.

Fonti principali: Bestiary (92), Lost Omens Draconic Codex (88), Bestiary 2 (57), Rage of Elements (55), Book of the Dead (39), Bestiary 3 (34), Beginner Box (20), poi avventure e scenari della Society (da 1 a 14 creature l'uno). Evoca Anarca ed Evoca Assioma (incantesimi legacy) prendono solo creature legacy, perché richiedono i tratti `chaotic`/`lawful` che le creature Remaster non hanno. Una creatura legacy con lo stesso nome di una dei Monster Core ha già il nome italiano: non compare tra i mancanti.

**Differenze dal piano:**
- Testi: 1.455 contro 1.457. Due testi sono già entrati in un altro file, o in una regola, dopo la misura del piano.
- Nomi: il piano contava 370 nomi di creatura come «la funzione di resa restituisce l'inglese». Questa misura conta le chiavi (una voce «uguale» non manca) e separa nome base e qualificatori. Delle 701 creature, 383 hanno già nome base e qualificatori; 308 righe hanno il nome base mancante (283 nomi distinti) e 10 solo un qualificatore. N1-N3 nel frattempo hanno riempito le tabelle globali (tipi di drago: 0 mancanti, le 88 creature del Draconic Codex sono già coperte).

## 2. Lotti dei testi E1…E10

Comando: `npx vite-node scripts/extract-mc-texts.mjs -- --set evocazioni --min-level -1 --max-level 15 --first 1 --parts 10 --part N --expect-first <id>` (in un worktree nuovo prima `npm run generate:pf2e-data`; aggiungere `--dry` per le sole statistiche). Criterio identico ai lotti T: creature per livello, nome inglese e id; ogni testo va alla prima creatura che lo usa; fuori i testi già in un altro file `creatures-*-texts` e quelli resi da una regola (`actionTextFamilyIt`); taglio a confine di creatura.

| Lotto | File | Prima creatura (livello, id) | Ultima creatura (livello, id) | Creature | Testi | Caratteri | Comando (`N`, `--expect-first`) |
|---|---|---|---|---|---|---|---|
| E1 | `e01.it.json` | Arghun the Annihilator (-1, `arghun-the-annihilator`) | Blarghest (2, `blarghest`) | 112 | 172 | 46.196 | `--part 1 --expect-first arghun-the-annihilator` |
| E2 | `e02.it.json` | Bloodlash Bush (2, `bloodlash-bush`) | Dryad (1-16) (3, `dryad-1-16`) | 85 | 144 | 45.535 | `--part 2 --expect-first bloodlash-bush` |
| E3 | `e03.it.json` | Eerie Skeletal Giant (3, `eerie-skeletal-giant`) | Shadow of Sezruth (4, `shadow-of-sezruth`) | 76 | 148 | 45.585 | `--part 3 --expect-first eerie-skeletal-giant` |
| E4 | `e04.it.json` | Skeletal Gladiator (4, `skeletal-gladiator`) | Bralani (6, `bralani`) | 70 | 139 | 46.008 | `--part 4 --expect-first skeletal-gladiator` |
| E5 | `e05.it.json` | Carved Beast (6, `carved-beast`) | The Elite Appraiser (7, `the-elite-appraiser`) | 72 | 142 | 46.160 | `--part 5 --expect-first carved-beast` |
| E6 | `e06.it.json` | Theletos (7, `theletos-pathfinder-bestiary-2`) | Ghost Monk (9, `ghost-monk`) | 66 | 147 | 45.295 | `--part 6 --expect-first theletos-pathfinder-bestiary-2` |
| E7 | `e07.it.json` | Honor Guard (9, `honor-guard`) | Sootsoldiers (10, `sootsoldiers`) | 61 | 141 | 45.206 | `--part 7 --expect-first honor-guard` |
| E8 | `e08.it.json` | Sootsoldiers (The Radiant Host) (10, `sootsoldiers-the-radiant-host`) | Llorona (12, `llorona`) | 62 | 146 | 47.173 | `--part 8 --expect-first sootsoldiers-the-radiant-host` |
| E9 | `e09.it.json` | Mocking Dragon (Adult, Spellcaster) (12, `mocking-dragon-adult-spellcaster`) | Agent of Taraksun (14, `agent-of-taraksun`) | 46 | 129 | 44.109 | `--part 9 --expect-first mocking-dragon-adult-spellcaster` |
| E10 | `e10.it.json` | Angoyang (14, `angoyang`) | Vizier Dragon (Adult) (15, `vizier-dragon-adult`) | 51 | 147 | 45.678 | `--part 10 --expect-first angoyang` |
| **Totale** | | | | **701** | **1.455** | **456.945** | |

**Rimisura dopo la scrittura dei nomi (2026-12-04):** `--dry` delle parti 1-10, ognuna con il suo `--expect-first`: tutte passano, confini, creature, testi e caratteri identici alla tabella. Lo script conta i nomi di capacità senza resa per lotto: 1 in e01, 1 in e03, 1 in e07 (3 in tutto, contro 2 nomi distinti misurati sull'insieme: uno dei due compare in due lotti; quale dei due non l'ho verificato).

Nomi di capacità senza resa in tutto l'insieme: 2 (Berserk, Gestalt). Vanno nei `names` del lotto che li porta, come per i lotti T (Gestalt anche qualificatore, famiglia A sotto).

**Avvertenze per chi estrae:**
- **Rilanciare `--dry` dopo che i nomi N5 sono scritti.** Una regola delle famiglie (testo che finisce col nome della capacità) passa da `abilityNameIt`; anche altri lotti nuovi in `creatures-*-texts` tolgono testi. I confini possono spostarsi: `--expect-first` ferma lo script se il lotto non inizia più dalla creatura della tabella. Allora va aggiornata questa tabella, non forzato il comando.
- Base della misura: `6dfdbe95f`, con i dati generati del worktree (`npm run generate:pf2e-data`).
- I file `eNN.it.json` non sono nel branch: li scrive la sessione che traduce, come per T1-T15. Un `e01` di prova (172 voci, `it` vuoti) è passato dalle guardie mirate e dai test delle chiavi orfane, poi è stato tolto. Con tutti gli `it` vuoti quei test controllano poco (formato e chiavi del file, non le traduzioni). Che una traduzione della cartella nuova arrivi a schermo lo garantisce il codice: `loadSummonTexts` e `loadSummonNames` (`summonTexts.ts`) caricano ogni file del glob `creatures-*-texts/*.it.json` di `creatureTextLoaders.ts`, senza elenchi di cartelle.

## 3. Nomi (approvati dall'utente il 2026-12-04 con le opzioni consigliate; scritti)

Misura sul codice vero, script di sola lettura nello scratchpad (`n5names.ts`, `n5reuse.cjs`): un nome base manca se non è una chiave di `names` di `creatures-summon.json`, non è un drago con tipo noto e non sta in `creatures-original.json`. Un qualificatore manca se non è in `qualifiers` e non è una sigla di fonte. Un Colpo manca se non è in `strikes`, non è un oggetto di `equipment.it.json` e non è in originale. Un tratto manca se non ha resa in `TRAIT_IT`, nelle chiavi `traits.*` né in originale.

Legenda della colonna «Tipo»: **nome** (`names`), **qualificatore** (`qualifiers`, tabella globale: vale anche per altre creature con lo stesso gruppo tra parentesi), **Colpo** (`strikes`, globale), **tratto** (`TRAIT_IT` o `creatures-original.json`). Nelle note, «testi» = il nome compare così nei testi già tradotti (letti a mano, `creatures-*-texts` e descrizioni); «dati» = composto da nomi già in tabella o in `equipment.it.json`, `translations.ts`, glossario; «in originale» = voce in `creatures-original.json`.

Regole seguite (decise in N1-N3): ruolo prima e stirpe come aggettivo («Soldato Munsahir», N2 D1); daemon, demoni e diavoli col nome proprio restano in originale (come Astradaemon, Leukodaemon, Vordine, Levaloch); Graveknight = «Cavaliere Tombale», Wight e Wraith restano; Pixie = «Folletto»; Lampad = «Lampade» (N3 D9); Elder = «Anziano»; Stalker = «Inseguitore»; rune come negli oggetti (Flaming = Infuocata, Frost = Gelida, Holy = Sacra, Frost (Greater) = «Gelida (Superiore)»).

### Casi dubbi (con l'opzione consigliata)

| # | Questione | Consiglio | Alternativa |
|---|---|---|---|
| D1 | **Erinys** (2 righe: Erinys, Summoning Chamber Erinys). L'oggetto è «Veste dell'Erinni»; nel bestiario 2 voci scrivono «erinni», 1 voce «erinys» | «Erinni», «Erinni della Camera d'Evocazione»; allineare la voce con «erinys» in `creatures-bestiary-texts/lotto-1.it.json` | in originale «Erinys» e allineare le altre 2 voci e la veste |
| D2 | **Cairn Wight** (PFS 1-20). 3 voci del bestiario (lotti 1 e 2) scrivono «il cairn wight» | «Wight dei Tumuli» (Wight resta, come «Wraith della Guerra») e le 3 voci allineate | in originale «Cairn Wight», nessuna sostituzione |
| D3 | **Lurker**: Web Lurker (2 righe), Lurker In Light, Travel Worn Lurker In Light. Il glossario ha già «Veleno di Web Lurker»; i testi (bestiario, lotto 2) scrivono «il lurker in light» | in originale «Web Lurker» e «Lurker in Light»; «Lurker in Light Logorato dal Viaggio» | «Insidiatore delle Ragnatele», «Insidiatore della Luce», e allineare il veleno nel glossario e la voce dei testi |
| D4 | **Raja Rakshasa** (+ Exhausted, Weary). I testi (bestiario, lotto 2) scrivono «il rakshasa raja»; Raja-Krodha è in originale | «Rakshasa Raja», «Rakshasa Raja Esausto», «Rakshasa Raja Stanco» (ordine dei testi) | «Raja Rakshasa» in originale, e allineare la voce dei testi |
| D5 | **Wraithvine** (Wraithvine, Wraithvine Offshoot e il tratto `wraithvine`) | «Liana dei Wraith», «Germoglio di Liana dei Wraith», tratto «Liana dei Wraith» | nome e tratto in originale |
| D6 | **Gibbering Mouther** | «Bocca Farfugliante» | in originale |
| D7 | **Comozant Wyrd** (elementale; *comozant* = fuoco di Sant'Elmo; «Witchwyrd» è in originale) | «Wyrd di Sant'Elmo» | in originale «Comozant Wyrd» |
| D8 | **Tormented** (6 righe, Book of the Dead). Il nome base è nei testi («il tormentato»); i qualificatori sono il tipo di tortura | nomi: «Tormentato (Rogo)», «(Schiacciamento)», «(Slogatura)», «(Annegamento)», «(Impalamento)», «(Inedia)» | aggettivi: «(Bruciato)», «(Schiacciato)», «(Slogato)», «(Annegato)», «(Impalato)», «(Affamato)» |
| D9 | **Vrykolakas Master / Spawn** | «Signore Vrykolakas», «Progenie Vrykolakas» (come «Progenie d'Ombra») | «Vrykolakas Signore», «Vrykolakas Progenie» |
| D10 | **Grimstalker** (2 righe; folletto; parola unica) | in originale | «Inseguitore Torvo» (Stalker = Inseguitore, N2) |
| D11 | **Skymetal Striker** (le descrizioni degli oggetti scrivono «lo skymetal») | «Colpitore di Skymetal» | «Colpitore di Metallo Celeste» |
| D12 | **Colpi che andrebbero su un nome già preso**: Spectral Hand («Mano Spettrale» è Ghostly Hand); Hot Oil e Scalding Oil; Pinion («Ala» è Wing) | Spectral Hand = «Mano Fantasma»; Hot Oil = «Olio Bollente», Scalding Oil = «Olio Ustionante»; Pinion = «Remigante» | Spectral Hand = «Mano Spettrale» con una voce in whitelist dei doppioni; Pinion = «Penna Remigante» |
| D13 | **Nail** (Skinskitter; nel bestiario anche Hellcrown, il cui elmo è irto di chiodi) e **Spar** (solo Timber Titan) | Nail = «Chiodo» (la tabella dei Colpi è globale e per Hellcrown è certo); Spar = «Pennone» (asta della nave) | Nail = «Unghia»; Spar = «Trave» |
| D14 | **Blood Elegecide (Doom Demon)**: «Elegecide» è il nome del demone | «Elegecide di Sangue» (il qualificatore «Demone della Rovina» c'è già) | in originale «Blood Elegecide» |
| D15 | **Arboreal Sapstriker** (gli Arboreal sono già «Arboreo»: Reggente Arboreo, Virgulto Arboreo) | «Percuotilinfa Arboreo» | «Sapstriker Arboreo» |
| D16 | **Sigle di fonte tra parentesi**: AoE, B5, One-Shot #4, Quest 20, Quest 22, SoT (8 righe) | nessuna voce: restano come BB e PFS 1-20 (`creatureNameIt` lascia il gruppo com'è) | aggiungerle a `qualifiers` con lo stesso valore |

### A. Qualificatori (17, `qualifiers`)

| Inglese | Proposta | Alternativa | Tipo | Nota |
|---|---|---|---|---|
| Burning | Rogo | Bruciato | qualificatore | D8 |
| Crushing | Schiacciamento | Schiacciato | qualificatore | D8 |
| Dislocation | Slogatura | Slogato | qualificatore | D8 |
| Drowning | Annegamento | Annegato | qualificatore | D8 |
| Impalement | Impalamento | Impalato | qualificatore | D8 |
| Starvation | Inedia | Affamato | qualificatore | D8 |
| Crypt | Cripta | — | qualificatore | Wizard Sponge (…): «Spugna del Mago (Cripta)» |
| Fey Domain | Dominio Fatato | — | qualificatore | come «Segugio da Tavola Fatato» |
| Fiendish Temple | Tempio Immondo | — | qualificatore | Fiend = «Immondo» (qualificatore già in tabella) |
| Toxic Lair | Tana Tossica | — | qualificatore |  |
| Underwater | Subacquea | — | qualificatore | femminile, per la Spugna |
| Gestalt | Gestalt | — | qualificatore | uguale; Lantern Archon (Gestalt). Anche il nome di capacità Gestalt resta così |
| Stone | Pietra | — | qualificatore | Kasesh (Stone) |
| Sky King's Tomb | Tomba del Re del Cielo | — | qualificatore | Soulbound Doll (…) |
| The Radiant Host | La Schiera Radiosa | in originale | qualificatore | Sootsoldiers (…) |
| Umbra | Umbra | — | qualificatore | uguale; Graveknight (Umbra) |
| Leadroar | Leadroar | — | qualificatore | uguale (nome proprio); Cinder Rat (Leadroar) |

### B. Nomi in originale (102)

Nomi propri o nomi di mostri senza una resa italiana, come i daemon, i demoni e i diavoli già in `creatures-original.json`: voce in `creatures-original.json`, nessuna traduzione. Alternativa per tutti: nessuna (dove c'è un'alternativa sensata il nome è tra i casi dubbi o nella tabella C). «testi» = i testi già tradotti lo scrivono così.

| Inglese | Tipo | Nota |
|---|---|---|
| Algea, Angoyang, Athach, Azvalvigander, Barcumbuk, Basidirond, Baykok, Bebilith, Beiran, Binumir | nome | |
| Blarghest, Demom, Nosferotter | nome | giochi di parole del bestiario del 1° aprile |
| Babau | nome | la parola italiana è la stessa |
| Barbazu, Bhuta, Drakauthix, Gennayn, Glabrezu, Lacedon, Nuglub, Yeongno | nome | testi |
| Brochmaw, Brughadatch, Calathgar, Caliddo Haruvex, Ceustodaemon, Cilios, Counteflora, Cratonys, Crucidaemon, Cullitox | nome | |
| Dandasuka, Derghodaemon, Destrachan, Doblagub, Dretch, Eloko, Gahlepod, Galvo, Geist, Gelugon | nome | |
| Ghaele, Ghonhatine, Ghul, Glurorchaes, Grick, Grimstalker, Hamatula, Hegessik, Hezrou, Ijhyeojin | nome | Ghul: anche il tratto (E); Grimstalker: D10 |
| Invidiak, Japalisura, Joseung Saja, K'nonna, Kalavakus, Kanker, Karina, Karkadann, Kasesh, Kinzaruk | nome | |
| Kishi, Kolyarut, Ledalusca, Llorona, Manananggal, Marut, Melomach, Mohrg, Munagola, Nabasu | nome | |
| Nalfeshnee, Namorrodor, Necrophidius, Nikaramsa, Ohancanu, Onidoshi, Osyluth, Peluda, Peri, Piscodaemon | nome | |
| Quoppopak, Rakkatak, Siora Fallowglade, Ssalarn, Tantriog, Tendriculos, Trailgaunt, Urthagul, Uthul, Valgomorus | nome | |
| Vargouille, Veldenar, Vrock, Walcofinde, Yagrekash, Zelekhut, Zivzeb, Zuhra Shuyookh | nome | |
| Web Lurker, Lurker In Light | nome | D3 |

Nei nomi composti della tabella C il nome proprio resta com'è e si traduce solo il resto (per esempio «Ohancanu Coperto d'Api», «Barbazu della Forgia Infernale»).

### C. Nomi tradotti (181)

| Inglese | Proposta | Alternativa | Tipo | Nota |
|---|---|---|---|---|
| Abandoned Zealot | Fanatico Abbandonato | Zelota Abbandonato | nome | non morto |
| Abysium Horror | Orrore di Abisio | — | nome | dati: «Frammento di Abisio» |
| Adolescent Kirin | Kirin Adolescente | — | nome | dati: «Campanella dell'Eco del Kirin» |
| Aeon Stone Swarm | Sciame di Pietre dell'Eone | — | nome | dati: «Pietra dell'Eone (…)» |
| Afflicted Irnakurse | Irnakurse Afflitto | — | nome | Irnakurse in originale |
| Agent of Taraksun | Agente di Taraksun | — | nome |  |
| Anatomical Model | Modello Anatomico | — | nome | testi; 2 righe (1-2, 3-4) |
| Ancestor Statue | Statua dell'Antenato | Statua Ancestrale | nome |  |
| Arboreal Sapstriker | Percuotilinfa Arboreo | Sapstriker Arboreo | nome | D15 |
| Arskuva the Gnasher | Arskuva il Digrignatore | in originale | nome |  |
| Ashen Guardian | Guardiano Cinereo | Guardiano di Cenere | nome |  |
| Asp of Grief | Aspide del Dolore | — | nome |  |
| Avalanche Legion | Legione della Valanga | — | nome | elementale |
| Bee Covered Ohancanu | Ohancanu Coperto d'Api | — | nome |  |
| Big Katsu | Grande Katsu | in originale | nome |  |
| Blood Elegecide | Elegecide di Sangue | in originale | nome | D14 |
| Blustering Gale | Burrasca Impetuosa | — | nome | elementale |
| Bog Mummy | Mummia di Palude | — | nome | testi |
| Boiling Spring | Sorgente Bollente | — | nome | elementale |
| Bone Croupier | Croupier d'Ossa | — | nome |  |
| Broken Centurion | Centurione Spezzato | — | nome |  |
| Cairn Wight | Wight dei Tumuli | in originale | nome | D2 |
| Captured Dezullon | Dezullon Catturato | — | nome | Dezullon in originale |
| Carved Beast | Bestia Intagliata | — | nome |  |
| Clacking Sea Skull Swarm | Sciame di Teschi Marini Schioccanti | — | nome |  |
| Clacking Skull Swarm | Sciame di Teschi Schioccanti | — | nome |  |
| Cobbleswarm | Sciame di Ciottoli | — | nome | testi; 3 righe (con AoE, B5) |
| Coldmire Pond | Stagno del Pantano Gelido | in originale | nome | elementale |
| Combusted | Combusto | — | nome | non morto |
| Comozant Wyrd | Wyrd di Sant'Elmo | in originale | nome | D7 |
| Corpseroot | Radice Cadaverica | — | nome |  |
| Crystal Strider | Camminatore di Cristallo | — | nome |  |
| Cultist Troop | Truppa di Cultisti | — | nome | come «Truppa di Barcollanti» |
| Cursed King | Re Maledetto | — | nome |  |
| Damned Vescavor Swarm | Sciame di Vescavor Dannati | — | nome | come «Sciame di Vescavor» |
| Deathless Acolyte Of Urgathoa | Accolito Immortale di Urgathoa | — | nome | Deathless = «Immortale» («Servitore Immortale») |
| Deep End Sarglagon | Sarglagon del Fondale | — | nome | Sarglagon in originale |
| Demonic Muckrager | Muckrager Demoniaco | in originale | nome | come «Drake di Fiume Demoniaco» |
| Dezullon Thicket | Boscaglia di Dezullon | — | nome |  |
| Dismemberment Table | Tavolo da Smembramento | — | nome |  |
| Draugr Captain | Capitano Draugr | — | nome | Draugr in originale; come «Capitano Scheletro» |
| Dread Wraith | Wraith del Terrore | — | nome | come «Wraith della Guerra» |
| Drill Field Barbazu | Barbazu della Piazza d'Armi | — | nome |  |
| Dune Candle | Candela delle Dune | — | nome |  |
| Elder Outcrop | Affioramento Anziano | — | nome | Elder = «Anziano» |
| Enraged Bun the Black | Bun il Nero Infuriato | — | nome |  |
| Erinys | Erinni | in originale | nome | D1 |
| Exhausted Raja Rakshasa | Rakshasa Raja Esausto | — | nome | D4 |
| Familiar Shadow | Ombra Famiglio | — | nome |  |
| Fiddling Bones | Ossa Violiniste | — | nome |  |
| Flames of Taargick | Fiamme di Taargick | — | nome |  |
| Fleshforged Conformer | Conformatore Forgiato nella Carne | Conformatore Fleshforged | nome |  |
| Floodslain Mage | Mago Ucciso dall'Inondazione | — | nome | come «Ghoul dell'Inondazione» |
| Gallowdead | Morto della Forca | in originale | nome |  |
| Ghost Of Diggen Thrune | Fantasma di Diggen Thrune | — | nome | 2 righe |
| Gibbering Mouther | Bocca Farfugliante | in originale | nome | D6 |
| Glass Sentry | Sentinella di Vetro | — | nome | come «Sentinella di Sabbia» |
| Gluttondark Babau | Babau di Gluttondark | — | nome | Gluttondark è un luogo |
| Groetan Candle | Candela di Groetus | — | nome |  |
| Guardian of the Faithful | Guardiano dei Fedeli | — | nome |  |
| Harvest Regiment | Reggimento del Raccolto | — | nome |  |
| Hatched Shemhazian | Shemhazian Schiuso | — | nome | Shemhazian in originale |
| Hellforge Barbazu | Barbazu della Forgia Infernale | — | nome |  |
| Hellwasp Swarm | Sciame di Vespe Infernali | — | nome |  |
| Hidden Current | Corrente Nascosta | — | nome |  |
| Hollow Serpent | Serpente Cavo | — | nome |  |
| Honor Guard | Guardia d'Onore | — | nome |  |
| Inhabited Statue | Statua Abitata | — | nome |  |
| Injured Weak Otyugh | Otyugh Debole Ferito | — | nome | Otyugh uguale; weak = «Debole» |
| Iruxi Ossature | Ossatura Iruxi | — | nome |  |
| Lamp Blighter | Guastalampade | Flagello delle Lampade | nome |  |
| Lawn Crawfish | Gambero da Prato | — | nome |  |
| Leather Cap | Cappello di Cuoio | — | nome | fungo: il cappello |
| Leukodaemon Plague | Piaga di Leukodaemon | — | nome | Leukodaemon in originale |
| Lie-Master | Maestro di Menzogne | — | nome |  |
| Mechanical Carny | Imbonitore Meccanico | — | nome |  |
| Mercurial | Mercuriale | — | nome | elementale |
| Minister Of Tumult | Ministro del Tumulto | — | nome |  |
| Molted Reefclaw | Reefclaw in Muta | — | nome | Reefclaw in originale |
| Muckish Creep | Strisciante Fangoso | — | nome | come «Strisciante di Fumo» |
| Mudwretch | Miserabile di Fango | in originale | nome |  |
| Munsahir Gatecrasher | Sfondaporte Munsahir | — | nome | ruolo prima |
| Munsahir Trooper | Soldato Munsahir | — | nome | ruolo prima |
| Nanoshard Swarm | Sciame di Nanoschegge | — | nome |  |
| Nashaxian The Angered | Nashaxian l'Adirato | — | nome |  |
| Nashaxian The Bored | Nashaxian l'Annoiato | — | nome |  |
| Nightmarchers | Marciatori Notturni | — | nome |  |
| Nursery Crawler | Strisciante del Vivaio | — | nome |  |
| Ogre Slug | Limaccia Ogre | — | nome | Ogre uguale; Giant Slug = «Limaccia Gigante» |
| Operatic Emissary | Emissario Operistico | — | nome |  |
| Oregorger | Divoraminerali | — | nome |  |
| Pageant Troupe | Compagnia del Corteo | — | nome |  |
| Painted Stag | Cervo Dipinto | — | nome |  |
| Palace Guard | Guardia di Palazzo | — | nome |  |
| Pathfinder Sentinel | Sentinella Pathfinder | — | nome |  |
| Pelegox Cube | Cubo Pelegox | — | nome |  |
| Phytohydra | Fitoidra | — | nome |  |
| Picture-in-Clouds | Figura-tra-le-Nuvole | — | nome |  |
| Poisoning Room Specter | Spettro della Stanza dei Veleni | — | nome | Specter = «Spettro» |
| Priest Of Kabriri | Sacerdote di Kabriri | — | nome |  |
| Princess Sunset | Principessa Tramonto | — | nome |  |
| Prospecti Statue | Statua di Prospecti | — | nome |  |
| Provincial Jiang-shi | Jiang-shi Provinciale | — | nome | dati: «Campana Jiang-Shi» |
| Quarry Construct | Costrutto della Cava | — | nome |  |
| Quartz-Spawned Shadow | Ombra Generata dal Quarzo | — | nome |  |
| Quickiron Plasm | Plasma di Ferrovivo | Plasma di Quickiron | nome |  |
| Raja Rakshasa | Rakshasa Raja | — | nome | D4 |
| Raw Nerve | Nervo Scoperto | — | nome |  |
| Recently Slain Rat Swarm | Sciame di Ratti Appena Uccisi | — | nome |  |
| Reefclaw Spawn | Progenie di Reefclaw | — | nome |  |
| Rust Scarab | Scarabeo della Ruggine | — | nome | come «Mostro della Ruggine» |
| Saltborn Stalkers | Inseguitori Nati dal Sale | — | nome |  |
| Scalescribe | Scrivano di Scaglie | in originale | nome |  |
| Shadebound Pixie Guard | Guardia Folletto Vincolata all'Ombra | — | nome | Pixie = «Folletto» |
| Shadefield Spirit | Spirito del Campo d'Ombra | — | nome |  |
| Shadow of Sezruth | Ombra di Sezruth | — | nome |  |
| Shard-Empowered Levaloch | Levaloch Potenziato dai Frammenti | — | nome |  |
| Shard-Empowered Vordine | Vordine Potenziato dai Frammenti | — | nome |  |
| Shraen Graveknight | Cavaliere Tombale di Shraen | — | nome |  |
| Shredskin | Strappapelle | — | nome |  |
| Shriveled Leaf of Talhindir | Foglia Raggrinzita di Talhindir | — | nome | «Foglia Avvizzita di Talhindir» è già Withered Leaf of Talhindir |
| Sickened Doprillu | Doprillu Nauseato | — | nome | condizione Nauseato |
| Silent Stalker | Inseguitore Silenzioso | — | nome |  |
| Sinswarm | Sciame del Peccato | — | nome |  |
| Skinskitter | Corripelle | — | nome |  |
| Skinslough | Mutapelle | — | nome |  |
| Skrik Nettle | Ortica Skrik | — | nome |  |
| Skymetal Striker | Colpitore di Skymetal | Colpitore di Metallo Celeste | nome | D11 |
| Snapdrake | Drake Schioccante | — | nome |  |
| Solar Crow | Corvo Solare | — | nome |  |
| Sootsoldiers | Soldati di Fuliggine | — | nome | 2 righe |
| Soulbound Ruin | Rovina Vincolata all'Anima | — | nome | come «Bambola Vincolata all'Anima» |
| Spellvoid | Vuoto Magico | — | nome |  |
| Spirit Guardian Statue | Statua del Guardiano Spirituale | — | nome |  |
| Sporeborn Skull | Teschio Nato dalle Spore | — | nome |  |
| Squirming Swill | Brodaglia Contorta | — | nome |  |
| Statue of Alaznist | Statua di Alaznist | — | nome |  |
| Statue Of Set | Statua di Set | — | nome |  |
| Stinkweed Shambler | Shambler d'Erba Fetida | — | nome | Shambler uguale |
| Stone Giant Monk | Monaco Gigante di Pietra | — | nome |  |
| Storm Lord | Signore della Tempesta | — | nome | dati: l'incantesimo omonimo |
| Storm Snake | Serpente della Tempesta | — | nome |  |
| Summoning Chamber Erinys | Erinni della Camera d'Evocazione | — | nome | D1 |
| Taiga Yai | Yai della Taiga | — | nome |  |
| Tanglebriar Bhuta | Bhuta di Tanglebriar | — | nome | Tanglebriar è un luogo |
| Taunting Skull | Teschio Schernitore | — | nome |  |
| Terra-Cotta Garrison | Guarnigione di Terracotta | — | nome |  |
| Terra-cotta Soldier | Soldato di Terracotta | — | nome |  |
| The Elite Appraiser | Il Perito d'Élite | — | nome | elite = «Élite» |
| The Upset Warden | Il Guardiano Turbato | — | nome | 2 righe |
| The Warden | Il Guardiano | — | nome | 2 righe |
| Thorned Cocoon | Bozzolo Spinato | — | nome | 2 righe |
| Tidal Master | Signore delle Maree | — | nome |  |
| Timber Titan | Titano di Legname | — | nome |  |
| Timberweb | Ragnatela di Legname | — | nome |  |
| Tormented | Tormentato | — | nome | testi; D8 |
| Torture Chamber Barbazu | Barbazu della Camera di Tortura | — | nome |  |
| Travel Worn Lurker In Light | Lurker In Light Logorato dal Viaggio (grafia della base, decisione del coordinatore 2026-12-04) | Insidiatore della Luce Logorato dal Viaggio | nome | D3 |
| Twins of Rowan | Gemelli di Sorbo | — | nome |  |
| Ulfen Ghost Pirate Captain | Capitano Pirata Fantasma Ulfen | — | nome | come «Capitano Pirata Fantasma» |
| Ulizmila's Cauldron | Calderone di Ulizmila | — | nome |  |
| Usher | Usciere | — | nome |  |
| Valkyrie of Gorum | Valchiria di Gorum | — | nome |  |
| Vampiric Mist | Nebbia Vampirica | — | nome |  |
| Vanth Guardian Flock | Stormo di Vanth Guardiani | — | nome | Vanth in originale; come «Stormo di Sterne» |
| Veiled Current | Corrente Velata | — | nome |  |
| Vekensvok's Lampad | Lampade di Vekensvok | — | nome | Lampad = «Lampade» |
| Vetalarana Emergent | Vetalarana Emergente | — | nome |  |
| Vordine Legion | Legione di Vordine | — | nome |  |
| Vrykolakas Master | Signore Vrykolakas | Vrykolakas Signore | nome | D9 |
| Vrykolakas Spawn | Progenie Vrykolakas | Vrykolakas Progenie | nome | D9 |
| Weary Raja Rakshasa | Rakshasa Raja Stanco | — | nome | D4 |
| Well-Fed Dandasuka | Dandasuka Ben Pasciuto | — | nome |  |
| Wight Battalion | Battaglione di Wight | — | nome |  |
| Will-o'-the-Deep | Fuoco Fatuo delle Profondità | — | nome | Will-o'-Wisp = «Fuoco Fatuo» |
| Withered | Avvizzito | — | nome |  |
| Withered Flame Drake | Drake di Fiamma Avvizzito | — | nome | come «Drake di Fiamma» |
| Wizard Sponge | Spugna del Mago | — | nome | testi; 6 righe con i qualificatori |
| Wraithvine | Liana dei Wraith | in originale | nome | D5 |
| Wraithvine Offshoot | Germoglio di Liana dei Wraith | in originale | nome | D5 |
| Yeth Hound | Segugio Yeth | — | nome | come «Segugio Infernale» |

### D. Colpi (102, `strikes`)

| Inglese | Proposta | Alternativa | Tipo | Nota |
|---|---|---|---|---|
| +1 Staff of Striking | Bastone +1 del Colpo Potente | — | Colpo | Striking = «Colpo Potente» |
| Acid Missile | Proiettile Acido | — | Colpo |  |
| Adamantine Bite | Morso d'Adamantio | — | Colpo | come «Fauci d'Adamantio» |
| Antenna | Antenna | — | Colpo | uguale; Rust Monster |
| Armored Fist | Pugno Corazzato | — | Colpo |  |
| Barb | Uncino | — | Colpo | Barbed = «Uncinato» |
| Blistering Fist | Pugno Ustionante | — | Colpo |  |
| Blood Splatter | Schizzo di Sangue | — | Colpo |  |
| Burning Jaws | Fauci Ardenti | — | Colpo |  |
| Burning Wings | Ali Ardenti | — | Colpo |  |
| Cannon | Cannone | — | Colpo |  |
| Chained Dagger | Pugnale Incatenato | — | Colpo |  |
| Chin Blade | Lama del Mento | — | Colpo | testi |
| Clammy Pseudopod | Pseudopodo Viscido | — | Colpo |  |
| Column | Colonna | — | Colpo |  |
| Dissonant Chord | Accordo Dissonante | — | Colpo |  |
| Dulled Blade | Lama Smussata | — | Colpo |  |
| Earthen Shard | Scheggia di Terra | — | Colpo | come «Pugno di Terra» |
| Edifice | Edificio | — | Colpo |  |
| Eel Dart | Dardo d'Anguilla | — | Colpo |  |
| Eel Jaws | Fauci d'Anguilla | — | Colpo |  |
| Fanged-Maw Finger | Dito dalle Fauci Zannute | — | Colpo |  |
| Fiddlestick | Archetto | — | Colpo |  |
| Fiery Hand | Mano Infuocata | — | Colpo |  |
| Flame Of Justice | Fiamma della Giustizia | — | Colpo | testi; in tabella c'è già «Flame of Justice» con la stessa resa: la ricerca dei Colpi distingue le maiuscole |
| Flaming Bastard Sword | Spada Bastarda Infuocata | — | Colpo | dati |
| Flaming Composite Longbow | Arco Lungo Composito Infuocato | — | Colpo | dati |
| Flaming Greataxe | Ascia Bipenne Infuocata | — | Colpo | dati |
| Flaming Hellforged Glaive | Glaive Infernale Infuocata | — | Colpo | vedi Hellforged Glaive |
| Flaming Light Hammer | Martello Leggero Infuocato | — | Colpo | dati |
| Flaming Longsword | Spada Lunga Infuocata | — | Colpo | dati |
| Flaming Warhammer | Martello da Guerra Infuocato | — | Colpo | dati |
| Flare | Bagliore | — | Colpo |  |
| Flytrap Hand | Mano di Dionea | — | Colpo | Flytrap = «Dionea» |
| Flytrap Mouth | Bocca di Dionea | — | Colpo |  |
| Fountain Pen | Penna Stilografica | — | Colpo |  |
| Frost Greataxe | Ascia Bipenne Gelida | — | Colpo | dati |
| Frost Longspear | Lancia Lunga Gelida | — | Colpo | dati |
| Gaff Hook | Raffio | Gancio da Pesca | Colpo |  |
| Ghostly Cutlass | Sciabola d'Abbordaggio Spettrale | — | Colpo | Ghostly = «Spettrale» |
| Ghostly Fist | Pugno Spettrale | — | Colpo |  |
| Ghostly Hand Crossbow | Balestra a Mano Spettrale | — | Colpo |  |
| Gnarled Branch | Ramo Nodoso | — | Colpo |  |
| Greater Frost Hand Crossbow | Balestra a Mano Gelida Superiore | — | Colpo | «Gelida (Superiore)» |
| Greater Frost Main-Gauche | Main-Gauche Gelida Superiore | — | Colpo |  |
| Greater Frost Rapier | Fioretto Gelido Superiore | — | Colpo |  |
| Hammer Gauntlet | Guanto a Martello | — | Colpo |  |
| Hand of Despair | Mano della Disperazione | — | Colpo |  |
| Heat Wave | Ondata di Calore | — | Colpo |  |
| Heated Light Mace | Mazza Leggera Arroventata | — | Colpo |  |
| Hellforged Glaive | Glaive Infernale | — | Colpo |  |
| Holy Greatsword | Spadone Sacro | — | Colpo | dati |
| Holy Mace | Mazza Sacra | — | Colpo | dati |
| Holy Striking Spear | Lancia Sacra del Colpo Potente | — | Colpo |  |
| Hot Oil | Olio Bollente | — | Colpo | D12 |
| Hunk of Meat | Pezzo di Carne | — | Colpo | testi; come Flame Of Justice: in tabella c'è «Hunk Of Meat» |
| Hurled Barb | Uncino Scagliato | — | Colpo | come «Detriti Scagliati» |
| Hurled Metal Object | Oggetto di Metallo Scagliato | — | Colpo |  |
| Inubrix Fangs | Zanne d'Inubrix | — | Colpo | dati |
| Jolt | Scarica | — | Colpo | «Scossa» è già Shock |
| Launched Aeon Stone | Pietra dell'Eone Lanciata | — | Colpo |  |
| Lid | Coperchio | — | Colpo |  |
| Misty Tendril | Tentacolo di Nebbia | — | Colpo |  |
| Morpheme Glyph | Glifo Morfemico | — | Colpo |  |
| Mote of Light | Granello di Luce | — | Colpo |  |
| Mud Ball | Palla di Fango | — | Colpo |  |
| Nail | Chiodo | Unghia | Colpo | D13 |
| Nerve Ending | Terminazione Nervosa | — | Colpo |  |
| Nuts | Noci | — | Colpo |  |
| Orichalcum Fangs | Zanne d'Oricalco | — | Colpo | dati |
| Pinion | Remigante | Penna Remigante | Colpo | D12 |
| Poisoned Dart | Dardo Avvelenato | — | Colpo |  |
| Radioactive Shrapnel | Schegge Radioattive | — | Colpo |  |
| Razor's Edge | Filo del Rasoio | — | Colpo |  |
| Refuse | Rifiuti | — | Colpo |  |
| Scalding Oil | Olio Ustionante | — | Colpo | D12 |
| Scythe Branch | Ramo Falce | — | Colpo |  |
| Seaweed Strand | Filamento d'Alga | — | Colpo |  |
| Skewer | Spiedo | — | Colpo |  |
| Skin Net | Rete di Pelle | — | Colpo |  |
| Spar | Pennone | Trave | Colpo | D13 |
| Spectral Hand | Mano Fantasma | — | Colpo | D12 |
| Spikes | Spuntoni | — | Colpo | «Aculei» è già Quills |
| Spitball | Pallottola di Sputo | — | Colpo |  |
| Spring-loaded Fist | Pugno a Molla | — | Colpo |  |
| Stamping Foot | Piede Pestante | — | Colpo |  |
| Static Fold | Piega Statica | — | Colpo |  |
| Static Scream | Urlo Statico | — | Colpo |  |
| Stern Look | Sguardo Severo | — | Colpo |  |
| Strap | Cinghia | — | Colpo |  |
| Sunfire Beam | Raggio di Fuoco Solare | — | Colpo | come «Raggio di Sole» |
| Swarm Spit | Sputo di Sciame | — | Colpo |  |
| Tail Scythe | Falce della Coda | — | Colpo | come «Artiglio della Coda» |
| Tail Spike | Spuntone della Coda | — | Colpo |  |
| Thoughtbarb | Uncino del Pensiero | — | Colpo |  |
| Throw Rock and/or Skull | Lanciare Roccia e/o Teschio | — | Colpo |  |
| Tuskblade | Lama a Zanna | — | Colpo |  |
| Unarmed Attack | Attacco Senz'Armi | — | Colpo |  |
| Ventral Tube | Tubo Ventrale | — | Colpo |  |
| Vile Blowgun | Cerbottana Infame | — | Colpo | dati: «Cerbottana» |
| Vomit | Vomito | — | Colpo |  |
| Wooden Claw | Artiglio di Legno | — | Colpo |  |

### E. Tratti (3)

| Inglese | Proposta | Alternativa | Tipo | Nota |
|---|---|---|---|---|
| inevitable | Inevitabile | in originale | tratto | Kolyarut, Marut, Zelekhut (legacy) |
| ghul | in originale («Ghul») | — | tratto | come il nome |
| wraithvine | Liana dei Wraith | in originale | tratto | D5 |

## Riepilogo (approvato il 2026-12-04)

| Cosa | Voci |
|---|---|
| Nomi base | 283 (181 tradotti, 102 in originale; 308 righe di creatura) |
| Qualificatori | 17 (più 6 sigle di fonte che restano: D16) |
| Colpi | 102 |
| Tratti | 3 |
| Casi dubbi | 16 (D1-D16), decisi con l'opzione consigliata |
| Frasi allineate nei testi già tradotti | 1 (D1) + 3 (D2) |

Fatto dopo l'approvazione: vedi la sezione seguente.

### Dopo l'approvazione (2026-12-04)

- **Scrittura:** le righe JSON sono generate dalle tabelle A-E di questo report con uno script di sola lettura nello scratchpad (`n5gen.cjs`, stampa le righe), poi incollate con Edit in coda a `names` (dopo «Ghoul Crocodile»), `qualifiers` (dopo «Chaotic Evil»), `strikes` (dopo «Wind Gust») di `creatures-summon.json` e in coda a `names`/`traits` di `creatures-original.json`. JSON validi.
- **Rimisura** (`n5names.ts`): 0 basi, 0 Colpi, 0 tratti mancanti; restano solo le 6 sigle di fonte (D16: AoE, B5, One-Shot #4, Quest 20, Quest 22, SoT, 8 righe), che restano come sono per scelta.
- **Frasi allineate (D1, D2):** in `creatures-bestiary-texts/lotto-1.it.json` Drain Life («il wight dei tumuli» ×3, «tiro salvezza su Tempra CD 18»), Final Spite («Il wight dei tumuli» ×2), Rope Snare («Un'erinni», «dell'erinni»); in `lotto-2.it.json` Funereal Dirge («Il wight dei tumuli» ×2, «tiro salvezza su Volontà CD 21»). Dopo l'edit nessun campo `it` delle cartelle `creatures-*-texts` e `creatures-descriptions` contiene più «cairn wight» o «erinys» (scansione senza maiuscole); i quattro testi toccati non hanno più «salvezza di» né «base di». D4: «rakshasa raja» nei testi era già uguale a «Rakshasa Raja», nulla da cambiare.
- **Regola «su» dei tiri salvezza (utente 2026-12-04):** rispettata nei testi toccati e nel glossario. Nei testi italiani già presenti restano molte forme «tiro salvezza di Tempra/Riflessi/Volontà» e «base di Riflessi» (conteggio con grep su `src/data/i18n` e `src/i18n`: 273 in `spells.it.json`, 93 in `creatures-summon-texts/lotto-4`, 80 in `equipment.it.json`, decine in ogni file `creatures-mc-texts/tNN` e `creatures-bestiary-texts`). Non le ho toccate: sono fuori da questo lotto, che le avrebbe moltiplicate per file di altre sessioni. Serve un lotto apposta (vedi «Decisioni richieste»).
- **Glossario:** riga «Creature N5 (altre evocazioni)» dopo quella di N3, con le rese dei casi D, i qualificatori, le famiglie principali, i nomi in originale, i Colpi e i tratti.
- **Test:** `src/utils/creatureN5.test.ts` (7 test).

### Controlli dei nomi

Script di sola lettura `n5check.cjs` (scratchpad), che legge le tabelle di questo report:
- ogni nome base misurato (283) compare una volta sola, in B o in C; ogni Colpo misurato (102) una volta sola in D; nessuna voce in più;
- nessuna proposta coincide con una resa già presente in `names`, `strikes` o `qualifiers` di `creatures-summon.json`, né con un'altra proposta. Due proposte toccate dal controllo: Shriveled Leaf of Talhindir (era «Foglia Avvizzita», già usata da Withered Leaf of Talhindir, ora «Foglia Raggrinzita») e Jolt (era «Scossa», già usata da Shock, ora «Scarica»);
- Flame Of Justice e Hunk of Meat esistono già in `strikes` con altre maiuscole («Flame of Justice», «Hunk Of Meat») e la stessa resa. `strikeTableNameIt` cerca la chiave esatta: quando si scrive N5 vanno aggiunte come voci uguali, oppure va resa la ricerca insensibile alle maiuscole (correzione di codice, fuori da questo lotto). Il confronto senza maiuscole delle chiavi (283 nomi con `names` e i nomi in originale, 102 Colpi con `strikes` e i Colpi in originale) non trova altri casi.

Scansione su **tutto** il bestiario (`n5global.ts`), perché qualificatori e Colpi sono tabelle globali:
- i 17 qualificatori compaiono solo sulle creature di questo lotto, più «Flaming Animated Armor (Leadroar) (1-2)» (Leadroar resta uguale): le rese non toccano altre creature;
- Colpi dai nomi generici: Nail è anche di Hellcrown (da qui il consiglio «Chiodo», D13), Refuse anche dell'Ogre, Pinion solo dei draghi vorpal (8 righe); Spar, Flare, Barb, Jolt, Lid, Strap, Column, Spikes, Antenna, Nuts, Edifice, Cannon, Skewer, Vomit e Unarmed Attack hanno una creatura sola.

## Comandi eseguiti

- `npx vite-node <scratchpad>/n5.ts`: 1.506 / 388 / 551 / 701; 1.455 testi, 456.945 caratteri.
- `npx vite-node <scratchpad>/n5names.ts`: 283 basi (308 righe), 0 tipi di drago, 23 gruppi tra parentesi (17 qualificatori + 6 sigle), 102 Colpi, 3 tratti; `node <scratchpad>/n5reuse.cjs`: 35 nomi trovati nei testi tradotti (letti a mano).
- `npx vite-node scripts/extract-mc-texts.mjs -- --min-level 16 --max-level 30 --first 13 --parts 3 --part 2 --dry --expect-first resurrection-dragon-ancient`: comportamento di partenza invariato (T13-T15 come nel report T13-T15, t14 139/139 tradotte).
- `npx vite-node scripts/extract-mc-texts.mjs -- --set evocazioni --min-level -1 --max-level 15 --first 1 --parts 10 --part 1 --dry --elenco docs/report/evocazioni-n5-elenco.md`: tabella dei lotti e elenco (701 righe).
- Stesso comando senza `--dry`, con `--expect-first arghun-the-annihilator`: e01 di prova (172 voci); poi tolto.
- Guardie mirate con e01 presente (`--poolOptions.forks.maxForks=2`): 13 file, 115 test verdi (creatureTextGuards, creatureChunks, creatureTextEffettiIt, creatureTextKey, creatureTextsFl, summonTexts, summonTexts.caricamento, creatureD1, nomiDuplicati, luoghiGolarion, glossarioVietati, glossarioControbilanciare, distanzeInMetriIt).
- `npx vitest run --config vitest.isolated.config.ts src/utils/bestiaryTexts.orphans.test.ts src/utils/summonTexts.orphans.test.ts`: 2 file, 3 test verdi.
- `node <scratchpad>/n5check.cjs`: copertura 283/283 nomi e 102/102 Colpi; due proposte corrette (vedi «Controlli dei nomi»).
- `npx vite-node <scratchpad>/n5global.ts`: qualificatori e Colpi generici su tutto il bestiario, chiavi con altre maiuscole (vedi «Controlli dei nomi»).
- `npx vite-node <scratchpad>/n.ts -- "Summon Animal|…|Summon Axiom"`: nomi italiani dei 15 incantesimi, usati nella tabella della sezione 1.
- `npx eslint scripts/extract-mc-texts.mjs src/utils/creatureChunks.test.ts`: 0 errori (lo script è tra i file che il lint ignora).
- `npm run test:guardie` (nessun altro vitest attivo): tutto verde in 236 s.

Dopo l'approvazione (2026-12-04):
- `git merge origin/lavoro/migliorie-6` (portava la regola «su» del glossario).
- `node <scratchpad>/n5gen.cjs`: righe JSON generate dalle tabelle A-E, poi incollate con Edit.
- `npx vite-node <scratchpad>/n5names.ts`: 693/701 righe col nome completo, restano solo le sigle di D16.
- Scansione `node -e` dei campi `it` di `creatures-*-texts` e `creatures-descriptions`: 0 «cairn wight» / «erinys»; i 4 testi allineati senza «salvezza di» / «base di».
- Guardie mirate (`--poolOptions.forks.maxForks=2`): 20 file, 153 test verdi (creatureChunks, creatureD1, creatureN1, creatureN2, creatureN3, creatureN5, creatureNames.unique, creatureNamesFl, creatureOriginal, creatureTextEffettiIt, creatureTextGuards, creatureTextKey, creatureTextsFl, summonTexts.caricamento, summonTexts, distanzeInMetriIt, glossarioControbilanciare, glossarioVietati, luoghiGolarion, nomiDuplicati).
- `npx vite-node scripts/extract-mc-texts.mjs -- --set evocazioni … --part N --dry --expect-first <id>` per N = 1…10: tutti passano, tabella della sezione 2 invariata.
- `npx eslint src/utils/creatureN5.test.ts src/utils/traitLabel.ts`: 0 errori.
- `npm run test:guardie` (nessun altro vitest attivo): tutto verde in 236 s (principale 64 file, 4.286 test; audit 12 file; isolati 1 file).

## Da ricontrollare nel browser

Ricette (app in italiano; dev server riavviato dopo il pull, perché cambiano file JSON). Fixture del selettore: un personaggio di livello 20 della tradizione dell'incantesimo, con l'incantesimo preparato nello slot di rango 10 (o nel repertorio): Evoca Non Morto e Evoca Costrutto → Mago (arcana); Evoca Demone → Chierico (divina); Evoca Pianta o Fungo → Druido (primeva); Evoca Entità → Bardo (occulta). Passi (`SpellRow.tsx`, `SummonPickerModal.tsx`): scheda → Incantesimi → nella riga dell'incantesimo il pulsante «Evoca…» apre «Evoca una creatura» con «Incantesimo» e «Rango» già impostati (in alternativa: scheda «Compagni» → «+ Aggiungi evocazione», poi scegliere «Incantesimo» e «Rango» 10). Il campo «Cerca per nome» trova il nome inglese e quello italiano; ogni riga mostra «Livello N» e i tratti; cliccando una riga si apre l'anteprima della creatura a destra.

1. **Evoca Non Morto, rango 10.** Nel campo «Cerca per nome» scrivere «tumuli»: compare «Wight dei Tumuli (PFS 1-20)» (livello 3; la sigla resta in inglese, D16). Cercare «Tormentato»: compaiono sei righe di livello 14, «Tormentato (Rogo)», «Tormentato (Schiacciamento)», «Tormentato (Slogatura)», «Tormentato (Annegamento)», «Tormentato (Impalamento)», «Tormentato (Inedia)». Nessuna riga con «Cairn» o «Tormented».
2. **Evoca Demone, rango 10.** Cercando «Erinni», «Rakshasa» e «Vrock» compaiono «Erinni» (livello 8), «Rakshasa Raja» (livello 10) e «Vrock» (livello 9, in originale per scelta). Nell'anteprima di «Erinni», la capacità «Laccio di Corda» (Rope Snare) dice «Un'erinni porta con sé…» e «…dalla corda dell'erinni» (nessun «erinys»).
3. **Evoca Pianta o Fungo, rango 10.** Cercare «Spugna»: compaiono «Spugna del Mago» e le cinque varianti «(Cripta)», «(Dominio Fatato)», «(Tempio Immondo)», «(Tana Tossica)», «(Subacquea)», tutte di livello 5.
4. **Evoca Entità, rango 10.** Cercando «Bocca» e «Lurker» compaiono «Bocca Farfugliante» (livello 5) e «Web Lurker» (livello 3, in originale per scelta). «Web Lurker (BB)» **non** compare nel selettore: i gemelli della Beginner Box sono nascosti (`hideBeginnerBoxTwins`), ed è voluto. Si trova solo nell'archivio del GM (nota aggiunta dopo il QA n240).
5. **Archivio dei mostri del GM.** Aprire `/gm/monsters`, scheda «Archivio creature», cercare «tumuli»: compare «Wight dei Tumuli» (con le righe «(G4)» e «(PFS 3-09)»). Nella sua scheda, la capacità di Drain Life («Prosciugare la Vita», anche nel rimando «Effetto:» dopo il QA n240) dice «il wight dei tumuli ottiene 5 Punti Ferita temporanei e la creatura deve riuscire in un tiro salvezza su Tempra CD 18»; «Lamento Funebre» (Funereal Dirge) dice «tiro salvezza su Volontà CD 21» e «Il wight dei tumuli non può…»; nessun «cairn wight».
6. **Colpi.** Nel selettore di Evoca Entità cliccare «Skinskitter» (livello 1): nell'anteprima il Colpo Nail si legge «Chiodo». Nel selettore di Evoca Costrutto cliccare «Titano di Legname» (livello 7): il Colpo Spar si legge «Pennone». Le stesse due creature nell'archivio del GM (ricetta 5) mostrano gli stessi Colpi.

## Checklist

1. Test rosso prima del fix: n.a., nessuna correzione di comportamento; il test dei chunk è esteso a una cartella nuova (verde al primo giro).
2. Stringhe in entrambe le lingue: n.a., nessuna stringa dell'interfaccia.
3. Nomi inglesi nell'interfaccia italiana: è lo scopo del lotto; misurati sul codice vero (sezione 3), scritti dopo l'approvazione del 2026-12-04 e rimisurati (restano solo le sigle di fonte, D16).
4. Slug e `_id`: l'elenco e `--expect-first` usano gli id dell'indice delle creature; nessun registro toccato.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: n.a.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, perimetro, lotti ed elenco escono dallo script del repo; i conteggi dei nomi da script di sola lettura sullo scratchpad; le tabelle ricontrollate da `n5check.cjs`.
11. Regola dal manuale: n.a. (nessuna regola); il perimetro segue `summonRules.ts`, che cita Player Core p. 360.
12. Advisor: sì, vedi «Advisor».
13. Estensione ad altri oggetti: sì, qualificatori e Colpi controllati su tutto il bestiario (sono tabelle globali).
14. Test di tutta l'area: guardie mirate dei testi creatura, chiavi orfane, `test:guardie`.
15. Tutte le strade dello stesso dato: sì, caricamento dei testi (`loadSummonTexts`/`loadSummonNames`) e chunk (`creatureChunkName`) verificati per la cartella nuova.
16. Collisioni e doppioni: sì, proposte contro le rese esistenti e fra loro, chiavi con altre maiuscole (sezione «Controlli dei nomi»).

## Advisor

Tre consultazioni (la terza dopo la scrittura dei nomi: ricette del browser riscritte sul selettore vero, `SummonPickerModal.tsx`, con una classe per tradizione; scansione «cairn wight»/«erinys» allargata a tutte le cartelle dei testi e senza maiuscole; maiuscole di Lurker riportate fra le decisioni). Le prime due:
1. Prima di scrivere. Ha portato a: misura dei nomi per chiavi (non «resa uguale all'inglese»), con basi, tipi di drago, qualificatori e Colpi separati; controllo dei doppioni fuori dalla guardia; `--set` nello script esistente invece di uno gemello, con prova a secco di un lotto T; elenco generato dallo script, non ricopiato; e01 di prova; test dei chunk; avvertenza sui confini che si spostano.
2. Dopo il primo commit. Ha portato a: push con refspec esplicito; verifica che la cartella nuova arrivi a schermo (`summonTexts.ts`); scansione globale di qualificatori e Colpi (Nail di Hellcrown → consiglio «Chiodo»); confronto senza maiuscole; nomi italiani degli incantesimi presi dall'app (5 erano sbagliati: Fata, Servitore Inferiore, Demone, Anarca, Assioma); sezioni richieste dalle regole; `test:guardie` prima della PR.

## Decisioni richieste

Le decisioni sui nomi sono prese (approvazione dell'utente del 2026-12-04). Restano:
1. **Lotti E1-E10:** chi li traduce (una sessione per lotto, come T1-T15). La tabella della sezione 2 è rimisurata dopo i nomi e non è cambiata.
2. **Regola «su» nei testi già tradotti:** un lotto apposta per portare a «tiro salvezza su …» le forme «tiro salvezza di …» rimaste in `spells.it.json`, `equipment*.it.json` e nei testi delle creature (centinaia di voci, conteggio in «Dopo l'approvazione»). Consiglio: una sostituzione guidata da script con una guardia nuova che vieti «tiro salvezza di Tempra/Riflessi/Volontà» e «base di Riflessi», fatta dopo i lotti E in corso per non toccare file aperti da altre sessioni.
3. **Maiuscole di Lurker: deciso dal coordinatore (2026-12-04) e fatto.** La variante ora è «Lurker In Light Logorato dal Viaggio», con la stessa grafia della base «Lurker In Light» (in originale). La regola «su» nei testi già tradotti (punto 2) è in corso in un'altra sessione e i lotti E li assegna il coordinatore.

## Lezioni e strumenti

- **Lezione nuova:** `docs/lezioni/shell-comandi.md` — in PowerShell `git commit -F - @'…'@` passa il messaggio come percorso; va `@'…'@ | git commit -F -`.
- **Candidato strumento:** gli script di misura dei nomi (`n5names.ts`, `n5check.cjs`, `n5global.ts`, adattati da quelli di N2-N3) servono a ogni lotto N. Uno script nel repo, «nomi mancanti di un insieme di creature + controllo delle proposte di un report», toglierebbe il lavoro di riscriverli ogni volta.

## Non verificato

- I nomi ora scritti passano da `nomiDuplicati` e `creatureNames.unique` (verdi); il confronto con i nomi di oggetti e incantesimi è quello della guardia, niente di più.
- CI, suite completa, `tsc -b` e build non lanciati sul PC (regola dei controlli pesanti): restano al coordinatore.
- Le descrizioni delle 701 creature (592 nel piano) non fanno parte di questo lotto.
- Nessuna prova nel browser: le ricette sono in «Da ricontrollare nel browser». Nomi delle capacità nelle intestazioni delle schede non controllati a schermo.
