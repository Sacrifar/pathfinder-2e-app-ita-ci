# Nomi italiani ufficiali, lotto 5: oggetti

Decisione dell'utente: «Allinea tutto». Il nome della wiki italiana del Remaster vince anche su quelli approvati prima. Incantesimi: [nomi-lotto4.md](nomi-lotto4.md).

## Esito

Fatto, sul ramo `claude/nomi-lotto5`. 703 nomi (sei col correttivo, vedi sotto) di oggetti, armi, armature, scudi, rune e materiali sono cambiati dovunque compaiono: 2341 testi in 129 file di dati, circa 340 punti in 62 file di codice, 103 file di test. I nomi delle creature e delle loro capacità restano.

## File e comportamento

- **Dati** (`src/data/i18n/`): nomi e descrizioni degli oggetti, talenti, azioni, incantesimi, divinità, testi delle creature. Ogni voce è stata confrontata col testo inglese; articoli, preposizioni, genere e numero sono rifatti («i giachi di maglia», «un pugnale +1 poderoso»).
- **Rune**: nel nome composto dall'app la runa ha la forma del catalogo («Spada d'Arme +2 (Poderosa Superiore)»); nella prosa si accorda con l'arma («armi +2 poderose superiori»), con la cifra prima della runa.
- **Codice**: tabelle di rune, materiali e scudi, incantesimi e righe situazionali degli oggetti, descrizioni dei privilegi di classe, modali di Campione, Inventore, Alchimista e Monaco, `translations.ts`, `it.ts`.
- **Schede salvate**: l'artigianato in corso e il Potenziamento Offensivo dell'Inventore salvavano il nome italiano. `formerItalianItemNames.ts` riconosce ora tutti i nomi di prima (elenco in `formerItalianItemNamesLot5.ts`). Cinque nomi sono passati a un altro oggetto: in una scheda salvata valgono sempre per l'oggetto di allora.
  - Un progetto di artigianato **nuovo** salva il nome inglese (`CraftingPanel.tsx`), così un nome italiano salvato è sempre uno di prima. A schermo si legge in italiano come oggi.
- **Rimandi chiusi**: Fiend e Primeval negli oggetti, runa Bane = «Anatema», le altre quattro Sfere Spione, «bonus di oggetto».
- **Bacchette e pergamene**: quelle del catalogo erano già «Bacchetta + nome dell'incantesimo»; le speciali tengono il nostro nome.
- **Ordine e ricerca**: gli elenchi ordinano e cercano sul nome italiano dei dati, quindi seguono da soli i nomi nuovi. Chi scrive il nome vecchio non trova la voce, salvo «stocco» e «fioretto» per la Spada da Lato.
- **Flussi di QA** (`scripts/qa/`): `colpo.mjs` e `rune.mjs` cercano a schermo «Spada d'Arme» e «Scudo d'Acciaio (Rinforzante Inferiore)»; allineati anche gli esempi, il README delle fixture, `QA-FISSO.md`, `QA-PLAYBOOK.md` e `MAPPA-APP.md`. Le fixture con un nome vecchio salvato restano apposta: provano le schede di prima.
- **Kit ed equipaggiamento di partenza**: i kit sono oggetti del catalogo e i loro contenuti citano i nomi nuovi; il codice non ha altre tabelle di equipaggiamento di partenza.

## Guardie

- `glossario-vietati.json`: regole nuove `oggetti-nomi-precedenti` e `rune-forme-precedenti`; `stocco`, `runa-colpo-potente` e `runa-rinforzo` aggiornate.
- `src/data/nomiOggettiPrecedenti.test.ts` (nuovo): l'etichetta di un collegamento a un oggetto dice il nome che l'app mostra; nessun nome di prima di più parole resta nei testi; nessun oggetto porta un nome di prima, salvo i cinque passati a un altro.
- Una eccezione nella whitelist: «spade d'arme, note anche come spade lunghe», dove l'originale dà apposta i due nomi.

## Scelte da confermare all'utente

Il testo dell'app usa già la forma indicata.

1. **Nomi scelti prima dall'utente e ora superati dalla wiki**: Rapier «Stocco» → «Spada da Lato»; Striking «Colpo Potente» → «Poderosa»; Reinforcing «Runa di Rinforzo» → «Runa Rinforzante»; Longsword «Spada Lunga» → «Spada d'Arme».
2. **«Poderosa (Mitica)» accanto a «Resiliente (Mitico)»**: la seconda runa tiene il maschile approvato.
3. **Cinque nomi passati a un altro oggetto**: Falcione (era Falchion, oggi Glaive), Mazzafrusto (era Morningstar, oggi Flail), Manganello (era Nightstick, oggi Sap), Sfollagente (era Sap, oggi Nightstick), Scudo Magnetico (era Magnetic Shield, oggi Lodestone Shield). Nightstick «Sfollagente» e Magnetic Shield «Scudo Elettromagnetico» sono nomi nostri, spostati per non avere doppioni.
4. **Explorer's Clothing = «Vestiti da Esploratore»**: la wiki scrive anche «Vestiario».
5. **Oggetti di altri libri che contengono un nome cambiato** prendono la parola nuova (tabella «Senza riga nella wiki»). Restano com'erano Dragon Turtle Armor, Aeon Armor, Thousand-Pains Fulu (Icicle), Magical Lock Fulu e The Locksmith.
6. **Wayfinderfinder** resta «Trovatrovastrada»: gioco di parole sul vecchio nome di Wayfinder, oggi «Navimagnete».
7. **Gorget, Standard e Mistletoe con «Primordiale»**: è il nome della wiki, mentre la tradizione primal è «primeva».
8. **Uniformati fra loro**: Handcuffs come Manacles, Cassock of Devotion come Devoted Vestments, le Eruzioni Eterne come le Lave.
9. **«Formulario»** al posto di «libro di formule» anche nell'interfaccia; **«argentalba»** anche nella prosa.
10. **Parole comuni rimaste nella prosa** quando non indicano l'oggetto: gesso, ghiacciolo, fiammifero (nella voce di Matchstick è «tizzone ardente»), bastone da passeggio, pietrasangue, pettorale (la parte dell'armatura).
11. **Un progetto di artigianato nuovo salva il nome inglese**, vedi sopra.
12. **Ricerca col nome vecchio**: oggi non trova nulla, come nel lotto 4.
13. **Nomi senza fonte che restano**: Wounding Oil «Olio Ferente» (la runa Wounding è «Ferimento»), Ethereal «Etereo», Aeon Armor «Armatura dell'Eone» (le pietre sono «degli Eoni»).
14. **Splint = «Stecca»** (era «Lamelle»): è la stecca medica del Grand Bazaar, non un'armatura. Nome nostro, senza fonte.
15. **Augsten's Cudgel e Nightmare Cudgel = «Randello…»** (erano «Clava…»): la wiki traduce Chaplain's Cudgel «Randello del Cappellano».
16. **«Runa di Potenziamento +1»** nelle tendine e nei testi (era «Runa Potenza +1»), come «Potenziamento dell'Arma» della wiki.
17. **«resiliente +2» col valore in fondo**, come nella wiki («armatura resiliente superiore +2»). Per la runa Poderosa la wiki fa lo stesso («spada da lato poderosa +1»), ma circa 470 punti dei testi dell'app hanno il valore prima («+1 poderosa»): lasciati così, da decidere.

## Nomi più lunghi di prima (da guardare nel QA)

365 nomi si allungano. I casi da provare in inventario, Colpi e stampa, con i caratteri totali o l'aumento: Parabracci della Deviazione dei Proiettili (Superiori) (54, +17), Pietra degli Eoni (Ottagono di Quarzo Trasparente) (50), Strumenti da Scasso (Grimaldelli Nascondibili) (46), Munizione Colpo Incantato (Tipo VIII) (37), tendina «Runa di Potenziamento dell'Armatura +4» (38, +14), Scudo di Protezione dagli Incantesimi (+18), Kit di Strumenti da Scasso da Infiltrato (+15), Kit di Strumenti da Scasso (+14), Kit di Strumenti da Guaritore e di Riparazione (+13), Armatura di Cuoio di Hodag (+12), runa Mascheramento (+8).

## Da ricontrollare nel browser

A 1440 e a 375:

