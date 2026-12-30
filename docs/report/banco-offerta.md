# Banco: quali talenti l'app offre, nei due versi, e tutte le scelte del catalogo

## Esito

Completo: parte B (scelte) e parte A (offerta). Ramo `claude/banco-offerta` da `0ab015966`, nessun push. Nessuna correzione all'app.

Due gruppi nuovi nel giro, `catalogo` (2 parti) e `offertaVersi` (4 parti). Sono **rossi su errori veri**, senza eccezioni messe per il verde: tornano verdi da soli quando l'app è corretta.

| che cosa | esaminato |
|---|---|
| scelte (B) | 449 talenti con una scelta, 1006 caselle, 25.991 opzioni per lingua, 16.102 legate a una voce dei dati |
| ogni talento sulla scheda fatta per lui (A) | 5544 scelte offerte controllate; 4741 talenti legali di cui si pretende l'offerta |
| tutto il catalogo in ogni posto delle schede del pannello (A) | 601.678 scelte offerte controllate; 456.441 legali di cui si pretende l'offerta |
| liste dentro i talenti (A) | 1229 caselle, 11.266 opzioni, 576.270 giudizi; domini di tutte le divinità |

## Errori veri

La gravità dice quanto pesa quando capita, la probabilità quanto spesso capita giocando.

### Offerta e prerequisiti

| # | errore | gravità | probabilità | caso minimo | causa |
|---|---|---|---|---|---|
| 1 | Con «caratteristica X o Y +2» conta una caratteristica sola: Exemplar, Psychic, Hedge Mage, Edgewatch Detective e Magus Dedication restano bloccate a chi ha l'altra | alta: una Dedizione legale non si può prendere | alta | Alchimista di 2° con Des +3 e For +1: Exemplar Dedication dice «Requires strength +2» | `prereqValidator.ts:1017`: la regex legge la prima caratteristica con un numero e si ferma |
| 2 | La linea di Fey Influence non è offerta a nessuno: Fey Influence, Fey Ascension, Drain Emotion, Cannibalize Magic, Eldritch Calm, Glamour, Fey Transcendence | media: 7 talenti introvabili | bassa (rari) | un personaggio qualsiasi di 5°, posto di stirpe | `featOffers.ts:158-175` chiede il tratto di una stirpe, e questi non ne hanno |
| 3 | I talenti-pianta non sono offerti a chi ha il tratto: Caustic Nectar, Wilderness Born, Quick Root, Grow Tool, Pollinate, Unfettered Growth, Irresistible Bloom, One with the Wild, Potent Nectar | media: 9 talenti introvabili | bassa (non comuni) | Leshy di 1°, posto di stirpe: manca Wilderness Born | come sopra; Grow Tool ha il tratto «plant», ma di una stirpe si guarda solo il nome, non i tratti |
| 4 | Versatile Performance sblocca anche talenti che non sono di abilità: Pirate e Ulfen Guard Dedication | media | bassa | Bardo Polimata di 2° non addestrato in Intimidire | `prereqValidator.ts:1762` non guarda se il talento è di abilità |
| 5 | Flowering Path e Wood Ward (ardande) offerti a uno yaksha | bassa | bassa | yaksha col retaggio Respite of Loam and Leaf, 9° | il tratto «plant» del retaggio conta come stirpe (`heritageFeatTraits`, `ignoredFeats.ts:39`) |
| 6 | Surface Rush non è mai offerto a chi ha Marine Marauder Dedication | bassa | bassa | un personaggio con quella Dedizione, 4° | nei dati il talento non ha il tratto «archetype» |
| 7 | Munitions Master Dedication non avvisa del requisito «light mortar innovation» | bassa | bassa | Animista Liturgista di 2° | `prereqValidator.ts:1172`: `includes` su un nome italiano vuoto è sempre vero |

### Liste dentro i talenti

