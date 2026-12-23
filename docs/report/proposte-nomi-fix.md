# Proposte di nomi italiani per i fix degli audit

**Solo proposte: i nomi li approva l'utente.** Nessun file dell'app è cambiato. Sono traduzioni non ufficiali.

## Come leggere le tabelle

| Stato | Vuol dire |
|---|---|
| `approvato` | deciso nel [glossario](../GLOSSARIO-IT.md) o dall'utente: da riusare così |
| `esiste` | la resa è già nel repo (file citato), ma non ho trovato un'approvazione esplicita |
| `composto` | parte da nomi esistenti, ma l'accostamento o l'adattamento è mio: da confermare |
| `nuovo` | proposta da approvare |

## Conteggi

L'unità è la riga delle tabelle con uno stato. In 2c alcune righe riuniscono parole parallele (per esempio i tre tipi di danno).

| Gruppo | Voci | **già esistenti o approvati** (`approvato` + `esiste`) | **composti da confermare** | **nuovi** |
|---|---|---|---|---|
| 1. Abilità del famiglio | 94 | **34** (4 + 30) | **0** | **60** |
| 2. Pannello situazionale (55 atomi + 38 nomi di riga + 139 righe di parole delle condizioni) | 232 | **89** (7 + 82) | **43** | **100** |
| 3. Pantheon, patti, filosofie, nomi doppi | 14 | **0** | **0** | **14** |
| 4. Termini singoli | 21 | **12** (3 + 9) | **4** | **5** |
| **Totale** | **361** | **135** (14 + 121) | **47** | **179** |

Fuori dai conteggi: 7 voci che non sono nomi (fine del 2c) e le 14 incoerenze qui sotto.

## Da decidere prima (incoerenze trovate)

| # | Inglese | Oggi nel repo | La mia proposta |
|---|---|---|---|
| D1 | low-light vision | il glossario ha due rese: riga 115 «visione crepuscolare», riga 220 «Visione in penombra» (come `senses.low-light-vision`) | **visione crepuscolare** (è quella delle carte dei compagni, `data/pets.ts`) |
| D2 | scent (senso) | glossario riga 317: «Fiuto»; riga 163 («imprecise scent = olfatto impreciso») e `data/pets.ts`: «Olfatto» | **Fiuto** per il senso |
| D3 | echolocation | glossario riga 177: «ecolocalizzazione»; `senses.echolocation`: «Ecolocazione» | **ecolocalizzazione** (glossario) |
| D4 | tremorsense | «Percezione Tellurica» (glossario riga 220); «Senso del Tremore» in `spells.it.json` | **Percezione Tellurica** |
| D5 | lifesense | «Senso Vitale» (glossario riga 220); «Percezione della vita» e «Percezione vitale» in `it.ts` | **Senso Vitale** |
| D6 | darkvision | glossario riga 114: «scurovisione»; `pf2e-loader.ts`: «Visione Oscura» | **Scurovisione** |
| D7 | Upion and Warrik | `feats.it.json` scrive «Upion e **Warrick**»; il nome nei dati Foundry è «Warrik» | **Upion e Warrik**, e correggere il testo del talento |
| D8 | XP | `print.xp` in italiano è già «PE»; il Bigino e la Difficoltà del GM scrivono «XP» | **PE** ovunque. La memoria «niente XP» riguarda il conteggio dei punti esperienza, non il budget degli incontri: se invece le righe del GM vanno tolte, lo dici tu |
| D9 | cheat sheet | `gmCheat.ui.title`: «Cheat sheet del GM» | **Bigino del GM** (alternativa: «Riepilogo del GM») |
| D10 | Recharging Flurry | «Raffica di Ricarica» (`translations.ts`, usata dal report E1-4) e «Raffica Ricaricante» (`utils/magusSpellstrikeStrike.ts`) | **Raffica di Ricarica** (è il nome del talento in `translations.ts`) |
| D11 | Lifeblood's Call | «Richiamo della Linfa Vitale» (`translations.ts`) e «Richiamo del Sangue Vitale» (`feats.it.json`) | **Richiamo del Sangue Vitale** (è il file dei nomi dei talenti); da confermare |
| D12 | Melee | tre rese: «In mischia» (`utils/traitLabel.ts`), «Mischia» (`print.melee`), «Corpo a corpo» (`weapons.melee`) | **In mischia** per i selettori dei tiri; la stampa può tenere la forma corta |
| D13 | Size | «Taglia» (`gm.size`) e «Dimensione» (`druid.formSize`) | **Taglia** (è la caratteristica delle creature; «Dimensione» è solo nella scheda delle forme del Druido) |
| D14 | Decipher Writing | «Decifrare uno Scritto» (`actions.it.json`) e «Decifrare scritture» (`skillAct.decipher.name`) | **Decifrare uno Scritto** (è il file dei nomi delle azioni) |