- inventario, negozio e scheda dell'oggetto;
- Colpi con rune («Spada d'Arme +2 (Poderosa Superiore, …)») e dettaglio del danno («Runa Poderosa»);
- tendine delle rune di arma, armatura e scudo;
- artigianato: progetto nuovo e progetto salvato con un nome vecchio;
- modali di Inventore, Campione e Alchimista;
- stampa con i nomi lunghi.

## Comandi eseguiti

Uno alla volta, sul PC.

- `npx tsc -b`: verde.
- `npx eslint` sui 190 file di codice, test e script toccati: 0 errori, 12 avvisi.
- 363 file di test che citano un nome vecchio, stanno accanto al codice toccato o leggono i testi: un rosso, corretto e rilanciato (vedi sotto).
- Altri 328 file di test che leggono i testi: due rossi, corretti e rilanciati (vedi sotto).
- Altri 133 file di test su oggetti e rune in italiano: un rosso (il nome atteso degli Strumenti da Scasso), corretto e rilanciato.
- `scheda.cert.test.ts`, solo il caso «D1 Viking…»: verde.
- Audit `testoIt`, `testoItLib`, `tabelleMano`, `k10Matrix`, `ruleCoverage`, `k9Names`: verdi.
- test:guardie: tutto verde in 503 s (6064 + 195 + 14 test). Il primo giro aveva cinque rossi, corretti. Dopo il giro verde sono cambiati solo la voce «Manacles» di `effectNamesIt.ts` e sei file di test, provati uno per uno salvo `k9Strikes.audit`.
- `check:delegato` non lanciato: con questo numero di file la riga di comando supera il limite di Windows, come nel lotto 4.

## Test visti rossi prima del fix

- Regole nuove sui testi di prima: `oggetti-nomi-precedenti` 669 testi, `rune-forme-precedenti` 458, `stocco` 55, `runa-rinforzo` 14. Sui testi di ora restano tre: l'eccezione qui sopra e due nomi di creature («Sciame di Pietre dell'Eone», Colpo «Tocco Spettrale»).
- Schede salvate: tutti i 6010 nomi italiani del catalogo di prima, versioni comprese, ripassati in `findItemBySavedName`: ognuno trova l'oggetto di allora. Tre erano omonimi già prima e trovano uno dei due.
- `test:guardie`, primo giro: `testoIt` segnava «Zohk, Runa del Ritorno», che è una runa del Fabbro delle Rune e non Returning (la regola ora la esclude); due fixture di QA attendevano «Scivolosità» e «Vischio Primevo»; una fixture salvata diceva «runa fantasma»; la guardia su «primordiale» non conosceva i tre nomi della wiki.
- `effectNamesIt.residui`: l'effetto delle manette («Effect: Manacles») tornava in inglese a schermo, perché i gradi della wiki sono nel nome («Manette Normali») e non fra parentesi. Aggiunto il nome base in `effectNamesIt.ts`.
- `WeaponsPanelLabels`: l'apostrofo di «Spada d'Arme» nell'HTML atteso. Corretto il test.
- Ricerca dei nomi di prima in tutti i `.ts`, commenti esclusi: `scheda.cert.test.ts` attendeva «Spada Lunga», `k9Strikes.audit.test.ts` saltava «Colpo di Scudo» e `verdantSeed.test.ts` controllava l'assenza di un nome che non esiste più. Corretti. I nomi vecchi rimasti sono dati di prova.
- `condizioniMaiuscole.altri`: «facilmente afferrata» è diventato «afferrato» perché la clava ora è un randello. Aggiornata la lista degli usi comuni.
- La rilettura ha trovato quello che le guardie non vedono: soggetti plurali diventati singolari, «argentoalba», citazioni senza il nome nuovo. Corretti circa 95 punti e aggiunto alla sonda il conteggio delle citazioni.

## Rilettura

Circa 345 frasi cambiate prese a caso, 371 contesti dei nomi che cambiano genere, 57 voci intere, e 241 frasi con nomi che sono anche parole comuni (baule, gessetto, nefando, scala a pioli, formulario, anatema, mutamento, fulgida…).

## Non verificato

- Suite completa, banco, `*.cert.test.ts` (salvo il caso detto sopra), audit pesanti: li lancia il coordinatore. `k9Strikes.audit.test.ts` è corretto ma non lanciato.
- Nessuna prova nel browser: le larghezze sono solo contate in caratteri. I flussi `colpo.mjs` e `rune.mjs` sono corretti ma non lanciati.
- La wiki non è stata aperta: valgono gli elenchi salvati.
- Gli oggetti che la wiki non elenca non hanno una fonte ufficiale e tengono il nome di prima, salvo il punto 5 delle scelte.

## Visto e non toccato

- Capacità, Colpi e incantesimi con un nome d'arma o di oggetto vecchio, fuori dal lotto: Club Offensive, Dogslicer Cruelty, Falchion Swipe, Manifest Bone Club, Morningstar Massacre, Release Claw (Boiling Club), Shadow Rapier, Call Glaive, Cone of Chalk, Sword Cane Duelist, Whip Tail, Secret Chest; le creature Aeon Stone Swarm; le «Rune Mutevoli» dei draghi.
- Il talento Goblin Club («Clava Goblin», `translations.ts`), come le capacità qui sopra.
- Splint, «runa potenza», «+1 resiliente» e il `<p` rotto di `oqiC4Mc5qKNCl88e`, segnalati qui nel primo giro, sono corretti: vedi «Correttivo».

## Correttivo dopo la revisione

323 testi e nomi cambiati in 13 file di dati, più tabelle delle rune, materiali, `it.ts` e un testo di stirpe.

- **Rilievi 1-8**: tutti corretti. Un testo proposto è cambiato: nel Navimagnete Elementale anche «aiutare i Navimagneti» e «La bussola può» sono diventati «aiutare i Pathfinder» e «Il navimagnete può».
- **Nomi come nella fonte**: Giusarma, Giusarma Sinuosa di Sorshen, Piede di Porco a Leva, Strumento Musicale Maneggevole / Pesante da Virtuoso, Munizione Colpo Incantato.
- **Sonda sulle descrizioni di tutti gli oggetti rinominati** (parola del nome di prima, parola inglese del nome ripetuta meno volte in italiano, nome citato da altri testi, accordi): circa 105 testi in più di quelli della revisione. Esempi: fasciature, amuleti, incensieri, lanterne, armature complete e mezze armature, «Soffio di Energia», strumenti maneggevoli. Restano le parole che in inglese non sono il nome dell'oggetto (la «lama» di una spada, le «mappe» in genere).
- **Una forma sola**: 80 testi portati a «resiliente +N», 15 a «potenziamento».
- **Guardia** `nomiOggettiPrecedenti.test.ts`: copre anche `src/utils` e `src/components`; le forme con un uso ancora giusto (Arco e Brocchiere da Guanto, Pozione di Resistenza, Guanto Chiodato, clava) sono permesse solo nelle frasi scritte per intero; nuove regole per «guisarma», «runa (di) potenza» e «+N resiliente». Sui testi di `8b80c4b69` segna 10 «guisarma», 33 «runa potenza» e 79 «+N resiliente»; ha trovato da sola cinque forme con la maiuscola e un «kit da guaritore» sfuggiti alle sonde.
- **Schede salvate**: i 6010 nomi di prima del lotto trovano ancora il loro oggetto (tre erano omonimi già prima).
- **Comandi**: 121 file di test che citano i testi cambiati o stanno in `src/i18n` (2726 test) e `test:guardie` (6064 + 195 + 14 test), verdi; `tsc -b`, eslint sui file toccati e `git diff --check` puliti. Non lanciati: suite completa, audit pesanti e banco (CI); nessuna prova nel browser; il flusso `rune.mjs` è corretto ma non lanciato.

### Ritocco dopo la verifica

- **Testi** (`0f9a4beb4`): due accordi rotti dal cambio in «foulard», sei testi con una parola di prima (Battleforger, Ancestral Embrace, Electric Eelskin, Healing Plaster, Compass (Lensatic), abilità dei Bonus Automatici) e cinque errori preesistenti.
- **«Runa di potenziamento dell'arma»**: il «di» mancava in quattro testi e, nell'ultimo passo, quattro volte in Meloth's Lifedrinker. Restano senza «di» tre elenchi di nomi di runa, dove è giusto così: «le rune Potenziamento dell'Arma (+1) e Poderosa» (Verga di Thiarvo) e «Le rune fondamentali sono *potenziamento dell'arma* e *poderosa*» (i due Anelli della Duplicazione).
- **Guardia**: cerca nella frase senza tag e nel codice senza commenti (li trova il parser di TypeScript).
- **Non aggiunti all'elenco dei nomi di prima**: gli undici nomi usati solo in `8b80c4b69`, mai pubblicati.

## Checklist