| # | errore | gravità | probabilità | caso minimo | causa |
|---|---|---|---|---|---|
| 8 | Skill Mastery, Mortal Possibility e Officer's Education offrono abilità senza il grado richiesto | media: si alza un'abilità non ammessa | media (Skill Mastery è di chi prende Ladro o Investigatore come archetipo) | Skill Mastery, prima scelta (da esperto a maestro): compaiono 13 abilità solo addestrate | `featChoiceParsing.ts:480-483` riduce ogni grado a «addestrato» |
| 9 | Diverse Mystery offre 475 incantesimi di focalizzazione di troppo | media | bassa | Oracolo col talento: compaiono Agile Feet, Angelic Halo e altri fuori dai misteri | `parseFilterArray` (`featChoiceParsing.ts:933`) non legge quel filtro |
| 10 | Parallel Breakthrough chiede due volte la stessa cosa. Nel piano la lista è sbagliata: mancano 5 trucchetti unici delle altre menti e ce ne sono 2 della propria | media | bassa | Psichico Distant Grasp, scelta del talento nel piano: manca Imaginary Weapon, c'è Telekinetic Projectile | conta la scelta del pannello delle amplificazioni (`PsychicAmpPanel.tsx:102`, lista giusta); la casella del piano è generica e non scrive quel campo |
| 11 | Per 7 fedi senza domini Domain Initiate e Deity's Domain li offrono tutti e 61 | bassa | bassa | Chierico con Prophecies of Kalistrade | `getDeityDomainIds` (`clericDomainSystem.ts:968-970`): un elenco vuoto diventa «tutti» |

Le 7 fedi: Atheists and Free Agents, God Calling, Laws of Mortality, Prophecies of Kalistrade, Sangpotshi, Shoanti Animism, Whispering Way.

### Scelte (parte B)

| # | errore | gravità | probabilità | caso minimo | causa |
|---|---|---|---|---|---|
| 12 | 39 talenti con opzioni senza descrizione, in tutte e due le lingue: i 37 del brief più Lesser e Greater Augmentation | media | alta | Dedizione da Mago, scelta della scuola | `featPlanChoices.ts:978-980` |
| 13 | Perfection's Path: la domanda sul tiro salvezza non ha risposte, quindi il grado di maestro non arriva mai | alta per chi lo prende | bassa (12°, archetipo del Monaco) | Monk Dedication, poi Perfection's Path al 12° | nessun ramo di `featChoiceParsing.ts` riempie `config: 'saves'`; `recalcDefenses.ts` aspetta la scelta |
| 14 | Bloodline Mutation, i due tratti: nessuna risposta | media | bassa (20°) | Stregone di 20° | come sopra, `config: 'creatureTraits'` |
| 15 | Awakened Power e Greater Awakened Power: nessuna risposta | media | bassa | un talento deviante e Awakened Power al 4° | `flags.system.deviantAbilities.awakenedChoices.*` non esiste nell'app |
| 16 | Ascended Dragonet Heritage: nessuna risposta | media | bassa | Dragonet di 5° con un retaggio versatile | filtro con `flags.system.dragonetHeritage`, non letto |
| 17 | Mortal Herald Dedication: chiede la divinità a chi ce l'ha già, e la santificazione non ha risposte | media | bassa (12°) | devoto di Sarenrae di 12° | `itemType: 'deity'` e i predicati `deity:primary:sanctification:*` non sono letti |
| 18 | Elemental Evolution, Intense Implement, Psi Development: una domanda vuota in più nel piano, oltre alla finestra propria dove si sceglie davvero | bassa: confonde | media | Barbaro elementale con Elemental Evolution | come B1223: la casella generica non è tolta |
| 19 | «Luce Rivelatrice» compare due volte in Advanced Deific Power, Esoteric Spellcasting, Otherworldly Acumen, Transcendent Realization | bassa | bassa | Esoteric Spellcasting, secondo incantesimo, in italiano | Faerie Fire (vecchia edizione) e Revealing Light (Remaster) sono lo stesso incantesimo rinominato: il nome italiano uguale è voluto (`nomi-duplicati-whitelist.json`), ma l'elenco li offre tutti e due |

### La correzione di Codex (`daab63449`)

Provata mettendo il suo `featPlanChoices.ts` al posto di quello del ramo, solo in memoria. Dei 39 talenti dell'errore 12 ne sistema 32. La prova resta rossa su:

- **29 opzioni col testo inglese in italiano**, le stesse della revisione: Elf Atavism 8, Chosen of Lamashtu 8, Awakened Yaoguai Heritage 5, Late Awakener 4, Secondary Adaptation 4. La correzione legge retaggi e stirpi da `pf2e-loader`, che non ha l'italiano; quelli tradotti stanno in `src/data/index.ts`.
- **Lesser e Greater Augmentation, ancora senza descrizione**: 2 opzioni a testa, in tutte e due le lingue. Si vedono solo se la scheda ha già un Telaio (Reinforced o Hardened Chassis).