Non ho messo fra le incoerenze «Land» («Terrestre» nell'elenco delle velocità, «terra» dentro le frasi) e «Healing» («cura», «guarigione», «Cure»): sono rese diverse per usi diversi.

## 1. Abilità del famiglio mancanti (94)

Dall'elenco `MISSING_FAMILIAR_ABILITIES` di `src/audit/compagni.known.ts` (chiave: lo slug del pacchetto Foundry). La riga «in breve» è mia, scritta dalla description completa del JSON; distanze in metri. Dice l'essenziale, non sostituisce il testo della regola. Le 6 abilità inventate dall'app non sono qui. Le resistenze, i requisiti di livello e le frequenze scritti «in breve» vengono dallo stesso testo.

### 1a. Nomi già approvati

| Inglese (slug) | Proposta | Stato | In breve | Fonte o motivo |
|---|---|---|---|---|
| Darkvision (`darkvision`) | Scurovisione | approvato | Ottiene la scurovisione. | glossario r. 114 |
| Echolocation (`echolocation`) | Ecolocalizzazione | approvato | L'udito è un senso preciso entro 6 m. | glossario r. 177 |
| Tremorsense (`tremorsense`) | Percezione Tellurica | approvato | Percezione tellurica imprecisa entro 9 m. | glossario r. 220 |
| Wavesense (`wavesense`) | Percezione delle Onde | approvato | Percepisce le vibrazioni nell'acqua: senso impreciso, 9 m. | glossario r. 220 |

### 1b. Nomi già presenti nel repo

| Inglese (slug) | Proposta | Stato | In breve | Fonte o motivo |
|---|---|---|---|---|
| Augury (`augury`) | Auspicio | esiste | Una volta al giorno lancia Auspicio con la tua tradizione e CD (dall'8° livello). | `spells.it.json` |
| Construct (`construct`) | Costrutto | esiste | Ha il tratto costrutto invece di animale, con le immunità dei costrutti; richiede Robusto. | tratto, `eidolonTemplates.ts` |
| Damage Avoidance (`damage-avoidance`) | Evitamento Danni | esiste | Con un successo sul tiro salvezza scelto non subisce danni. | `pf2e-loader.ts` |
| Dragon (`dragon`) | Drago | esiste | Ha il tratto drago invece di animale. | tratto, `eidolonTemplates.ts` |
| Elemental (`elemental`) | Elementale | esiste | Ha il tratto elementale e quello dell'elemento scelto, con le relative immunità; richiede Resistenza. | tratto, `classSpecializations.ts` |
| Familiar of Balanced Luck (`familiar-of-balanced-luck`) | Famiglio della Fortuna Bilanciata | esiste | Con un maleficio, una creatura entro 4,5 m ha +1 o -1 di stato alla CA. | `utils/witchPatron.ts` |
| Familiar of Bolstering Aid (`familiar-of-bolstering-aid`) | Famiglio dell'Aiuto Rafforzante | esiste | Con un maleficio, l'alleato adiacente ha +2 di stato alla prossima prova di abilità che non è un attacco. | `utils/witchPatron.ts` |
| Familiar of Enticing Negotiation (`familiar-of-enticing-negotiation`) | Famiglio della Negoziazione Allettante | esiste | Con un maleficio, un nemico entro 3 m è Impreparato fino al tuo prossimo turno. | `utils/witchPatron.ts` |
| Familiar of Flowing Script (`familiar-of-flowing-script`) | Famiglio della Scrittura Fluttuante | esiste | Con un maleficio, può fiancheggiare come se avesse portata 1,5 m. | `utils/witchPatron.ts` |
| Familiar of Freezing Rime (`familiar-of-freezing-rime`) | Famiglio della Brina Gelante | esiste | Con un maleficio, ghiaccio in uno scoppio di 1,5 m: terreno difficile. | `utils/witchPatron.ts` |
| Familiar of Insightful Observation (`familiar-of-insightful-observation`) | Famiglio dell'Osservazione Perspicace | esiste | Con un maleficio, prova a Ricordare Conoscenza con le tue abilità e te la trasmette. | `utils/witchPatron.ts` |
| Familiar of Keen Senses (`familiar-of-keen-senses`) | Famiglio dei Sensi Acuti | esiste | Con un maleficio, ottiene un senso impreciso a scelta entro 18 m e può Indicare. | `utils/witchPatron.ts` |
| Familiar of Nimble Flight (`familiar-of-nimble-flight`) | Famiglio del Volo Agile | esiste | Con un maleficio, Vola fino a 4,5 m senza innescare reazioni. | `utils/witchPatron.ts` |
| Familiar of Obscuring Snowfall (`familiar-of-obscuring-snowfall`) | Famiglio della Nevicata Oscurante | esiste | Con un maleficio, neve in uno scoppio di 1,5 m che Abbaglia i nemici che entrano. | `utils/witchPatron.ts` |
| Familiar of Ongoing Misery (`familiar-of-ongoing-misery`) | Famiglio della Miseria Continua | esiste | Con un maleficio, allunga di 1 round le condizioni negative a tempo di una creatura entro 4,5 m. | `utils/witchPatron.ts` |
| Familiar of Overwhelming Tides (`familiar-of-overwhelming-tides`) | Famiglio delle Maree Travolgenti | esiste | Con un maleficio, un'onda spinge di 1,5 m una creatura entro 3 m. | `utils/witchPatron.ts` |
| Familiar of Paired Perplexity (`familiar-of-paired-perplexity`) | Famiglio della Perplessità Accoppiata | esiste | Con un maleficio, una creatura entro 6 m è Stupefatta 1. | `utils/witchPatron.ts` |
| Familiar of Parasitic Might (`familiar-of-parasitic-might`) | Famiglio del Potere Parassitario | esiste | Con un maleficio, una creatura sotto metà PF entro 4,5 m rischia di diventare Nauseata 1. | `utils/witchPatron.ts` |
| Familiar of Restored Spirit (`familiar-of-restored-spirit`) | Famiglio dello Spirito Restaurato | esiste | Con un maleficio, una creatura consenziente entro 4,5 m ha PF temporanei pari a 2 + metà del tuo livello. | `utils/witchPatron.ts` |
| Familiar of Stalking Night (`familiar-of-stalking-night`) | Famiglio della Notte Inseguitrice | esiste | Con un maleficio, il nemico adiacente che non lo vede bene diventa Spaventato 1. | `utils/witchPatron.ts` |
| Familiar of Swarm's Heart (`familiar-of-swarms-heart`) | Famiglio del Cuore dello Sciame | esiste | Con un maleficio, dà occultamento a te o a un alleato nel suo stesso spazio. | `utils/witchPatron.ts` |
| Flier (`flier`) | Volatore | esiste | Velocità di volo 7,5 m. | `pf2e-loader.ts` |
| Gills (`gills`) | Branchie | esiste | Respira anche in acqua. | `equipment.it.json` |
| Jet (`jet`) | Getto | esiste | Salta fino a 9 m in ogni direzione, tra superfici solide. | `creatures-summon-abilities.json` (in `equipment.it.json` «Jet» è la pietra, «Giaietto») |
| Manual Dexterity (`manual-dexterity`) | Destrezza Manuale | esiste | Usa fino a due arti come mani per le azioni di manipolare. | `classFeatureNamesIt.ts` |
| Plant Form (`plant-form`) | Forma Vegetale | esiste | Con un'azione diventa una pianta Minuscola (famiglio con il tratto pianta). | `spells.it.json` (stesso nome di un incantesimo) |
| Shadow Step (`shadow-step`) | Passo d'Ombra | esiste | Ottiene l'azione Passo d'Ombra (famiglio d'ombra; dal 7° livello). | `actions.it.json` |
| Share Senses (`share-senses`) | Condividere i Sensi | esiste | Una volta ogni 10 minuti percepisci con i suoi sensi, fino a 1 minuto. | `actions.it.json` |
| Speech (`speech`) | Parlato | esiste | Capisce e parla una lingua che conosci. | `pf2e-loader.ts` |
| Tough (`tough`) | Robusto | esiste | I PF massimi aumentano di 2 per livello. | `utils/runesmithFamiliar.ts` |

### 1c. Nomi nuovi

| Inglese (slug) | Proposta | Stato | In breve | Fonte o motivo |
|---|---|---|---|---|
| Absorb Familiar (`absorb-familiar`) | Assorbire il Famiglio | nuovo | Diventa un segno sulla tua pelle; il cambio richiede 1 minuto. | |
| Accompanist (`accompanist`) | Accompagnatore | nuovo | +1 di circostanza a Intrattenere se è vicino (+2 se sei maestro). | |
| Alchemical Gut (`alchemical-gut`) | Stomaco Alchemico | nuovo | Fa da alambicco coagulante: inghiotte una bomba e la restituisce concentrata dopo 1 minuto. | |
| Ambassador (`ambassador`) | Ambasciatore | nuovo | Ha una reazione per Aiutarti a Fare Buona Impressione, con successo automatico. | come l'azione «Fare Buona Impressione» |
| Amphibious (`amphibious`) | Anfibio | nuovo | Respira in aria e acqua; Velocità sul terreno e di nuoto pari alla più alta delle due. | tratto anfibio |
| Animated (`animated`) | Animato | nuovo | Un famiglio-oggetto si muove da solo: Velocità 7,5 m. | per le rune «Animato/a» esiste già |
| Burrower (`burrower`) | Scavatore | nuovo | Velocità di scavo 1,5 m. | |
| Cantrip Connection (`cantrip-connection`) | Legame col Trucchetto | nuovo | Un trucchetto preparato o in repertorio in più, scelto quando prendi l'abilità. | |
| Climber (`climber`) | Scalatore | nuovo | Velocità di scalata 7,5 m. | |
| Darkeater (`darkeater`) | Mangiaombre | nuovo | 10 minuti in penombra o buio gli ridanno PF pari a metà del tuo livello. | |
| Elemental Familiar (Air) (`elemental-familiar-air`) | Famiglio Elementale (Aria) | nuovo | Se resta immobile 1 round diventa Invisibile finché non agisce. | |
| Elemental Familiar (Earth) (`elemental-familiar-earth`) | Famiglio Elementale (Terra) | nuovo | Resistenza ai danni fisici (non adamantio) pari a metà del tuo livello. | |
| Elemental Familiar (Fire) (`elemental-familiar-fire`) | Famiglio Elementale (Fuoco) | nuovo | Fa luce intensa (6 m) e protegge dal freddo ambientale grave entro 4,5 m. | |
| Elemental Familiar (Metal) (`elemental-familiar-metal`) | Famiglio Elementale (Metallo) | nuovo | Resistenza ai danni fisici delle armi di metallo pari a metà del tuo livello. | |
| Elemental Familiar (Water) (`elemental-familiar-water`) | Famiglio Elementale (Acqua) | nuovo | Passa da fessure di circa 5 cm senza Infilarsi (di 2,5 cm Infilandosi). | |
| Elemental Familiar (Wood) (`elemental-familiar-wood`) | Famiglio Elementale (Legno) | nuovo | Dopo 1 round in luce intensa ha guarigione rapida pari a metà del tuo livello. | |
| Erudite (`erudite`) | Erudito | nuovo | Ha una reazione per Aiutarti in Religione, con successo automatico. | |
| Extra Alchemy (`extra-alchemy`) | Alchimia Supplementare | nuovo | Un oggetto in più con l'Alchimia Avanzata ai preparativi. | |
| Extra Vial (`extra-vial`) | Fiala Supplementare | nuovo | Una volta al giorno ricavi da lui una fiala versatile. | «Fiala Versatile» come in `equipment.it.json` |
| Familiar Focus (`familiar-focus`) | Focalizzazione del Famiglio | nuovo | Una volta al giorno, con 2 azioni, ti ridà 1 Punto Focalizzazione. | termine approvato «Focalizzazione» |
| Fast Movement (`fast-movement`) | Movimento Rapido | nuovo | Una sua Velocità passa da 7,5 m a 12 m. | |
| Focused Rejuvenation (`focused-rejuvenation`) | Ristoro Focalizzato | nuovo | Quando Rifocalizzi recupera 1 PF per livello. | |
| Greater Resistance (`greater-resistance`) | Resistenza Superiore | nuovo | La Resistenza sale a 3 + metà del tuo livello. | Greater = Superiore (glossario) |
| Independent (`independent`) | Indipendente | nuovo | Se in combattimento non lo comandi, ha comunque 1 azione per round. | |
| Innate Surge (`innate-surge`) | Impeto Innato | nuovo | Una volta al giorno rilanci un incantesimo innato di stirpe già usato oggi. | |
| Item Delivery (`item-delivery`) | Consegna di Oggetti | nuovo | Comandato, porta un oggetto leggero a un'altra creatura (anche somministrandolo); richiede Destrezza Manuale. | |
| Kindling (`kindling`) | Esca Ardente | nuovo | Una volta al giorno lo sacrifichi: bonus di stato ai danni di un incantesimo di fuoco pari al doppio del rango. | «kindling» è l'esca per il fuoco |
| Kinspeech (`kinspeech`) | Lingua dei Simili | nuovo | Parla con gli animali della sua specie (richiede Parlato; dal 6° livello). | |
| Lab Assistant (`lab-assistant`) | Assistente di Laboratorio | nuovo | Usa la tua Alchimia Rapida se è nel tuo spazio; richiede Destrezza Manuale. | |
| Levitator (`levitator`) | Levitante | nuovo | Fluttua fino a 90 cm da superfici solide e liquide, con Velocità 7,5 m. | |
| Lifelink (`lifelink`) | Vincolo Vitale | nuovo | Con una reazione subisci tu il danno che lo porterebbe a 0 PF. | «Legame Vitale» è già l'incantesimo Life Link |
| Lightning Armillary (`lightning-armillary`) | Armilla di Fulmini | nuovo | Si avvolge in anelli di fulmini attorno all'arma di un alleato: danni extra da elettricità. | |
| Lightning Needles (`lightning-needles`) | Aghi di Fulmine | nuovo | Dopo un incantesimo d'aria o elettricità, scarica in 1,5 m: chi fallisce il TS Tempra è Maldestro 1. | |
| Luminous (`luminous`) | Luminoso | nuovo | Fa luce intensa in 9 m e penombra per altri 9 m; si spegne con un'azione. | |
| Major Resistance (`major-resistance`) | Resistenza Maggiore | nuovo | La Resistenza sale al tuo livello (dall'8° livello). | Major = Maggiore (glossario) |
| Mask Freeze (`mask-freeze`) | Immobilità della Maschera | nuovo | In forma di maschera passa per un oggetto: +4 di circostanza alla CD di Inganno contro chi lo osserva. | |
| Master's Form (`masters-form`) | Forma del Padrone | nuovo | Con un'azione prende un aspetto umanoide della tua stirpe, solo estetico; richiede Destrezza Manuale e Parlato. | |
| Medic (`medic`) | Medico | nuovo | Una volta al giorno lancia su di te Guarigione a 1 azione, 2 ranghi sotto il tuo massimo. | |
| Partner in Crime (`partner-in-crime`) | Complice | nuovo | Ha una reazione per Aiutarti in Inganno o Furto, con successo automatico. | |
| Path of the Tempest (`path-of-the-tempest`) | Via della Tempesta | nuovo | Ogni 10 minuti: +3 m di Velocità fino a fine turno e il tuo Camminare non innesca reazioni. | |
| Play Dead (`play-dead`) | Fingersi Inanimato | nuovo | Può Nascondersi senza copertura da chi non sa che è vivo. | il testo parla di fingersi un oggetto, non morto |
| Poison Reservoir (`poison-reservoir`) | Serbatoio di Veleno | nuovo | Con un'azione di Interagire avvelena l'arma di un alleato adiacente (famiglio omuncolo). | |
| Radiant (`radiant`) | Radioso | nuovo | Resistenza al male e al vuoto pari a metà del tuo livello. | |
| Recall Familiar (`recall-familiar`) | Richiamare il Famiglio | nuovo | Una volta al giorno lo teletrasporti nel tuo spazio da non oltre 1,6 km. | |
| Resistance (`resistance`) | Resistenza | nuovo | Due tipi di danno tra acido, freddo, elettricità, fuoco, veleno e sonoro: resistenza pari a metà del tuo livello. | |
| Restorative Familiar (`restorative-familiar`) | Famiglio Ristoratore | nuovo | Una volta al giorno ti cura 1d8 ogni due livelli (almeno 1d8). | |
| Second Opinion (`second-opinion`) | Secondo Parere | nuovo | Ha una reazione per Aiutarti a Ricordare Conoscenza nelle abilità in cui è Abile. | |
| Snoop (`snoop`) | Ficcanaso | nuovo | Ha una reazione per Aiutarti a Raccogliere Informazioni. | |
| Soul Sight (`soul-sight`) | Vista dell'Anima | nuovo | Ottiene il Senso Vitale entro 9 m. | |
| Spell Battery (`spell-battery`) | Riserva di Incantesimi | nuovo | Uno slot in più, almeno 3 ranghi sotto il tuo massimo (abilità del padrone). | |
| Spell Delivery (`spell-delivery`) | Consegna di Incantesimi | nuovo | Gli trasferisci un incantesimo a contatto che porta lui al bersaglio. | coerente con «Consegna di Oggetti» |
| Spellcasting (`spellcasting`) | Lanciare Incantesimi | nuovo | Una volta al giorno lancia un incantesimo scelto, almeno 5 ranghi sotto il tuo massimo. | l'interfaccia usa «Incantesimi», che come nome di abilità è ambiguo |
| Spirit Touch (`spirit-touch`) | Tocco Spirituale | nuovo | Tocca creature incorporee; gli incantesimi consegnati hanno il Tocco Spettrale. | «spirit» = spirituale (approvato) |
| Synchronize Spirit (`synchronize-spirit`) | Sincronizzare lo Spirito | nuovo | Una volta per round, Sostenendo, i tuoi danni diventano spirituali fino al prossimo turno. | |
| Tattoo Transformation (`tattoo-transformation`) | Trasformazione in Tatuaggio | nuovo | Diventa un tuo tatuaggio; il cambio richiede 1 minuto. | |
| Threat Display (`threat-display`) | Esibizione Minacciosa | nuovo | Se è vicino al bersaglio, Demoralizzi senza la penalità di -4 per la lingua. | |
| Toolbearer (`toolbearer`) | Portattrezzi | nuovo | Porta un kit leggero che usi come se lo indossassi; richiede Destrezza Manuale. | |
| Touch Telepathy (`touch-telepathy`) | Telepatia a Contatto | nuovo | Comunica con te col pensiero al tocco (con Parlato, con chiunque condivida una lingua). | |
| Valet (`valet`) | Valletto | nuovo | Comandato, ti porge fino a due oggetti leggeri che indossi. | |
| Versatile Form (`versatile-form`) | Forma Versatile | nuovo | Una volta al giorno, in 10 minuti, cambi una sua abilità (famiglio costrutto, Artigianato addestrato). | |

## 2. Pannello situazionale

Lista chiusa: le righe in attesa di `situationalRowNames.test.ts` (2a, 55 atomi), gli altri nomi di riga o di effetto in inglese visti dall'audit del testo italiano (2b) e le parole inglesi delle condizioni «solo se: …» (2c), contate **una volta sola** ciascuna. L'audit conta 287 righe per il pannello, ma sono combinazioni di queste parole. I 32 testi troncati sono stati riletti per intero dal grezzo del giro completo (`audit-out/testoIt.json`, giro dell'integrazione). Le proposte di partenza per 2a vengono da `docs/report/fix-qa-e1-4.md`.

### 2a. Righe in attesa (chiave: l'atomo)

**Già esistenti o approvati:**

| Atomo (oggi si legge) | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| `blast-resistance-adjustment` (Blast Resistance) | Resistenza alle Esplosioni | esiste | `translations.ts` |
| `confabulator-instrument` (Confabulator) | Confabulatore | esiste | `equipment.it.json` |
| `headbands-of-translocation` (Headbands Of Translocation) | Fasce della Traslocazione | esiste | `equipment.it.json` |
| `heart-of-earth-tremorsense` (Heart Of Earth) | Cuore della Terra | esiste | `translations.ts` |
| `lieutenants-sash` (Lieutenants Sash) | Sciarpa del Luogotenente | esiste | `equipment.it.json` |
| `on-all-fours` (On All Fours) | A Quattro Zampe | esiste | `creatures-summon-abilities.json` |
| `resolute-mind-wrap-shield-thoughts` (Shield Thoughts) | Proteggere i Pensieri | esiste | `effectNamesIt.ts` |
| `self:effect:champions-extra-damage` (Champions Extra Damage) | Danni Extra del Campione | esiste | `effectNamesIt.ts` |

**Composti da confermare:**

| Atomo (oggi si legge) | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| `alchemist-goggles-failure` (Alchemist Goggles) | Occhiali dell'Alchimista (fallimento) | composto | nome dell'oggetto + l'esito che la spunta segnala |
| `change-shape:humanoid` (Humanoid) | Forma umanoide | composto | tratto Umanoide + «forma» |
| `change-shape:spider` (Spider) | Forma di ragno | composto | «Ragno» (`barbarian.animal.spider`); Passo sui Fili e zanne dell'Anadi |
| `change-shape:yaoguai` (Yaoguai) | Forma yaoguai | composto | «Yaoguai» invariato (`translations.ts`) |
| `crimson-fulcrum-lens-strike` (Strike) | Colpo della Lente Focale Cremisi | composto | oggetto |
| `digging-wedge-active` (Digging Wedge Active) | Cuneo da scavo attivo | composto | «cuneo da scavo» approvato (nomi eredità) |
| `lightning-rod-resistance` (Lightning Rod Resistance) | Parafulmine (resistenza) | composto | «Parafulmine» in `feats.it.json` |
| `recharging-flurry-reduced-map` (Recharging Flurry) | Raffica di Ricarica (penalità ridotta) | composto | `translations.ts`; due rese nel repo (D10) |
| `ring-of-torag` (Fire Spell) | Incantesimo di fuoco (Anello di Torag) | composto | |
| `same-action` (Fiend) | Azione ripetuta (Il Demone) | composto | il bonus vale ripetendo la stessa azione; il report E1-4 proponeva «Immondo», che è il tratto |
| `self:condition:doomed:2` (2) | Condannato 2 | composto | nome della condizione + valore |
| `self:condition:wounded:2` (2) | Ferito 2 | composto | nome della condizione + valore |
| `self:effect:aloof-firmament-leap` (Aloof Firmament Leap) | Salto del Firmamento Aloof | composto | «Firmamento Aloof» in `classFeatureNamesIt.ts` |
| `self:effect:bestial-mutagen-greater` (Bestial Mutagen Greater) | Mutageno Bestiale (Superiore) | composto | oggetto + grado (E1-4) |
| `self:effect:bestial-mutagen-lesser` (Bestial Mutagen Lesser) | Mutageno Bestiale (Inferiore) | composto | oggetto + grado |
| `self:effect:bestial-mutagen-major` (Bestial Mutagen Major) | Mutageno Bestiale (Maggiore) | composto | oggetto + grado |
| `self:effect:bestial-mutagen-moderate` (Bestial Mutagen Moderate) | Mutageno Bestiale (Moderato) | composto | oggetto + grado |
| `self:effect:juggernaut-mutagen-greater` (Juggernaut Mutagen Greater) | Mutageno Juggernaut (Superiore) | composto | «juggernaut» resta (prestito ammesso) |
| `self:effect:juggernaut-mutagen-major` (Juggernaut Mutagen Major) | Mutageno Juggernaut (Maggiore) | composto | |
| `self:effect:touch-of-the-moon:2` (2) | Tocco della Luna 2 | composto | `spells.it.json` + valore |
| `self:effect:touch-of-the-moon:3` (3) | Tocco della Luna 3 | composto | |
| `self:effect:touch-of-the-moon:4` (4) | Tocco della Luna 4 | composto | |
| `self:effect:twofold-tine-intensified` (Twofold Tine Intensified) | Doppia Punta intensificata | composto | «Doppia Punta» in `classSpecializations.ts` |
| `self:flanking` (Flanking) | Stai fiancheggiando | composto | verbo «Fiancheggiare» (`gmCheat.combat.rule.flanking.title`) |
| `splithead-bow-healing` (Healing) | Guarigione dell'Arco Spaccatesta | composto | oggetto |
| `target:forebear` (Apply Entreat with Forebears) | Il bersaglio è della tua stirpe (Implorare gli Antenati) | composto | `feats.it.json` |
| `target:necromancer` (Necromancer) | Il bersaglio è un necromante | composto | classe «Necromante» + frase |
| `web-hunter-same-object` (Web Hunter) | Cacciatore di Ragnatele (stesso filo) | composto | `translations.ts` |

**Nuovi:**

| Atomo (oggi si legge) | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| `bomb-attached` (Bomb attached to Dragon's Crest) | Bomba applicata alla Cresta di Drago | nuovo | oggetto «Cresta di Drago» |
| `coiling-chain` (Coiling Chain) | Catena Avvolgente | nuovo | attivazione della Meteora Costrittiva |
| `crushing-embrace` (Crushing Embrace) | Abbraccio Stritolante | nuovo | attivazione dell'Abbraccio della Mantide |
| `fey-dragonet-wing-color` (Fey Dragonet Wing Color) | Colore delle ali del Draghetto Fatato | nuovo | `dragonet.heritage.fey-dragonet` |
| `hunker-down` (Hunker Down) | Rannicchiarsi sotto l'elmo | nuovo | attivazione dell'Elmo Fidato |
| `ideaform` (Ideaform) | Forma d'idea | nuovo | Non Puoi Uccidere un'Idea |
| `illusory-thrash` (Illusory Thrash) | Dimenio Illusorio | nuovo | attivazione del Mantello del Tikbalang |
| `lit-torch` (Lit Torch) | Torcia accesa | nuovo | oggetto Torcia |
| `looking-through-sight` (Looking through sight into dim light) | Guardi in penombra attraverso il mirino | nuovo | Mirino della Scurovisione |
| `observe-mirror` (Is astronomically observing the mirror) | Osservi gli astri nello specchio | nuovo | Specchio del Vuoto |
| `observe-sky` (Is astronomically observing the sky) | Osservi il cielo e gli astri | nuovo | Mirino Senza Stelle |
| `reaction:movement` (Attack from Enemy Reaction due to Movement) | Attacco da una reazione nemica al tuo movimento | nuovo | |
| `scapular-crit-immunity` (Critical Immunity) | Immunità ai colpi critici | nuovo | Scapolare degli Scudi |
| `scapular-resist-all` (Resist All) | Resistenza a tutti i danni | nuovo | Scapolare degli Scudi |
| `screaming-pinion-transcendent-shot` (Transcendent Shot) | Tiro Trascendente | nuovo | Pinna Urlante |
| `seeking-through-scope` (Seeking Through Scope) | Cercare attraverso il mirino | nuovo | Mirino Ingrandente |
| `serpents-kiss` (Serpents Kiss) | Bacio del Serpente | nuovo | attivazione della Carezza del Grande Serpente |
| `target-bears-rune` (Target Bears Rune) | Il bersaglio porta la tua runa | nuovo | Forgiare le Armi |
| `vernais-ire` (Vernais Ire) | Ira di Vernai | nuovo | Maschera della Mantide; Vernai è un nome proprio |

### 2b. Altri nomi di riga e di effetto

Le righe che mostrano lo stesso testo di un atomo di 2a non sono ripetute.

**Già esistenti o approvati:**

| Inglese | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| Cardinal Guardians (… attivo) | Guardiani Cardinali | esiste | `feats.it.json` |
| Channeled Protection (… attivo) | Protezione Incanalata | esiste | `feats.it.json` |
| Esoteric Warden (… attivo) | Guardiano Esoterico | esiste | `ThaumaturgeModal.tsx` |
| Relinquish Control | Cedere il Controllo | esiste | `feats.it.json` |
| Return Unto Runes | Ritorno alle Rune | esiste | `translations.ts` |
| Song of Glorious Invocation | Canto dell'Invocazione Gloriosa | esiste | `translations.ts` |
| Ghost Touch (riga di una runa) | Tocco Spettrale | esiste | `creatures-summon-abilities.json` |
| Raise a Tome | Alzare un Tomo | esiste | `feats.it.json` |
| Jester's Gambol (Posizione …) | Capriola del Giullare | esiste | `feats.it.json` |
| Spirit Walk | Cammino dello Spirito | esiste | `feats.it.json` |
| Wind Seeker | Cercavento | esiste | `feats.it.json` |
| Spider (opzione di forma o di istinto) | Ragno | esiste | `barbarian.animal.spider` |
| Healing (tratto) | Guarigione | esiste | `utils/clericDomainSystem.ts` |
| Fiend (tratto) | Immondo | esiste | `creatures-summon.json` |
| Alchemical Bomb | Bomba Alchemica | esiste | `utils/alchemistBombs.ts` |
| Aldori Dueling Sword | Spada da Duello Aldori | esiste | `equipment.it.json` |
| Tiger Claw (Fendente della Tigre) | Artiglio della Tigre | esiste | `utils/grantedUnarmedStrikes.ts`; la parentesi rovesciata va tolta |
| Esoteric (Conoscenza …) | Conoscenza Esoterica | esiste | `classFeatureNamesIt.ts` |
| Fortune Telling (Conoscenza …) | Conoscenza (Predizione del Futuro) | approvato | glossario, sottotipi di Conoscenza |
| Harrow (Conoscenza …) | Conoscenza (Harrow) | approvato | glossario: Harrow resta (nome proprio) |
| Ranged (Tiri per colpire: …) | A distanza | esiste | `weapons.ranged` |
| Melee (Tiri per colpire: …) | In mischia | esiste | `utils/traitLabel.ts`; tre rese nel repo (D12) |
| Fast Healing (accanto a «Guarigione rapida») | Guarigione rapida | esiste | `defense.fastHealing`; la parola inglese va tolta |
| Immobilized | Immobilizzato | esiste | `gmCheat.cond.immobilized.name` |
| Unconscious | Privo di Sensi | approvato | glossario r. 135: i nomi delle condizioni vengono da `conditionNameTranslations` (`translations.ts`) |
| Crystal hazards | Pericoli di cristallo | esiste | `defense.custom.crystalHazards` |
| Damage types the prey resists or is immune to | Tipi di danno a cui la preda resiste o è immune | esiste | `defense.custom.damageTypesThePreyResistsOrIsImmuneTo` |
| Wavesense (Senso: …) | Percezione delle Onde | approvato | glossario r. 220 |

**Composti da confermare:**

| Inglese | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| Impulse (Tiri per colpire: …) | Impulso | composto | termine del Cineticista già usato nell'app |
| Strike non letale | Colpo non letale | composto | Strike = Colpo |
| Animals / beasts / fey / fungi / plants | animali, bestie, fatati, funghi, piante | composto | nomi dei tratti |
| Haunts / spirits | infestazioni e spiriti | composto | «infestazione» è già nelle condizioni del pannello |

**Nuovi:**

| Inglese | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| Out (Capriola Schivante) | Fuori dalla capriola | nuovo | opzione `dodging-roll:out` |
| First Strike (Ariete dei Cinque Dei) | Primo Colpo | nuovo | opzione di `Five-Gods Ram` |
| Second Strike | Secondo Colpo | nuovo | come sopra |
| Flowing Time (Gravità della Sfera del Mondo) | Tempo Fluente | nuovo | tipo di sfera del talento |
| Melee Strikes gain traits | I Colpi in mischia ottengono i tratti | nuovo | |
| Anti-Mechanical Focus («Focus Anti-Meccanico», Counterclockwork Focus) | Focalizzazione Anti-Meccanismi | nuovo | vedi gruppo 4 |

### 2c. Parole delle condizioni «solo se: …»

**Già esistenti o approvate** (vanno solo collegate):

| Inglese | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| Initiative | Iniziativa | esiste | `it.ts` |
| Level | livello | esiste | `gm.treasure.level` |
| Forced Movement | movimento forzato | esiste | `gm.dcWhen.forced-movement` |
| Bludgeoning / Piercing / Slashing | contundente / perforante / tagliente | esiste | `damageTypes.ts` |
| Abysium | Abisio | approvato | lotto E1 (HANDOFF, 2026-11-26/27); `weaponMaterials.ts` |
| Battle Medicine | Medicina da Battaglia | esiste | `feats.it.json` |
| Paralysis | Paralisi | esiste | `creatures-summon-abilities.json` |
| Psychopomp | Psicopompo | esiste | `classSpecializations.ts` |
| Shields (presagio dell'Harrow) | Scudi | esiste | `customItemUi.tab.shields` |
| Speed | Velocità | esiste | `gm.speedLine` |
| Ride Them Down (bersaglio segnato) | Lancia del Comandante di Cavalleria | esiste | `effectNamesIt.ts`: il rimando all'effetto «Ride Them Down!» usa il nome dell'oggetto |
| Sunlight Healing | Guarigione alla Luce del Sole | esiste | `translations.ts` |
| Tongues (effetto dell'incantesimo) | Parola Verace | esiste | `spells.it.json`: «Tongues» è il nome di Truespeech prima del Remaster (talento nephilim «Truespeech») |
| Wolf | Lupo | esiste | `creatures-summon.json` |
| Hag | Megera | esiste | `classSpecializations.ts` |
| Bat | Pipistrello | esiste | `pets.ts` |
| Scent | Fiuto | approvato | glossario r. 317 (vedi D2) |
| Size | Taglia | esiste | `gm.size` (vedi D13) |
| Expert / Master / Legendary | esperto / maestro / leggendario | esiste | `SkillIncreaseModal.tsx` |
| Armor | Armatura | esiste | `it.ts` |
| Goblin Dog | Cane dei Goblin | esiste | `creatures-summon.json` |
| Riding Dog | Cane da Sella | esiste | `creatures-summon.json` |
| Dinosaur | Dinosauro | esiste | `druid.formType.dinosaur` |
| Demon / Devil | Demone / Diavolo | esiste | `eidolonTemplates.ts`, `translations.ts` |
| Hazard | pericolo | esiste | `it.ts` |
| Will | Volontà | esiste | `utils/magusSpellstrikeStrike.ts` |
| Base:perception | Percezione | esiste | `gm.perception`; il prefisso «Base:» va tolto |
| Stone | pietra | esiste | `situational.terrain.stone` |
| Stonework / Unusual Stonework | muratura / muratura insolita | esiste | `situational.terrain.*` |
| Day | giorno | esiste | `it.ts` |
| Land | terra | esiste | `situational.speedType.land` |
| Object | oggetto | esiste | `creatures-summon.json` |
| Primary Check / Secondary Check | tiro primario / tiro secondario | esiste | `rituals.*` |
| Saving Throw | tiro salvezza | esiste | `it.ts` |
| Stars (presagio dell'Harrow) | Stelle | esiste | `oracle.domain.stars` |
| Trick Magic Item | Ingannare un Oggetto Magico | esiste | `feats.it.json` |
| Reverse Engineer | Ingegnerizzare a Ritroso | esiste | `feats.it.json` |
| Dance Of Intercession | Danza dell'Intercessione | esiste | `feats.it.json` |
| Divine Disharmony | Disonanza Divina | esiste | `ThaumaturgeModal.tsx` |
| Decipher Writing | Decifrare uno Scritto | esiste | `actions.it.json` (vedi D14) |
| Engulf | Inglobare | esiste | `gmCheat.monster.engulf.name` |
| Bon Mot | Battuta Pungente | esiste | `feats.it.json` |
| Spurned Lute | Liuto Rifiutato | esiste | `equipment.it.json` |
| Eldritch Nails | Unghie occulte | esiste | `witch.eldritchNails` |
| Witchs Armaments | Armamenti della Strega | esiste | `feats.it.json` |
| Dawnsilver | Argento dell'Alba | esiste | `weaponMaterials.ts` |
| Sovereign Steel | Acciaio Sovrano | esiste | `weaponMaterials.ts` |
| Keep Stone | Pietra della Rocca | esiste | `weaponMaterials.ts` |
| Djezet / Inubrix / Noqual | Djezet / Inubrix / Noqual | esiste | `weaponMaterials.ts` (invariati) |
| Low Light Vision | visione crepuscolare | approvato | glossario r. 115 (vedi D1) |
| Concealable Tools | Attrezzi da Ladro (Occultabili) | esiste | `equipment.it.json` |
| Calvarys Commander Lance | Lancia del Comandante di Cavalleria | esiste | `equipment.it.json` |
| Weapon Of False Illusions | Arma delle False Ferite | esiste | `equipment.it.json`: è l'oggetto che la regola descrive, anche se l'opzione si chiama «illusions» |

**Composte da confermare:**

| Inglese | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| Resistance | Resistenza | composto | parola generica («… scelta ancora da fare nella fonte») |
| Deadly D4 … D12 | Letale d4 … d12 | composto | «Letale» in `utils/traitLabel.ts` + dado |
| Volley # e Reload # | Raffica # e Ricarica # | composto | «Raffica» e «Ricarica» in `utils/traitLabel.ts` + valore |
| Innate / Persistent | innato / persistente | composto | `gm.spellcasting.kind.innate`, `buff.type.persistent` |
| Echo Imprecise / Echo Precise | ecolocalizzazione imprecisa / precisa | composto | senso + precisione (vedi D3) |
| Tremor Imprecise / Tremor Precise | percezione tellurica imprecisa / precisa | composto | senso + precisione |
| Knights Repair | riparazione col Kit di Manutenzione del Cavaliere | composto | `equipment.it.json` |
| Hoax Hunter | col Kit del Cacciatore di Bufale | composto | `equipment.it.json` |
| Activate The Owl | attivi Il Gufo | composto | `equipment.it.json` |
| Marked For Death | marchiato per la morte | composto | azione «Marchiare per la Morte» |
| Exalted Reaction Desecrator | Reazione Esaltata del dissacratore | composto | «Reazione Esaltata» in `classFeatureNamesIt.ts` |

**Frasi nuove:**

| Inglese | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| Identify Celestial Body | identificare un corpo celeste | nuovo | astrolabi |
| Secondary Caster | incantatore secondario | nuovo | rituali |
| Notice Falsehoods | accorgersi delle menzogne | nuovo | elisir dello scettico |
| Environmental (tratto dell'origine) | ambientale | nuovo | tratto richiesto all'origine dell'effetto; non ho trovato una resa nel repo |
| Retch | vomitare | nuovo | azione per ridurre Nauseato |
| Lift Heavy Object | sollevare un oggetto pesante | nuovo | |
| Ally | da un alleato | nuovo | origine dell'effetto |
| Orating | orazione | nuovo | Maschera della Persona |
| Performing Comedy | recitando una commedia | nuovo | |
| Affliction | afflizione | nuovo | |
| Has Sarangay Head Gem | hai la gemma frontale dei sarangay | nuovo | |
| Religious Rite | rito religioso | nuovo | |
| Contact In Settlement | contatto nell'insediamento | nuovo | |
| Bright Light / Dim Light | luce intensa / penombra | nuovo | «luce intensa» è già nelle descrizioni |
| Same Affiliation | stessa affiliazione | nuovo | |
| Jewelry / Metalworking | gioielleria / lavorazione dei metalli | nuovo | |
| Tiefling Version Of Self | la tua versione tiefling | nuovo | |
| Associated Business | attività collegata | nuovo | |
| Identify | identificare | nuovo | |
| Affected By Mental Spell | sotto l'effetto di un incantesimo mentale | nuovo | |
| Same Scale Type | stesso tipo di scaglie | nuovo | |
| Dead Body | cadavere | nuovo | |
| Distance | da lontano | nuovo | |
| Reptile / Pony / Rat | rettile / pony / ratto | nuovo | |
| Non Sapient Dragon | drago non senziente | nuovo | |
| Using Physiology | usando la fisiologia | nuovo | |
| Self Activated | attivato da te | nuovo | |
| Decipher Writing Contract | decifrare un contratto | nuovo | |
| Ally Servant Of Nemesis | alleato di un servitore della nemesi | nuovo | |
| Member Of Your Faith | fedele della tua religione | nuovo | |
| While Squeezing | mentre ti infili | nuovo | Squeeze = Infilarsi (glossario) |
| Impersonate Self | impersonare te stesso | nuovo | |
| Impersonate Human Self | impersonare la tua versione umana | nuovo | |
| Not A Half Elf | senza spacciarti per mezzelfo | nuovo | |
| Using Stars | orientandoti con le stelle | nuovo | |
| Contents | il contenuto | nuovo | |
| Night Time / Can See Stars | di notte / vedi le stelle | nuovo | |
| Readied | pronto all'uso | nuovo | «preparato» nell'app traduce «prepared» (incantesimi) |
| Dead (con Ricordare Conoscenza) | creatura morta | nuovo | |
| Minute Details | dettagli minuti | nuovo | |
| Details At A Distance | dettagli da lontano | nuovo | |
| Alchemical Vapors | vapori alchemici | nuovo | |
| Marked Creature | creatura segnata | nuovo | |
| Playing Other Than Spurned Lute | suoni qualcosa di diverso dal Liuto Rifiutato | nuovo | |
| Designated Offender | colpevole designato | nuovo | |
| Missing Person | persona scomparsa | nuovo | |
| Second Identity | seconda identità | nuovo | |
| Same Language | stessa lingua | nuovo | |
| Dongun Ally | alleato di Dongun | nuovo | Dongun resta |
| Avoid Disarm | contro il disarmo | nuovo | |
| With Subsist | con Sussistere | nuovo | |
| Demoralized By You | demoralizzato da te | nuovo | |
| Known Liar | bugiardo noto | nuovo | |
| Damaging Effect | effetto che infligge danni | nuovo | |
| Own Blood | il tuo sangue | nuovo | |
| Using The Chair | usando la sedia | nuovo | Sedia del Maestro |
| Possessed | posseduto | nuovo | tratto |
| Related To Yig | legato a Yig | nuovo | Yig resta |
| Droskar | Droskar | nuovo | nome proprio invariato |
| Enemy Of Taargick / Ally Of Taargick | nemico di Taargick / alleato di Taargick | nuovo | |
| Food / Drink | cibo / bevanda | nuovo | |
| Accurate Reading | lettura accurata | nuovo | Tappeto per Harrow |
| Act Against Will | agire contro la propria volontà | nuovo | |
| Curved Bolt | quadrello curvo | nuovo | |
| Enemy | da un nemico | nuovo | origine dell'effetto |
| Mystic Strike | Colpo Mistico | nuovo | |
| Existing Swim Speed / No Swim Speed | hai già una Velocità di nuoto / non hai una Velocità di nuoto | nuovo | |
| Existing Climb Speed / No Climb Speed | hai già una Velocità di scalata / non hai una Velocità di scalata | nuovo | |
| Divine Smite | Castigo Divino | nuovo | |
| Climbing Cavern Wall Or Tree | scalando una parete di caverna o un albero | nuovo | |
| Alghollthu / Alghollthu Servant | alghollthu / servitore degli alghollthu | nuovo | nome di creatura invariato |
| Disguised | travestito | nuovo | |
| Involves Vigor | prova che richiede vigore | nuovo | |
| Nails | unghie | nuovo | |
| Outer Rifts | Squarci Esterni | nuovo | piano d'esistenza |

**Non sono nomi** (non propongo una resa; vanno nascosti o riscritti nel fix):

| Testo | Perché |
|---|---|
| `Serene Mutagen Dc Penalty` | etichetta interna dell'effetto del mutageno |
| `Panache Granting` | etichetta interna per le regole dello Spadaccino |
| `Diamond Fists Dice Upgrade` | etichetta interna dei Pugni di Diamante |
| `Deadly From Deadly Grace` | etichetta interna di Grazia Letale |
| `{item\|…}` e `{actor\|…}` | segnaposto non sostituiti (difetti alti dell'audit del testo italiano) |
| «Type #», «Base Type» | segnaposto di un tipo di danno non risolto |
| «Life» (una riga, scenario dei talenti) | non ho trovato la regola che la produce: **da verificare nel fix** |

## 3. Pantheon, patti, filosofie e nomi doppi

Nei dati (`src/data/pf2e/deities`, nomi italiani in `DEITY_NAME_IT` di `src/data/deities.ts`) restano senza nome italiano **11** fra pantheon (5 di 39), patti (3 di 18) e filosofie (3 di 7): pochi, quindi li propongo tutti. In più i 3 nomi doppi di divinità che il controllo del browser segnala (per le altre divinità senza nome italiano, 396 voci in tutto, il nome è proprio e resta).

| Inglese | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| Keepers of the Hearth | Custodi del Focolare | nuovo | come «Sky Keepers» = «Custodi del Cielo» (approvato N2); proteggono innocenti e comunità |
| The Laborer's Bastion | Il Baluardo del Lavoratore | nuovo | pantheon dei lavoratori |
| The Perplexing Jest | La Burla Sconcertante | nuovo | scherzi che minano l'autorità |
| Demon Bringers | Portatori di Demoni | nuovo | pantheon del Mwangi: il nome viene dai fedeli che riportano a casa teste, artigli e code dei demoni uccisi (description); senza articolo, come «Custodi del Cielo» |
| Sovyrian Conclave | Conclave di Sovyrian | nuovo | Sovyrian resta |
| Blooms of the Spreading Weald | Fioriture della Selva che si Espande | nuovo | patto del legno e dei boschi (alternativa: «Germogli della Selva») |
| Rivethun | Rivethun | nuovo | termine nanico, invariato (come il talento «Rivethun Disciple») |
| The Pandemonia | Le Pandemonie | nuovo | patto del caos (alternativa: lasciare «Pandemonia») |
| Prophecies of Kalistrade | Profezie di Kalistrade | nuovo | Kalistrade resta |
| Sangpotshi | Sangpotshi | nuovo | nome proprio invariato |
| Shoanti Animism | Animismo Shoanti | nuovo | |
| Upion and Warrik | Upion e Warrik | nuovo | vedi D7 |
| Mugura and Nrithu | Mugura e Nrithu | nuovo | nomi propri, solo la congiunzione |
| Srikalis, Sritaming, and Sribaril | Srikalis, Sritaming e Sribaril | nuovo | nomi propri, solo la congiunzione |

## 4. Termini singoli rimasti dagli audit

**Già esistenti o approvati:**

| Inglese | Proposta | Stato | Fonte o motivo e dove compare |
|---|---|---|---|
| Status (tipo di bonus, «Status (stato)») | Stato | approvato | glossario r. 41 «bonus di stato»; editor degli effetti (`customPackUi.bt.status`) |
| «di status» | di stato | approvato | stesso; Bigino del GM e Forma di battaglia |
| Pet (linguetta del Pacchetto personalizzato) | Compagni | esiste | `tabs.pets`; per il talento «Pet» esiste «Animale Domestico» (`feats.it.json`) |
| Focus | Focalizzazione | approvato | decisioni utente 2026-11-20 e 2026-11-25; vedi i nomi sotto |
| XP | PE | esiste | `print.xp`; **scegli tu** (D8) |
| target | bersaglio | esiste | `utils/guardianTaunt.ts`; nell'audit è nel testo di due armi, finestra Opzioni |
| STR / DEX / WIS / CHA | FOR / DES / SAG / CAR | esiste | `stats.str`, `ui.dexAbbr`, `stats.wis`, `stats.cha`; finestra delle abilità bonus di INT |
| junction | giunzione | esiste | `kineticist.junction.*` |
| Psi Cantrips | Trucchetti psi | esiste | `psychic.amp.title` |
| Prodigious Will (suggerimento sul tiro) | Volontà Prodigiosa | esiste | `classFeatureNamesIt.ts` |
| Shield Block / Ring Bell | Blocco con lo Scudo / Suonare la Campana | esiste | `feats.it.json`, `actions.it.json` |
| Hit the Dirt! / Topple The Titans | A Terra! / Abbattere i Titani | esiste | `feats.it.json`: manca solo il collegamento |

**Composti da confermare e nuovi:**

| Inglese | Proposta | Stato | Fonte o motivo e dove compare |
|---|---|---|---|
| «Definizione del pet non trovata» | Definizione del compagno non trovata | composto | scheda Compagni |
| boost («un tipo di boost») | potenziamento | composto | «Potenziamento Offensivo» (`classFeatureNamesIt.ts`) |
| override («… (override)») | (valore manuale) | nuovo | finestra dei PF; in alternativa togliere la parentesi |
| cheat sheet | Bigino | nuovo | vedi D9 |
| Pierce Veil | Trafiggere il Velo | nuovo | testo dell'archetipo Taumaturgo; «Squarciare il Velo» è già «Part the Veil» |

### Nomi italiani già nell'app che contengono «Focus»

| Inglese (oggi) | Proposta | Stato | Fonte o motivo |
|---|---|---|---|
| Amp Focus («Amplificare il Focus») | Amplificare la Focalizzazione | nuovo | parla di Rifocalizzare |
| Warden's Focus («Focus del Guardiano») | Focalizzazione del Guardiano | composto | come «Focalizzazione del Confluire» (approvata) |
| Link Focus («Collegare il Focus») | Collegare la Focalizzazione | nuovo | parla di Rifocalizzare con l'eidolon |
| Linked Focus («Focus Collegato») | Focalizzazione Collegata | composto | oggetto legato del Mago |

## Controlli fatti e limiti

Con alcuni script (in scratchpad, non nel repo) sulle tabelle di questo file:
- **Copertura:** le 94 abilità del famiglio e le 55 righe in attesa ci sono tutte, nessuna in più. Nelle parole delle condizioni (2c), dei pezzi che lo script riconosce come inglesi restano senza una riga propria solo «Deadly D6 … D12», compresi nella riga «Deadly D4 … D12». Il riconoscimento è euristico: una parola inglese che sembra italiana può essergli sfuggita. La copertura di 2b non ha un elenco chiuso da cui controllarla.
- **Rese esistenti:** le chiavi del dizionario citate esistono in `it.ts` e, nelle righe `esiste` con una sola citazione, il loro valore contiene la resa. Per le righe `esiste` che citano un file lo script controlla solo che la resa compaia nel file, non che traduca proprio quella parola inglese. Per nessuna riga `nuovo` l'inglese risulta già nell'indice.
- **Termini vietati:** nessuna proposta e nessuna riga «in breve» viola le 30 regole di `src/i18n/glossario-vietati.json` (corretto un «negromante»).
- **Doppioni:** tre proposte ripetute, tutte volute: «Percezione delle Onde» è lo stesso senso nei gruppi 1 e 2; «Resistenza» è la stessa parola inglese (abilità del famiglio e parola delle condizioni); «Lancia del Comandante di Cavalleria» è lo stesso oggetto, citato con due testi inglesi.
- **Collisioni:** cambiati tre nomi nuovi che nel repo indicano un'altra voce («Legame Vitale» = Life Link, «preparato» = prepared, «Squarciare il Velo» = Part the Veil). Resta «Scavatore» (abilità del famiglio `burrower`), che nel repo traduce anche «digger»: sono voci di ambiti diversi.

- **Non verificato:** nessuna proposta è stata vista a schermo; non ho controllato la lunghezza dei nomi nelle righe strette. I nomi `esiste` non sono per questo approvati.
- **Indice di ricerca:** `src/data/i18n/*.json`; coppie `name`/`nameIt`, oggetti `'Nome': { nameIt }` e coppie `en`/`it` in `src/data` e `src/utils`; tabelle dei file di traduzione, anche con più coppie per riga (tratti e condizioni); dizionari `en.ts`/`it.ts`. Una resa scritta in un altro modo può essermi sfuggita.
- **Manuali:** non ho ricontrollato le regole sui manuali: le righe «in breve» vengono dalle description dei JSON.
- **Test:** come chiesto non ho lanciato vitest, `tsc`, `check:delegato` né le guardie (sul PC girava `qa:lingua-layout`). Il report è solo documentazione.