1. Test rosso prima del fix: sì, vedi sopra.
2. Stringhe in entrambe le lingue: sì, nessuna stringa nuova; cambiano solo valori italiani.
3. Nomi inglesi nell'interfaccia italiana: sì; «Falchion», «Katar» e «Astrum» sono i nomi della wiki o di prima.
4. Slug e `_id`: n.a., nessun identificatore cambia.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a., cambiano solo i nomi delle righe.
7. Dati calcolati non salvati: sì; il progetto di artigianato salva il nome inglese invece di quello italiano.
8. Desktop e mobile: gli stessi dati servono entrambe; da guardare nel QA.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi presi dagli script e dal diff.
11. Regola dal manuale: n.a., solo nomi; fonte: elenchi salvati della wiki.
12. Giro di critica: sì, vedi «Rilettura».
13. Estensione ad altri oggetti: sì, derivati, munizioni e oggetti magici col nome dell'arma.
14. Test di tutta l'area: sì, i test che citano un nome vecchio o stanno accanto al codice toccato.
15. Tutte le strade dello stesso dato: sì, nome in elenco, Colpo, dettaglio del danno, stampa, testo, collegamento, righe delle creature, scheda salvata.
16. Collisioni e doppioni: sì, `nomiDuplicati.test.ts` con la whitelist aggiornata.

## Come sono stati abbinati

La wiki non dà il nome inglese degli oggetti. Ogni riga è stata abbinata per livello, prezzo, uso e volume, e col testo dove due oggetti hanno gli stessi numeri. Gemme e oggetti d'arte seguono le tabelle del GM Core, che la wiki riporta nello stesso ordine.

La wiki copre Player Core, GM Core, i veleni di Player Core 2 e Howl of the Wild. Gli altri oggetti tengono il nome di oggi, salvo quando contengono per intero il nome di un'arma, un'armatura, una runa, un materiale o un oggetto che cambia («Stocco a Spirale» → «Spada da Lato a Spirale»).

## Abbinamenti dubbi, non applicati

| Inglese | Oggi (resta) | Wiki | Motivo |
|---|---|---|---|
| Broken Ram's Thorn | Spina dell'Ariete Spezzato | Spine di Ghiaccio | Livello 9, 150 mo e uso coincidono, ma il nome è lontano dall'inglese e quasi uguale a «Spina di Ghiaccio» (Icicle) |
| Katar | Katar | Katara / Katar | La wiki si contraddice: «Katara» nella tabella delle armi, «Katar Zanna di Shuln» in un'altra pagina |
| Tankard owned by Cayden Cailean | Boccale appartenuto a Cayden Cailean | Bracciale appartenuto a Cayden Cailean | «Tankard» è un boccale: probabile errore della wiki |
| Bloodstone Doll e i quattro Bloodstone of Arazni | Bambola di Pietrasangue, Pietrasangue di… | (solo la gemma: Eliotropio) | La wiki non ha questi oggetti e il sangue fa parte del nome |
| Bleeding Canines, Goring Horn, Constricting Whip Tail, Deadly Slashing Claws | come oggi | (nessuna riga) | Versioni potenziate degli innesti di Howl of the Wild, assenti dalla wiki |

## Tabella

Fra parentesi quadre il numero di versioni della riga (minore, moderata, superiore, tipo…): la parte fra parentesi del nome resta e si accorda col nome nuovo.

### Player Core (fonte: wiki)