Con quei due punti a posto la prova delle descrizioni è verde. Gli errori 13-19 stanno in altre prove, che restano rosse per conto loro.

## File e comportamento

- `src/certificazione/contratti/catalogo.ts`, `catalogo.cert.test.ts`: parte B. Ogni opzione ha un nome suo, senza doppioni né nomi grezzi, e la descrizione della sua voce. In italiano il testo dev'essere, per intero, quello italiano del catalogo: inglese o tronco è rosso. Le voci senza traduzione si contano e si dichiarano per nome: oggi sono **zero**. Ogni domanda ha almeno una risposta.
- `src/certificazione/banco/requisiti.ts`: secondo lettore dei prerequisiti. Non importa niente dal validatore dell'app e risponde sì, no o «non leggibile».
- `src/certificazione/contratti/offertaVersi.ts`, `offertaPannello.ts`: i due versi. Ciò che si può scegliere è legale; ciò che è legale si può scegliere; un talento già preso non torna, salvo i ripetibili.
- `src/certificazione/contratti/listeInterne.ts`: le liste dentro i talenti, dalla regola grezza e dalla description; i domini di ogni divinità.
- `src/certificazione/contratti/offertaVersi.cert.test.ts`: le prove di A e i loro errori inseriti.
- `src/certificazione/contratti/offerta.ts`: solo `export` in più.
- `scripts/giro-banco/matrice.mjs`, `prove.json`, `finale.test.mjs`, `docs/COMANDI.md`: i due gruppi nuovi.

### Valori attesi nuovi, da controllare

| regola | valore atteso | fonte |
|---|---|---|
| Versatile Performance | Intrattenere vale per Inganno, Diplomazia e Intimidire solo nei requisiti dei talenti di abilità | description del talento |
| Snarecrafter, Ranger | Sopravvivenza vale al posto di Artigianato nei requisiti dell'archetipo | Player Core 2, r. 12997-12999 |
| Magical Trickster | dal 2° per l'Eldritch Trickster | testo del racket |
| Form Lock | un Monaco non ha bisogno della Dedizione del Lottatore | Player Core 2, r. 7764 |
| Nimble Strike | basta l'avviso su Nimble Roll | B856 |
| Fey Influence e la sua linea | talenti di stirpe per qualunque stirpe | Impossible Lands, p. 126, r. 8603-8608 |
| talenti «reincarnated» | per chi si è reincarnato, qualunque stirpe; la scheda non lo dice, quindi non giudicati | Archives of Nethys, tratto Reincarnated |
| Dedizione multiclasse | non per chi è già di quella classe | Player Core, Archetypes |
| domini | quelli della divinità; gli alternativi non fanno né rosso né verde | `deities/*.json` |

### Eccezioni dichiarate, una per una

- Talenti con una scelta nei dati e nessuna casella nel piano (`SENZA_CASELLA`, 8): dragonet-breath, morphic-strike, battle-harbinger-dedication, dragon-disciple-dedication, tactical-expansion, tactical-excellence, instinct-ability, additional-ikon. Il motivo di ognuno è nel codice.
- Casella vuota sulla scheda di prova (`VUOTE`, 1): spell-trickster-dedication, che chiede incantesimi già conosciuti; la prova `offerta` la copre.
- Requisito solo avvisato (`SOLO_AVVISO`, 1): nimble-strike, B856.

### Requisiti non leggibili

Non indovinati: il verso «è legale, quindi va offerto» non si giudica dove uno di questi decide.