| Inglese | Prima | Adesso |
|---|---|---|
| Adventurer's Pack | Zaino dell'Avventuriero | Kit dell'Avventuriero |
| Alchemist's Lab | Laboratorio dell'Alchimista | Laboratorio da Alchimista |
| Alchemist's Lab (Expanded) | Laboratorio dell'Alchimista (Espanso) | Laboratorio da Alchimista Ampliato |
| Alchemist's Toolkit | Kit dell'Alchimista | Kit di Strumenti da Alchimista |
| Artisan's Toolkit | Kit dell'Artigiano | Kit di Strumenti da Artigiano |
| Artisan's Toolkit (Sterling) | Kit dell'Artigiano (Pregiato) | Kit di Strumenti da Artigiano Pregevoli |
| Basic Crafter's Book | Libro Base dell'Artigiano | Libro dell'Artigiano Base |
| Bo Staff | Bastone Bo | Bastone Bō |
| Brass Ear | Orecchio d'Ottone | Cornetto Acustico |
| Breastplate | Corazza | Corsaletto |
| Cane | Bastone da Passeggio | Bastone Ortopedico |
| Chain Shirt | Camicia di Maglia | Giaco di Maglia |
| Chair Storage | Sedia Contenitore | Vano Portaoggetti |
| Chalk | Gesso | Gessetto |
| Chest | Forziere | Baule |
| Climbing Kit | Kit da Arrampicata | Kit da Scalata |
| Climbing Kit (Extreme) | Kit da Arrampicata (Estremo) | Kit da Scalata Estrema |
| Clothing (Cold-Weather) | Abbigliamento (Per il Freddo) | Vestiario Invernale |
| Clothing (Fine) | Abbigliamento (Pregiato) | Vestiario Raffinato |
| Clothing (High-Fashion Fine) | Abbigliamento (Pregiato alla Moda) | Vestiario Raffinato di Alta Sartoria |
| Clothing (Ordinary) | Abbigliamento (Ordinario) | Vestiario Ordinario |
| Club | Clava | Randello |
| Compass (Lensatic) | Bussola (a Lente) | Bussola con Specchio |
| Concealed Sheath | Fodero Nascosto | Fodero Occultato |
| Cookware | Utensili da Cucina | Pentolame |
| Crowbar (Levered) | Piede di Porco (a Leva) | Piede di Porco a Leva |
| Detective's Kit | Kit da Investigatore | Kit da Detective |
| Disguise Kit | Kit Travestimento | Kit da Camuffamento |
| Disguise Kit (Elite Cosmetics) | Kit Travestimento (Cosmetici Elitari) | Cosmetici d'Élite |
| Disguise Kit (Elite) | Kit Travestimento (Elitario) | Kit da Camuffamento d'Élite |
| Disguise Kit (Replacement Cosmetics) | Kit Travestimento (Cosmetici di Ricambio) | Cosmetici Sostitutivi |
| Dogslicer | Taglia-Cani | Affettacani |
| Dueling Cape | Mantello da Duello | Cappa da Duellante |
| Elven Curve Blade | Lama Ricurva Elfica | Sciabola Elfica |
| Explorer's Clothing | Abiti dell'Esploratore | Vestiti da Esploratore |
| Falchion | Falcione | Falchion |
| Filcher's Fork | Forchetta del Ladro | Forca del Borsaiolo |
| Fishing Tackle (Professional) | Attrezzatura da Pesca (Professionale) | Attrezzatura da Pesca Professionale |
| Flail | Flagello | Mazzafrusto |
| Flint and Steel | Pietra Focaia e Acciarino | Acciarino e Pietra Focaia |
| Formula Book (Blank) | Libro di Formule (Vuoto) | Formulario (Vuoto) |
| Gauntlet | Guanto Corazzato | Guanto d'Arme |
| Glaive | Glaive | Falcione |
| Gnome Flickmace | Mazzafrusta da Gnomo | Mazzafrusto Gnomesco |
| Gnome Hooked Hammer | Martello Uncinato da Gnomo | Martello-Picca Gnomesco |
| Greataxe | Ascia Bipenne | Grande Ascia |
| Greatclub | Grande Clava | Randello Pesante |
| Greatpick | Grande Piccone | Piccone Pesante |
| Guisarme | Guisarma | Giusarma |
| Halfling Sling Staff | Bastone-Fionda da Halfling | Bastone Fionda Halfling |
| Healer's Toolkit | Kit da Guaritore | Kit di Strumenti da Guaritore |
| Healer's Toolkit (Expanded) | Kit da Guaritore (Espanso) | Kit di Strumenti da Guaritore Ampliati |
| Hearing Aid | Apparecchio Acustico | Ausilio Acustico |
| Horsechopper | Tagliacavalli | Squartacavalli |
| Ladder (10-foot) | Scala (3 m) | Scala a Pioli (3 m) |
| Lantern (Bull's Eye) | Lanterna (Occhio di Bue) | Lanterna a Lente Sporgente |
| Lantern (Hooded) | Lanterna (con Cappuccio) | Lanterna Schermabile |
| Lock (Average) | Serratura (Media) | Lucchetto Normale |
| Lock (Good) | Serratura (Buona) | Lucchetto Buono |
| Lock (Poor) | Serratura (Scadente) | Lucchetto Scarso |
| Lock (Simple) | Serratura (Semplice) | Lucchetto Semplice |
| Lock (Superior) | Serratura (Superiore) | Lucchetto Superiore |
| Longsword | Spada Lunga | Spada d'Arme |
| Magical Hearing Aid | Apparecchio Acustico Magico | Ausilio Acustico Magico |
| Main-Gauche | Main-Gauche | Manosinistra |
| Manacles (Average) | Manette (Discrete) | Manette Normali |
| Manacles (Good) | Manette (Buone) | Manette Buone |
| Manacles (Poor) | Manette (Scadenti) | Manette Scarse |
| Manacles (Simple) | Manette (Semplici) | Manette Semplici |
| Manacles (Superior) | Manette (Superiori) | Manette Superiori |
| Merchant's Scale | Bilancia del Mercante | Bilancia da Mercante |
| Morningstar | Mazzafrusto | Mazza Chiodata |
| Musical Instrument (Handheld) | Strumento Musicale (Portatile) | Strumento Musicale Maneggevole |
| Musical Instrument (Heavy) | Strumento Musicale (Pesante) | Strumento Musicale Pesante |
| Musical Instrument (Virtuoso handheld) | Strumento Musicale (Virtuoso Portatile) | Strumento Musicale Maneggevole da Virtuoso |
| Musical Instrument (Virtuoso heavy) | Strumento Musicale (Virtuoso Pesante) | Strumento Musicale Pesante da Virtuoso |
| Orc Knuckle Dagger | Pugnale a Pugno d'Orco | Pugnale Tirapugni Orchesco |
| Orc Necksplitter | Spaccacollo d'Orco | Spezzacolli Orchesco |
| Parrying Scabbard | Fodero Parante | Fodero da Parata |
| Ranseur | Ranseur | Corseca |
| Rapier | Stocco | Spada da Lato |
| Religious Symbol (Silver) | Simbolo Religioso (Argento) | Simbolo Religioso d'Argento |
| Religious Symbol (Wooden) | Simbolo Religioso (Legno) | Simbolo Religioso di Legno |
| Repair Toolkit | Kit da Riparazione | Kit di Strumenti di Riparazione |
| Repair Toolkit (Superb) | Kit da Riparazione (Eccellente) | Kit di Strumenti di Riparazione Superbi |
| Sap | Sfollagente | Manganello |
| Sawtooth Saber | Sciabola a Denti di Sega | Sciabola Dentata |
| Scale Mail | Cotta di Scaglie | Corazza a Scaglie |
| Scholarly Journal | Diario Erudito | Saggio Accademico |
| Scholarly Journal Compendium | Compendio del Diario Erudito | Raccolta di Saggi Accademici |
| Shield Bash | Colpo di Scudo | Attacco con lo Scudo |
| Shield Boss | Umbone dello Scudo | Umbone per Scudo |
| Shield Spikes | Punte dello Scudo | Chiodatura per Scudo |
| Signal Whistle | Fischietto di Segnalazione | Fischietto |
| Sling Bullets | Proiettili da Fionda | Proiettili per Fionda |
| Spiked Gauntlet | Guanto Chiodato | Guanto d'Arme Chiodato |
| Spined Shield | Scudo Spinato | Scudo di Spine |
| Splint Mail | Cotta a Lamelle | Corazza a Strisce |
| Spyglass (Fine) | Cannocchiale (Fine) | Cannocchiale Raffinato |
| Starknife | Coltello Stellare | Astrum |
| Survey Map | Mappa di Rilevamento | Carta Topografica |
| Survey Map (Atlas) | Mappa di Rilevamento (Atlante) | Atlante Topografico |
| Sword Cane | Bastone a Spada | Bastone Animato |
| Ten-Foot Pole | Palo da 3 m | Palo (3 m) |
| Tent (Four-Person) | Tenda (per Quattro Persone) | Tenda per 4 Persone |
| Tent (Pavilion) | Tenda (Padiglione) | Padiglione |
| Tent (Pup) | Tenda (Piccola) | Tenda Semplice |
| Thieves' Toolkit | Kit da Ladro | Kit di Strumenti da Scasso |
| Thieves' Toolkit (Infiltrator Picks) | Kit da Ladro (Grimaldelli da Infiltrato) | Grimaldelli da Infiltrato |
| Thieves' Toolkit (Infiltrator) | Kit da Ladro (Infiltrato) | Kit di Strumenti da Scasso da Infiltrato |
| Thieves' Toolkit (Replacement Picks) | Kit da Ladro (Grimaldelli di Ricambio) | Grimaldelli di Ricambio |
| Tool (Long) | Attrezzo (Lungo) | Attrezzo Grande |
| Tool (Short) | Attrezzo (Corto) | Attrezzo Piccolo |
| Traveler's Chair | Sedia del Viaggiatore | Sedia da Viaggiatore |
| War Flail | Flagello da Guerra | Mazzafrusto da Guerra |
| Writing Set | Set da Scrittura | Kit da Scrittura |
| Writing Set (Extra Ink and Paper) | Set da Scrittura (Inchiostro e Carta Extra) | Inchiostro e Carta Aggiuntivi |

### GM Core (fonte: wiki)

| Inglese | Prima | Adesso |
|---|---|---|
| Accolade Robe [2] | Veste dell'Investitura | Veste della Lode |
| Acid Flask [4] | Fiala di Acido | Ampolla d'Acido |
| Aeon Stone [35] | Pietra dell'Eone | Pietra degli Eoni |
| Alacritous Horseshoes [2] | Ferri dell'Alacrità | Ferri Alacri |
| Alloy Orb [5] | Sfera di Lega | Sfera in Lega |
| Animal Staff [3] | Bastone Animale | Bastone degli Animali |
| Antiplague [4] | Antipeste | Antiepidemico |
| Armbands of Athleticism [2] | Bracciali dell'Atletismo | Fasce dell'Atleticità |
| Bag of Weasels | Sacco di Donnole | Borsa delle Donnole |
| Bands of Force [3] | Fasce di Forza | Fasce della Forza |
| Beacon Shot | Colpo Faro | Proiettile Faro |
| Belt of Long Life | Cintura della Lunga Vita | Cintura della Vita Lunga |
| Bloodletting Kukri | Kukri Dissanguante | Kukri del Salasso |
| Bloodseeker Beak [2] | Becco Cercasangue | Rostro del Cacciasangue |
| Bomber's Eye Elixir [2] | Elisir dell'Occhio del Bombardiere | Elisir del Bombarolo |
| Bracers of Missile Deflection [2] | Bracciali Deviaproiettili | Parabracci della Deviazione dei Proiettili |
| Bracers of Strength | Bracciali della Forza | Parabracci della Forza |
| Bravo's Brew [3] | Infuso del Bravo | Birra del Coraggio |
| Brilliant [2] | Brillante | Fulgida |
| Channel Protection Amulet | Amuleto di Protezione dalla Canalizzazione | Amuleto Incanalatore di Protezione |
| Charlatan's Cape | Mantello del Ciarlatano | Cappa del Ciarlatano |
| Choker of Elocution [2] | Girocollo dell'Eloquenza | Girocollo dell'Eloquio |
| Clandestine Cloak [2] | Mantello Clandestino | Mantello del Clandestino |
| Clawed Bracers | Bracciali ad Artigli | Parabracci Artigliati |
| Climbing Bolt | Quadrello da Scalata | Dardo dell'Arrampicata |
| Cloud Pouch | Sacchetto delle Nuvole | Borsa delle Nuvole |
| Collar of Inconspicuousness | Collare della Discrezione | Collare dell'Irrilevanza |
| Corrosive [2] | Corrosivo | Corrosiva |
| Countering Charm [3] | Amuleto Contrastante | Amuleto del Contrasto |
| Crafter's Eyepiece [2] | Lente dell'Artigiano | Oculare dell'Artigiano |
| Crown of Witchcraft [2] | Corona della Stregoneria | Corona del Maleficio |
| Dancing Scarf [2] | Sciarpa Danzante | Foulard Danzante |
| Daredevil Boots [2] | Stivali dello Spericolato | Stivali Impavidi |
| Darkvision Elixir [3] | Elisir di Scurovisione | Elisir della Scurovisione |
| Dazing Coil | Spira Stordente | Bobina Stordente |
| Devoted Vestments | Paramenti Devoti | Tonaca della Devozione |
| Dispelling Sliver | Scheggia Dissolvente | Frammento Dissolvente |
| Doubling Rings [2] | Anelli del Raddoppio | Anelli della Duplicazione |
| Dragon Turtle Scale [2] | Scaglia di Tartaruga Drago | Scaglia di Testuggine Dragona |
| Dragonslayer's Shield | Scudo dell'Ammazzadraghi | Scudo dello Sterminatore di Draghi |
| Dread Ampoule [4] | Fiala del Terrore | Ampolla Terrificante |
| Dread Blindfold | Benda del Terrore | Benda Terrificante |
| Eagle Eye Elixir [4] | Elisir Occhio d'Aquila | Elisir dell'Occhio d'Aquila |
| Earthglide Cloak | Mantello Scivolaterra | Mantello dello Scavatore |
| Effervescent Ampoule | Fiala Effervescente | Ampolla Effervescente |
| Electric Eelskin | Pelle d'Anguilla Elettrica | Pelle di Anguilla Elettrica |
| Elixir of Life [6] | Elisir di Vita | Elisir della Vita |
| Energy Breath Potion [15] | Pozione di Soffio Energetico | Pozione di Soffio di Energia |
| Energy-Resistant [2] | Resistente all'Energia | Resistenza all'Energia |
| Everlight Crystal | Cristallo Sempreluce | Cristallo di Luce Eterna |
| Explorer's Yurt | Yurta dell'Esploratore | Yurta da Esploratore |
| Explosive Ammunition [2] | Munizioni Esplosive | Munizione Esplosiva |
| Extending [2] | Allungabile | Estendente |
| Eye of Apprehension | Occhio dell'Apprensione | Occhio dell'Inquietudine |
| Fade Band | Fascia Evanescente | Nastro dello Svanire |
| Feather Step Stone | Pietra del Passo Piumato | Pietra del Passo Morbido |
| Fighter's Fork | Forchetta del Combattente | Forcone del Guerriero |
| Frozen Lava | Lava Ghiacciata | Lava Congelata |
| Gallows Tooth | Dente della Forca | Dente dell'Impiccato |
| Gecko Potion | Pozione di Geco | Pozione del Geco |
| Ghost Ammunition | Munizioni Spettrali | Munizione Fantasma |
| Ghost Dust | Polvere Spettrale | Polvere di Fantasma |
| Ghost Touch | Tocco Spettrale | Tocco Fantasma |
| Gloom Blade | Lama Cupa | Lama Tenebrosa |
| Glow Rod | Bastoncino Luminoso | Verga Luminosa |
| Gorget of the Primal Roar | Gorgiera del Ruggito Primevo | Gorgiera del Ruggito Primordiale |
| Grievous | Straziante | Atroce |
| Grim Trophy [2] | Trofeo Funesto | Trofeo Macabro |
| Handwraps of Mighty Blows | Fasciature dei Colpi Potenti | Fasciature dei Colpi Possenti |
| Headwrap of Wisdom | Turbante della Saggezza | Fascia della Saggezza |
| Healing Potion [5] | Pozione Curativa | Pozione Guaritrice |
| Hellfire Boots | Stivali del Fuoco Infernale | Stivali di Fuoco Infernale |
| Holy | Sacro | Sacra |
| Humbug Pocket [2] | Tasca dell'Imbroglio | Tasca Truccata |
| Icicle | Ghiacciolo | Spina di Ghiaccio |
| Inexplicable Apparatus | Apparato Inspiegabile | Apparato Inesplicabile |
| Lodestone Shield | Scudo di Magnetite | Scudo Magnetico |
| Lover's Gloves | Guanti dell'Innamorato | Guanti dell'Amante |
| Madcap Top | Trottola Scatenata | Trottola Pazza |
| Masquerade Scarf [2] | Sciarpa da Mascherata | Foulard del Travestimento |
| Matchstick | Fiammifero | Tizzone Ardente |
| Mending Lattice | Reticolo Riparatore | Reticolo di Riparazione |
| Mesmerizing Opal | Opale Ipnotico | Opale Mesmerizzante |
| Mistform Elixir [3] | Elisir di Forma Nebbiosa | Elisir della Forma di Nebbia |
| Moonlit Chain | Catena Lunare | Cotta di Maglia Lunare |
| Murderer's Knot | Nodo dell'Assassino | Nodo dell'Omicida |
| Necklace of Allure | Collana della Seduzione | Collana del Fascino |
| Nectar of Purification | Nettare della Purificazione | Nettare di Purificazione |
| Oak Potion | Pozione di Quercia | Pozione della Quercia |
| Oil of Animation | Olio di Animazione | Olio dell'Animazione |
| Oil of Keen Edges | Olio dei Tagli Affilati | Olio delle Estremità Affilate |
| Oil of Mending | Olio di Riparazione | Olio della Riparazione |
| Oil of Potency [3] | Olio di Potenziamento | Olio della Potenza |
| Oil of Repulsion | Olio della Repulsione | Olio Respingente |
| Oil of Unlife [5] | Olio di Non-Vita | Olio di Non Vita |
| Penetrating Ammunition | Munizioni Penetranti | Munizione Penetrante |
| Persona Mask [2] | Maschera della Persona | Maschera dell'Impersonazione |
| Potency Crystal [3] | Cristallo di Potenza | Cristallo della Potenza |
| Potion of Flying [2] | Pozione di Volo | Pozione del Volare |
| Potion of Leaping | Pozione del Balzo | Pozione del Saltare |
| Potion of Resistance [3] | Pozione di Resistenza | Pozione della Resistenza |
| Potion of Swimming [2] | Pozione del Nuoto | Pozione del Nuotare |
| Potion of Truespeech | Pozione della Vera Parola | Pozione di Lingua Primeva |
| Potion of Undetectability | Pozione di Non Individuabilità | Pozione dell'Irrintracciabilità |
| Potion of Water Breathing | Pozione di Respirazione Acquatica | Pozione del Respirare Sott'Acqua |
| Primeval Mistletoe [2] | Vischio Primevo | Vischio Primordiale |
| Quickstrike | Colpo Rapido | Colpo Fulmineo |
| Raiment | Veste | Mascheramento |
| Ready [2] | Pronto | Prontezza |
| Reinforcing Rune [6] | Runa di Rinforzo | Runa Rinforzante |
| Retribution Axe | Ascia della Retribuzione | Ascia del Castigo |
| Returning | Ritorno | Ritornante |
| Ring of Climbing | Anello dell'Arrampicata | Anello della Scalata |
| Ring of Lies | Anello delle Bugie | Anello delle Menzogne |
| Ring of Swimming | Anello del Nuoto | Anello del Nuotare |
| Salve of Antiparalysis [2] | Unguento Antiparalisi | Unguento dell'Antiparalisi |
| Savior Spike | Punta del Salvatore | Borchia della Salvezza |
| Sea Touch Elixir [3] | Elisir del Tocco Marino | Elisir del Tocco del Mare |
| Searing Blade [2] | Lama Ustionante | Lingua di Fuoco |
| Serpent Dagger | Pugnale del Serpente | Pugnale Serpente |
| Serum of Sex Shift | Siero di Mutamento di Sesso | Siero del Cambio di Sesso |
| Shadow Signet | Sigillo d'Ombra | Sigillo dell'Ombra |
| Shark Tooth Charm | Amuleto di Dente di Squalo | Amuleto del Dente di Squalo |
| Shifting | Mutevolezza | Mutamento |
| Shining Ammunition | Munizioni Splendenti | Munizione Luminescente |
| Shock [2] | Scossa | Folgorante |
| Shrinking Potion [2] | Pozione di Rimpicciolimento | Pozione Restringente |
| Silver Salve | Unguento d'Argento | Unguento Argenteo |
| Size-Changing | Cambio di Taglia | Cambia-Taglia |
| Skeleton Key [2] | Chiave Universale | Passe-Partout |
| Slates of Distant Letters | Lavagnette di Lettere Lontane | Lavagne delle Lettere Distanti |
| Sleeves of Storage [2] | Maniche di Stivaggio | Maniche Immagazzinanti |
| Slick [3] | Scivolosità | Scivolosa |
| Smoke Ball [2] | Palla di Fumo | Sfera Fumogena |
| Spacious Pouch [4] | Borsa Capiente | Borsa Spaziosa |
| Spell Reservoir | Serbatoio Magico | Riserva di Incantesimi |
| Spellguard Shield | Scudo Difesa Magica | Scudo di Protezione dagli Incantesimi |
| Spellstrike Ammunition [9] | Munizioni Colpo Magico | Munizione Colpo Incantato |
| Staff of Healing [4] | Bastone di Guarigione | Bastone della Guarigione |
| Staff of Summoning [3] | Bastone della Convocazione | Bastone dell'Evocazione |
| Staff of the Unblinking Eye [3] | Bastone dell'Occhio Infallibile | Bastone dell'Occhio Spalancato |
| Stone Fist Elixir | Elisir Pugno di Pietra | Elisir del Pugno di Pietra |
| Storm Flash [2] | Lampo della Tempesta | Lampo di Tempesta |
| Striking [3] | Colpo Potente | Poderosa |
| Swift Block Cabochon | Cabochon del Blocco Rapido | Cabochon del Bloccaggio Rapido |
| Thurible of Revelation [3] | Turibolo della Rivelazione | Incensiere della Rivelazione |
| Tideplate | Piastra delle Maree | Corazza di Marea |
| Time Shield Potion | Pozione dello Scudo del Tempo | Pozione di Scudo Temporale |
| Traveler's Any-Tool | Strumento Universale del Viaggiatore | Multiuso del Viaggiatore |
| Truesight Potion | Pozione della Vista Verace | Pozione della Visione del Vero |
| Twining Staff | Bastone Avvolgente | Bastone Attorcigliato |
| Unholy | Sacrilego | Sacrilega |
| Vanishing Coin | Moneta Evanescente | Moneta della Sparizione |
| Vine Arrow | Freccia di Liana | Freccia Rampicante |
| Viper's Fang | Zanna della Vipera | Zanna di Vipera |
| Voyager's Pack | Zaino dell'Esploratore | Zaino del Viaggiatore |
| Walking Cauldron | Calderone Ambulante | Calderone Semovente |
| Wayfinder | Trovastrada | Navimagnete |
| Winged [2] | Alato | Alata |
| Wounding | Ferente | Ferimento |

### Player Core 2, veleni (fonte: wiki)

| Inglese | Prima | Adesso |
|---|---|---|
| Black Adder Venom | Veleno di Vipera Nera | Veleno di Aspide Nera |
| Blightburn Resin | Resina Ustione di Pestilenza | Resina di Malofuoco |
| Brimstone Fumes | Esalazioni di Zolfo | Vapori Sulfurei |
| Deathcap Powder | Polvere di Amanita | Polvere di Tignosa Verdognola |
| Fearflower Nectar | Nettare di Fiorpaura | Nettare del Fiore della Paura |
| Giant Centipede Venom | Veleno del Centopiedi Gigante | Veleno di Scolopendra Gigante |
| Giant Scorpion Venom | Veleno dello Scorpione Gigante | Veleno di Scorpione Gigante |
| Lethargy Poison | Veleno di Letargia | Veleno Letargico |
| Mindfog Mist | Nebbia Annebbiante della Mente | Foschia Annebbia Mente |
| Slumber Wine | Vino del Sonno | Vino del Torpore |
| Wolfsbane | Aconito | Strozzalupo |

### Howl of the Wild (fonte: wiki)

| Inglese | Prima | Adesso |
|---|---|---|
| Alicorn Hair | Crine d'Alicorno | Crine di Alicorno |
| Alicorn Trigger | Grilletto d'Alicorno | Jezail di Alicorno |
| Alluring Lantern | Lanterna Ammaliatrice | Lanterna Adescante |
| Amphisbaena Handwraps | Fasce alle Mani dell'Anfisbena | Fasciature di Anfesibena |
| Amphisbaena Spittle | Sputo d'Anfisbena | Saliva di Anfesibena |
| Amulet of the Hellcat | Amuleto della Gatta Infernale | Amuleto del Gatto Infernale |
| Animal Blind | Capanno per Animali | Tenda Animale |
| Animal Call | Richiamo Animale | Richiamo per Animali |
| Ankhrav Duster | Spolveratore Ankhrav | Tirapugni Ankhrav |
| Arctic Worm Chitin Shield | Scudo di Chitina del Verme Artico | Scudo di Chitina di Verme Artico |
| Aroma Concealer | Celatore d'Aroma | Nascondi-Odore |
| Atmospheric Breathing Suit | Tuta Respiratoria Atmosferica | Tuta di Respirazione Atmosferica |
| Black Scorpion Stingmace | Mazza-Pungiglione dello Scorpione Nero | Mazza-Pungiglione di Scorpione Nero |
| Bloodgorger Scythe | Falce Ingordasangue | Falce Sanguisuga |
| Bristling Spines [3] | Spine Ispide | Spine Irte |
| Catch Pole | Bastone Acchiappa | Asta da Cattura |
| Catoblepas Maul | Maglio del Catoblepa | Maglio di Catoblepa |
| Cauthooj Bagpipes | Cornamusa Cauthooj | Cornamusa del Cauthooj |
| Chaos Falcon Feather | Piuma del Falco del Caos | Piuma di Falco del Caos |
| Chimera Flail | Flagello della Chimera | Mazzafrusto Chimerico |
| Clothing (Desert) | Abbigliamento (Per il Deserto) | Vestiario da Deserto |
| Constricting Meteor | Meteora Costrittiva | Meteora Stritolante |
| Dischoran Rubble | Macerie Dischorane | Detriti Dischoran |
| Echo Receptors | Recettori d'Eco | Ecorecettori |
| Flash Beetle Lantern | Lanterna dello Scarabeo Lampo | Lanterna di Scarabeo Lampo |
| Giant Catch Pole | Bastone Acchiappagiganti | Asta da Cattura Gigante |
| Giant Squid Lash | Frusta del Calamaro Gigante | Frusta di Calamaro Gigante |
| Gliding Membranes [2] | Membrane Plananti | Membrane da Planata |
| Hippopotamus Klar | Klar da Ippopotamo | Klar dell'Ippopotamo |
| Hive Mother Bottle | Fiala della Madre dell'Alveare | Madre dell'Alveare in Bottiglia |
| Hodag Leather | Cuoio di Hodag | Armatura di Cuoio di Hodag |
| Kirin Echo Chime | Campanella dell'Eco del Kirin | Campanella Riecheggiante del Kirin |
| Kushtaka Relic | Reliquia del Kushtaka | Reliquia Kushtaka |
| Land-delver's Chair | Sedia dello Scavatore | Sedia da Esploratore Terrestre |
| Leydroth Spellbreaker | Spezzaincantesimi di Leydroth | Spezzaincantesimi Leydroth |
| Mamlambo Scale | Scaglia di Mamlambo | Corazza a Scaglie di Mamlambo |
| Mantis Plate | Piastre della Mantide | Armatura Completa della Mantide |
| Ogre Spider Filament | Filamento di Ragno Orco | Filamento di Ragno Ogre |
| Oilskin Pouch | Borsa Impermeabile | Astuccio in Tela Cerata |
| Pallesthetic Mutagen | Mutageno Pallestesico | Mutageno Pallestetico |
| Pelagic Helmet | Elmo Pelagico | Casco Pelagico |
| Pheromone Flare [3] | Bagliore di Feromoni | Nebulizzatore Feromonico |
| Portable Animal Blind | Capanno Portatile per Animali | Tenda Animale Portatile |
| Sifting Pan | Bacinella da Setaccio | Padella Setacciatrice |
| Silvered Marp Fur | Pelliccia di Marp Argentata | Pelliccia di Marp dell'Argento |
| Skyfisher Vapors | Vapori del Pescatore del Cielo | Vapori di Pescatrice Volante |
| Splithead Bow | Arco Spaccatesta | Arco Spiccateste |
| Sportlebore Capsule | Capsula Sportlebore | Capsula di Sportlebore |
| Spry Sinews [2] | Tendini Agili | Tendini Flessibili |
| Squid Ink Sac | Sacca d'Inchiostro di Calamaro | Sacca d'Inchiostro del Calamaro |
| Superior Catch Pole | Bastone Acchiappatore Superiore | Asta da Cattura Superiore |
| Swooping Wings | Ali in Picchiata | Ali da Picchiata |
| Tarantula Ampoule | Fiala di Tarantola | Ampolla della Tarantola |
| Tatzlwyrm's Gasp | Respiro del Tatzlwyrm | Fiato di Tatzlwyrm |
| Tracking Tag | Etichetta di Tracciamento | Localizzatore |
| Trollhound Pick | Piccone del Trollhound | Piccone del Segugio Troll |
| Trundle Wheel | Ruota Rotolante | Ruota di Misurazione |
| Tubeworm Gland | Ghiandola del Verme Tubicolo | Ghiandola di Spirografo |
| Venom Glands | Ghiandole Velenifere | Ghiandole Velenose |
| Viperous Elixir [3] | Elisir Vipereo | Elisir della Vipera |
| Wemmuth Trinket | Ninnolo di Wemmuth | Ninnolo Wemmuth |
| Whip Tail | Coda a Frusta | Coda-Frusta |
| Whip-Tongue Sling | Fionda a Lingua di Frusta | Fionda Frusta-Lingua |
| Witchwarg Fur | Pelliccia di Witchwarg | Pelliccia di Stregowarg |

### Gemme e oggetti d'arte (fonte: wiki)

| Inglese | Prima | Adesso |
|---|---|---|
| Alabaster and obsidian game set | Set da Gioco in Alabastro e Ossidiana | Set da gioco di alabastro e ossidiana |
| Alabaster idol | Idolo d'Alabastro | Idolo di alabastro |
| Amphora with lavish scenes | Anfora con Scene Lussuose | Anfora con scene sfarzose |
| Bloodstone | Pietrasangue | Eliotropio |
| Brass anklet | Cavigliera d'Ottone | Cavigliera di ottone |
| Brass scepter with amethyst head | Scettro d'ottone con testa d'ametista | Scettro di ottone con testa di ametista |
| Brass statuette of a bull | Statuetta di toro in ottone | Statuetta di ottone di un toro |
| Bronze brazier with Asmodean artwork | Braciere di bronzo con decorazioni asmodee | Braciere di bronzo con illustrazione asmodeana |
| Bronze chalice with bloodstones | Calice di bronzo con pietrasangue | Calice di bronzo con eliotropi |
| Carved wooden game set | Set da gioco in legno intagliato | Set da gioco di legno intagliato |
| Ceremonial dagger with onyx hilt | Pugnale cerimoniale con elsa di onice | Pugnale cerimoniale con elsa d'onice |
| Ceremonial shortsword with spinels | Spadino cerimoniale con spinelli | Spada corta cerimoniale con spinelli |
| Chandelier crafted from dreams | Lampadario forgiato con i sogni | Candeliere forgiato nei sogni |
| Chrysoberyl symbol of an evil eye | Simbolo di crisoberillo dell'occhio malvagio | Simbolo di crisoberillo di un occhio malvagio |
| Colorful pastoral tapestry | Arazzo pastorale colorato | Arazzo bucolico colorato |
| Copper and spinel puzzle box | Scatola-enigma di rame e spinelli | Scatola rompicapo di rame e spinello |
| Copper statuette of a salamander | Statuetta di salamandra in rame | Statuetta di rame di una salamandra |
| Coral idol of an elemental lord | Idolo corallino di un signore elementale | Idolo di corallo di un signore elementale |
| Crystal dinner set, fine silverware | Servizio da pranzo di cristallo, posateria pregiata | Servizio da tavola di cristallo, argenteria fine |
| Diamond ring with platinum band | Anello di diamante con fascia di platino | Anello di diamanti con fascetta di platino |
| Diamond, large | Diamante, grande | Diamante grande |
| Diamond, small | Diamante, piccolo | Diamante piccolo |
| Duskwood violin by a legend | Violino di Legno Crepuscolare di una leggenda | Violino di legno crepuscolare di una leggenda |
| Emerald, brilliant green | Smeraldo, verde brillante | Smeraldo verde brillante |
| Enormous chryselephantine sculpture by a legend | Enorme scultura crisoelefantina di una leggenda | Enorme scultura criselefantina di una leggenda |
| Famous portrait by a master | Celebre ritratto di un maestro | Famoso ritratto di un maestro |
| Fine gold spyglass | Cannocchiale d'oro pregiato | Raffinato cannocchiale d'oro |
| Gold and opal bracelet | Bracciale d'oro e opale | Braccialetto d'oro e opale |
| Gold dragon statuette | Statuetta di drago d'oro | Statuetta d'oro di un drago |
| Gold mask of a high priest | Maschera d'oro di un alto sacerdote | Maschera d'oro di un sommo sacerdote |
| Gold rapier with amethysts | Stocco d'oro con ametiste | Spada da lato d'oro con ametiste |
| Hand mirror with decorated frame | Specchio a mano con cornice decorata | Specchietto con cornice decorata |
| Intricate silver and gold music box | Intricato carillon d'argento e oro | Carillon d'argento e oro lavorati |
| Jet and white gold game set | Set da gioco in giaietto e oro bianco | Set da gioco di giaietto e oro bianco |
| Jewel‑encrusted gold altar | Altare d'oro incastonato di gioielli | Altare d'oro con gemme |
| Jeweled dawnsilver crown | Corona gioiellata di argento dell'alba | Corona di argentalba con gemme |
| Jeweled gold puzzle box | Scatola enigma d'oro ingioiellata | Scatola rompicapo d'oro ingioiellata |
| Jeweled orrery of the planes | Orrery gioiellato dei piani | Planetario con gemme dei piani |
| Life‑size sculpture by an expert | Scultura a grandezza naturale di un esperto | Scultura a grandezza reale di un esperto |
| Living flame shaped into a phoenix | Fiamma viva modellata a fenice | Fiamma vivente a forma di fenice |
| Major Painting by a Legend | Dipinto Maggiore di una Leggenda | Dipinto maggiore di una leggenda |
| Moonstone and onyx game set | Set da Gioco in Pietra di Luna e Onice | Set da gioco di pietra di luna e onice |
| Parade armor with flourishes | Armatura da parata con ghirigori | Armatura da parata con decorazioni |
| Pearl, black | Perla, nera | Perla nera |
| Pearl, irregular freshwater | Perla, d'acqua dolce irregolare | Perla irregolare d'acqua dolce |
| Pearl, saltwater | Perla, d'acqua salata | Perla d'acqua salata |
| Phasing ether silk tapestry | Arazzo di Seta Eterea Sfasante | Arazzo sfasante di seta d'etere |
| Plain brass censer | Turibolo di ottone semplice | Semplice incensiere di ottone |
| Platinum dragon statuette | Statuetta di drago di platino | Statuetta di platino di un drago |
| Platinum‑framed monocle | Monocolo con cornice di platino | Monocolo con montatura di platino |
| Quality painting by an unknown | Dipinto di qualità di un anonimo | Dipinto di qualità di uno sconosciuto |
| Quality sculpture by an unknown | Scultura di qualità di un anonimo | Scultura di qualità di uno sconosciuto |
| Ruby, large | Rubino, grande | Rubino grande |
| Ruby, small | Rubino, piccolo | Rubino piccolo |
| Saint's bone with lost scriptures | Osso di santo con scritture perdute | Osso di un santo con scritture perdute |
| Scrimshaw whale bone | Osso di balena intagliato | Osso di balena inciso |
| Silver coronet with peridots | Corona d'argento con peridoti | Coroncina d'argento con peridoti |
| Silver flagon inscribed with fields | Boccale d'argento inciso con campi | Fiasca d'argento incisa con prati |
| Silver statuette of a raven | Statuetta d'argento di corvo | Statuetta d'argento di un corvo |
| Simple silver circlet | Diadema d'argento semplice | Semplice cerchietto d'argento |
| Solidified Moment of Time | Istante del Tempo Solidificato | Momento solidificato nel tempo |
| Spinel, deep blue | Spinello, blu profondo | Spinello blu profondo |
| Spinel, red or green | Spinello, rosso o verde | Spinello rosso o verde |
| Splendid lyre of world‑famous lyrist | Lira Splendida del Liutista di fama mondiale | Splendida lira di un poeta lirico di fama mondiale |
| Star sapphire necklace | Collana di Zaffiro Stellato | Collana con zaffiro stellato |
| Thought Lens of Astral Essence | Lente del Pensiero dell'Essenza Astrale | Lenti del pensiero di essenza astrale |
| Towering sculpture by a master | Scultura Torreggiante di un Maestro | Scultura imponente di un maestro |
| Virtuoso silver flute | Flauto d'Argento da Virtuoso | Flauto d'argento da virtuoso |
| Wide landscape by an expert | Ampio paesaggio di un esperto | Grande paesaggio di un esperto |

### Senza riga nella wiki: il nome contiene quello di un oggetto che cambia

| Inglese | Prima | Adesso |
|---|---|---|
| Alchemical Gauntlet | Guanto Alchemico | Guanto d'Arme Alchemico |
| Archaic Wayfinder | Trovastrada Arcaico | Navimagnete Arcaico |
| Augsten's Cudgel | Clava di Augsten | Randello di Augsten |
| Bi-Resonant Wayfinder | Trovastrada Birisonante | Navimagnete Birisonante |
| Bladed Gauntlet | Guanto a Lame | Guanto d'Arme a Lame |
| Blessed Lantern Flail | Flagello a Lanterna Benedetto | Mazzafrusto a Lanterna Benedetto |
| Breastplate of the Mountain | Corazza della Montagna | Corsaletto della Montagna |
| Brilliant Rapier | Stocco Brillante | Spada da Lato Fulgida |
| Chronicler Wayfinder | Trovastrada del Cronista | Navimagnete del Cronista |
| Cinderclaw Gauntlet | Guanto Artiglio di Cenere | Guanto d'Arme Artiglio di Cenere |
| Clubhead Poison | Veleno per Clava | Veleno per Randello |
| Conflagration Club | Clava della Conflagrazione | Randello della Conflagrazione |
| Dawnsilver Chunk | Frammento di Argento dell'Alba | Frammento di Argentalba |
| Dawnsilver Ingot | Lingotto di Argento dell'Alba | Lingotto di Argentalba |
| Dawnsilver Tree | Albero di Argento dell'Alba | Albero di Argentalba |
| Dragon Handwraps | Fasce da Pugno di Drago | Fasciature di Drago |
| Dragonscale Bo Staff | Bastone Bo di Scaglie di Drago | Bastone Bō di Scaglie di Drago |
| Dragontooth Club | Clava di Dente di Drago | Randello di Dente di Drago |
| Elemental Wayfinder [4] | Bussola Elementale | Navimagnete Elementale |
| Eternal Eruption of Droskar's Crag | Eruzione Eterna di Droskar's Crag | Eruzione Eterna della Rupe di Droskar |
| Eternal Eruption of Mhar Massif | Eruzione Eterna di Mhar Massif | Eruzione Eterna del Massiccio di Mhar |
| Eternal Eruption of Pale Mountain | Eruzione Eterna di Pale Mountain | Eruzione Eterna del Monte Pallido |
| Experimental Clothing | Abiti Sperimentali | Vestiario Sperimentale |
| Explosive Dogslicer | Tagliacani Esplosivo | Affettacani Esplosivo |
| Exquisite Sword Cane | Bastone da Spada Raffinato | Bastone Animato Raffinato |
| Exquisite Sword Cane Sheath | Fodero del Bastone da Spada Raffinato | Fodero del Bastone Animato Raffinato |
| Fashionable Wayfinder | Trovastrada alla Moda | Navimagnete alla Moda |
| Feather Token (Chest) (Ammunition) | Gettone Piuma (Forziere) (Munizioni) | Gettone Piuma (Baule) (Munizioni) |
| Feather Token (Ladder) (Ammunition) | Gettone Piuma (Scala) (Munizioni) | Gettone Piuma (Scala a Pioli) (Munizioni) |
| Folding Ladder | Scala Pieghevole | Scala a Pioli Pieghevole |
| Four-Ways Dogslicer | Tagliacani a Quattro Vie | Affettacani a Quattro Vie |
| Frozen Lava of… [7] | Lava Ghiacciata di… | Lava Congelata di… |
| Gauntlet Bow | Arco da Guanto | Arco da Guanto d'Arme |
| Gauntlet Buckler | Brocchiere da Guanto | Brocchiere da Guanto d'Arme |
| Glaive of the Artist | Glaive dell'Artista | Falcione dell'Artista |
| Guiding Starknife | Stelletta Guida | Astrum Guida |
| Hellknight Breastplate | Corazza dei Cavalieri Infernali | Corsaletto dei Cavalieri Infernali |
| Homeward Wayfinder | Trovastrada del Ritorno | Navimagnete del Ritorno |
| Hummingbird Wayfinder | Trovastrada del Colibrì | Navimagnete del Colibrì |
| Hydra Head Club | Clava a Testa d'Idra | Randello a Testa d'Idra |
| Invisible Chain Shirt | Camicia di Maglia Invisibile | Giaco di Maglia Invisibile |
| Juggling Club | Clava da Giocoliere | Randello da Giocoliere |
| Kilted Breastplate | Corazza con Gonnellino | Corsaletto con Gonnellino |
| Kinetic Club | Clava Cinetica | Randello Cinetico |
| Lamellar Breastplate | Corazza a Lamelle | Corsaletto a Lamelle |
| Mariner's Splint | Armatura a Lamelle del Marinaio | Corazza a Strisce del Marinaio |
| Marvelous Miniature (Chest) | Miniatura Meravigliosa (Forziere) | Miniatura Meravigliosa (Baule) |
| Marvelous Miniature (Ladder) | Miniatura Meravigliosa (Scala) | Miniatura Meravigliosa (Scala a Pioli) |
| Mythic Striking | Colpo Potente (Mitico) | Poderosa (Mitica) |
| Nightmare Cudgel | Clava dell'Incubo | Randello dell'Incubo |
| Numerian Steel Breastplate | Corazza in Acciaio Numeriano | Corsaletto in Acciaio Numeriano |
| Pantograph Gauntlet | Guanto a Pantografo | Guanto d'Arme a Pantografo |
| Piston Gauntlets | Guanti a Pistone | Guanti d'Arme a Pistone |
| Powered Full Plate | Corazza Completa Potenziata | Armatura Completa Potenziata |
| Rapier Pistol | Pistola Stocco | Pistola Spada da Lato |
| Razmiri Wayfinder | Bussola di Razmiri | Navimagnete di Razmiri |
| Rebounding Breastplate | Corazza Rimbalzante | Corsaletto Rimbalzante |
| Rending Gauntlets [3] | Guanti Laceranti | Guanti d'Arme Laceranti |
| Returning Starknife | Coltello Stellare Ritornante | Astrum Ritornante |
| Rounds (Dawnsilver Tree) | Munizioni (Albero d'Argento dell'Alba) | Munizioni (Albero di Argentalba) |
| Rounds (Explosive Dogslicer) | Munizioni (Taglia-cani Esplosivo) | Munizioni (Affettacani Esplosivo) |
| Rounds (Rapier Pistol) | Munizioni (Pistola Stocco) | Munizioni (Pistola Spada da Lato) |
| Scalding Gauntlets [4] | Guanti Scottanti | Guanti d'Arme Scottanti |
| Sealing Chest [4] | Forziere Sigillato | Baule Sigillato |
| Shining Wayfinder | Cercavia Splendente | Navimagnete Splendente |
| Sorshen's Sinuous Guisarme | Guisarme Sinuosa di Sorshen | Giusarma Sinuosa di Sorshen |
| Spiral Rapier | Stocco a Spirale | Spada da Lato a Spirale |
| Tear-Away Clothing | Abiti Strappabili | Vestiario Strappabile |
| Thieves' Tools (Concealable) | Attrezzi da Ladro (Nascondibili) | Strumenti da Scasso (Nascondibili) |
| Thieves' Tools (Concealable Picks) | Attrezzi da Ladro (Grimaldelli Nascondibili) | Strumenti da Scasso (Grimaldelli Nascondibili) |
| Tulgey Wood Breastplate [2] | Pettorale del Bosco Tulgey | Corsaletto del Bosco Tulgey |
| Vampire-Fang Morningstar | Morningstar Zanna di Vampiro | Mazza Chiodata Zanna di Vampiro |
| Vanishing Wayfinder | Trovastrada Evanescente | Navimagnete Evanescente |
| Viper Rapier | Stocco della Vipera | Spada da Lato della Vipera |
| Wayfinder of Rescue | Trovastrada del Soccorso | Navimagnete del Soccorso |
| Wooden Breastplate | Corazza di Legno | Corsaletto di Legno |

### Rimandi dei lotti precedenti (fonte: glossario)

| Inglese | Prima | Adesso |
|---|---|---|
| Bane | Flagello | Anatema |
| Bane Ammunition [3] | Munizioni Flagello | Munizioni Anatema |
| Bane Oil | Olio Flagello | Olio Anatema |
| Fiend's Hunger | Fame del Demone | Fame del Nefando |
| Fiendbreaker [2] | Spezzademoni | Spezzanefandi |
| Fiendish Teleportation | Teletrasporto Infernale | Teletrasporto Nefando |
| Fiendsbane Shield | Scudo Spezzademoni | Scudo Spezzanefandi |
| Standard of the Primeval Howl | Stendardo dell'Ululato Primevo | Stendardo dell'Ululato Primordiale |
| The Fiend | Il Demone | Il Nefando |

### Cambiati per non avere due oggetti con lo stesso nome

| Inglese | Prima | Adesso | Perché |
|---|---|---|---|
| Magnetic Shield | Scudo Magnetico | Scudo Elettromagnetico | «Scudo Magnetico» è il nome ufficiale di Lodestone Shield; il testo dice che diventa un elettromagnete |
| Nightstick | Manganello | Sfollagente | «Manganello» è il nome ufficiale di Sap |
| Handcuffs (Average) | Manette (Medie) | Manette Normali | Versione legacy di Manacles: stesso nome, come già prima |
| Handcuffs (Good) | Manette (Buone) | Manette Buone | come sopra |
| Handcuffs (Superior) | Manette (Superiori) | Manette Superiori | come sopra |

Senza fonte e corretto perché sbagliato: Splint, da «Lamelle» a «Stecca» (la stecca medica).

Cassock of Devotion (legacy) e Devoted Vestments (Remaster) si chiamano entrambi «Tonaca della Devozione»: stesso livello, stesso uso, uno sostituisce l'altro.