- Schede su misura: 484 testi diversi, 783 voci.
- Pannello: 587 testi diversi, 234.786 voci. I più frequenti: talenti d'archetipo che non nominano la Dedizione (26.487), «trained in martial weapons» (5640), «trained in Lore about a specific terrain» (5140), tratto pianta che può venire da un talento (3744), «ability to cast focus spells» (3277), «evil alignment» (3153), Shield Block (2864), «follower of a specific religion» (2676).
- Liste: 145 regole non lette, contate per tipo (icone dell'Exemplar 26, filtri per tag 25, caselle con un altro nome 44, abilità già addestrate 18, il resto a poche unità).

## Comandi eseguiti

- `catalogo.cert.test.ts`, intero: 9 verdi, 3 rosse (errori 12-19), 122 s sul PC con un processo solo.
- `catalogo.cert.test.ts` con il `featPlanChoices.ts` di `daab63449`: vedi sopra, 116 s.
- `offertaVersi.cert.test.ts`, intero: 6 verdi, 3 rosse (errori 1-11, 50 righe), 525 s. Diviso in 4 parti sta attorno ai due o tre minuti a parte.
- `tsc -b`: 0 errori. `eslint` sui file toccati: pulito.
- `node --test scripts/giro-banco/*.test.mjs`: 176 verdi su 176.
- `npm run test:guardie`: verde.
- `npm run check:delegato`: «ESITO: VERDE, NON lanciate: 3 del banco». Due sono quelle lanciate a mano qui sopra; `offerta.cert.test.ts` non è stata rilanciata (in `offerta.ts` ci sono solo `export` in più).

## Checklist

1. Test rosso prima del fix: qui non ci sono correzioni; ogni controllo ha il suo errore inserito, vedi sotto.
2. Stringhe in entrambe le lingue: n.a., nessun testo dell'app. Le scelte si leggono in italiano e in inglese.
3. Nomi inglesi nell'interfaccia italiana: è ciò che cerca la parte B, nei nomi e nelle descrizioni.
4. Slug e `_id`: sì. Le due voci con lo stesso slug (Keep Up the Good Fight) si distinguono dal codice.
5. Livello: sì, ogni posto del pannello al suo livello; un talento sopra il livello è rosso.
6. Righe inerti: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a., si provano le funzioni che le due schede leggono, non le schermate.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, i numeri sono quelli stampati dalle prove.
11. Regola dal manuale: sì, tabella sopra; il testo del manuale non è copiato.
12. Giro di critica: sì. Dove il testo dava ragione all'app è stato corretto il lettore, con la fonte.
13. Estensione ad altri oggetti: sì, tutto il catalogo e non solo i talenti dei PG.
14. Test di tutta l'area: sì, prove del giro e guardie.
15. Tutte le strade dello stesso dato: no, solo il piano e l'elenco dei talenti del posto; la finestra vera la guarda lo strato `comandi`.
16. Collisioni e doppioni: sì, nomi e valori ripetuti nella stessa casella.

## Test visti rossi prima del fix

Nessuna correzione. Errori inseriti, ognuno rosso sulla sua chiave e verde senza:

- `catalogo`: opzione senza descrizione o con quella di un'altra; testo mancante in una lingua sola; testo inglese o tronco in italiano; nome doppio, vuoto o grezzo; domanda senza risposte o che non compare; né opzione né talento con un testo.
- `offertaVersi`: talento legale che sparisce o non si può scegliere; talento sopra il livello, nel posto di un'altra classe, senza un prerequisito; talento già preso riproposto e ripetibile non riproposto; lista con un'opzione in meno o in più; dominio mancante o estraneo; il lettore che dice sì, no o non leggibile.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente: nessuna schermata è cambiata.

## Non verificato

- Il giro in CI e il suo tempo: nessun push. Sul PC i due gruppi interi durano circa 11 minuti, divisi in 6 parti.
- Se la risposta data nel piano a Parallel Breakthrough (errore 10) abbia comunque un effetto: letto nel codice, non provato.
- Gli errori sono visti nelle funzioni che la scheda usa, non nel browser.
- Le maschere di 20° (Cunning Trickster Mask e simili) chiedono «Druid Dedication or Wizard Dedication» e hanno i tratti druid e wizard: a un Druido puro l'app non le offre, come dice il requisito alla lettera. Non è contato come errore.
- I requisiti non leggibili elencati sopra e i talenti «reincarnated».

## Decisioni richieste

Nessuna.

## Lezione nuova

Una descrizione «non vuota» non prova niente: va confrontata col testo della sua voce nella lingua mostrata. `pf2e-loader` non ha l'italiano di stirpi e retaggi; quello tradotto è in `src/data/index.ts`, e le due funzioni `getHeritageById` hanno lo stesso nome.

Altri lettori controllati: nessun valore dell'app cambia.
