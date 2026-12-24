# QA E1, ottavo giro: fix #329

Base: `origin/lavoro/migliorie-6` a `94ca82c10`, dati rigenerati, server 5181 (GM) e 5182 (giocatore) riavviati sulle stesse porte. Login validi su entrambi. Interfaccia in italiano, pannello browser con finestra emulata a 1440×900 e 375×812. Le prove sono sul 5182; sul 5181 ho controllato login, console e log.

**Ambiente:** all'inizio del giro le due voci locali `qa-login-gm` e `qa-login-giocatore` di `.claude/launch.json` non c'erano più (il worktree risultava riposizionato su un altro branch tra i due giri, e la modifica non era mai stata committata). Le ho riscritte uguali, solo in locale.

## Esito

**Gli otto percorsi passano nelle prove fatte.** Resta il difetto già noto del Potenziamento Offensivo. Fuori lista c'è un difetto di gravità media trovato nel percorso 2: **«Scambia» non salva i danni dello scudo che esce**.

| # | Percorso | 1440 | 375 |
|---|---|---|---|
| 1 | «Compra» su armi già possedute | OK | OK (monete insufficienti: non provate) |
| 2 | «Compra» di armatura e scudo già posseduti | OK | OK |
| 3 | Finestre delle opzioni, «Abisio», «Mitral» | OK | OK |
| 4 | Sei gradi di Rinforzo | OK (con stampa) | OK (stampa non provata) |
| 5 | Gradi delle rune | OK (con stampa) | OK sui nomi (stampa non provata) |
| 6 | Nomi ricomposti | OK; Potenziamento: vedi sotto | OK sui testi |
| 7 | Mutaforma senza tipo e col tipo | OK | OK |
| 8 | Dedizione tolta e ripresa | OK (lupo animale, squalo ibrido) | OK (lupo ibrido, squalo animale) |

## Dettaglio

### 1. Armi
Confronto delle voci per `instanceId` prima e dopo ogni acquisto. Pugnale e Arco Lungo con una copia già in mano, Scimitarra riposta: ogni volta **una sola voce nuova, in mano**, tutte le voci di prima identiche, monete diminuite del prezzo (0,2, 6, 1 mo). Uguale a 375.
Con 1 ma e 9 mr (1440): «Compra» spento su Pugnale e Arco Lungo; il JSON dell'intero personaggio è identico prima e dopo.

### 2. Armatura e scudo
Due strade per comprare dalla Difesa: a slot libero («Riponi» → «Equipaggia scudo» → «Compra») e a slot occupato (clic sul nome dello scudo imbracciato → «Compra»).
- **Slot occupato** (1440): scudo imbracciato portato da 16 a 10 PF, poi «Compra»: sulla voce dello scudo che esce restano salvati **10 PF** (unica voce cambiata), quello nuovo è imbracciato a 20/20, 2 mo scalate. È il ramo corretto da #329.
- **Scudo, slot libero** (1440 e 375): 2 mo scalate, una voce nuova, intera (20/20) e imbracciata; le voci di prima identiche. Lo scudo di prima, ripreso con **«Scambia»** dal dettaglio nell'inventario, ha i PF salvati da «Riponi» (71/84 a 1440, 16/128 a 375).
- Con due copie dello stesso scudo, «Aggiungi gratis» nella Difesa ha ripreso la copia senza rune comprata per ultima: da lì non si sceglie quale. La copia con la runa si riprende con «Scambia».
- **Armatura di Cuoio** (1440 e 375): 2 mo scalate, una copia in più, indossata quella nuova, le altre identiche.

### 3. Finestre delle opzioni e metalli
- Arma, armatura e scudo, 1440 e 375: «Ferro Freddo (Liv. 2, 20 mo)», un solo «Nessuno» in ogni tendina che ce l'ha, nessuna voce «Standard (Acciaio/Ferro)», suggerimento del nome in italiano. A 375 nessun controllo esce dai lati e la pagina non scorre di lato.
- Catalogo (1440 e 375): «Frammento», «Lingotto» e «Polvere di Abisio»; «Ferro da Cialde (Mitral)» e «(Mitral di Alta Qualità)»; cercando «Mitril» non esce niente.
- **«Mitral» tra i materiali:** le tendine non lo offrono a un oggetto che non l'ha (materiale vecchio, nascosto da `HIDDEN_LEGACY_MATERIALS`; il suo posto è di «Argento dell'Alba»). L'ho visto con una copia della scheda in cui lo scudo ha il materiale già salvato (1440): «Mitral Scudo d'Acciaio (Rinforzo Supremo)» in Difesa e inventario, «Mitral (Liv. 3, 45 mo)» nella tendina.
- **Ricerca sui file**, non a schermo: nei testi italiani le sole occorrenze di «mithral» o «abysium» sono chiavi inglesi e riferimenti `@UUID`; in `it.ts` c'è `materials.mithral: 'Mitral'`.

### 4. Scudo con Rinforzo
Scudo d'Acciaio, sei gradi con «Salva senza pagare». Tendina, Difesa, inventario e (a 1440) stampa danno lo stesso grado; il nome salvato è inglese.

| Valore | Tendina | Nome | PF massimi |
|---|---|---|---|
| 1 | (Minore) | Scudo d'Acciaio (Rinforzo Minore) | 64 |
| 2 | (Inferiore) | … (Rinforzo Inferiore) | 72 |
| 3 | (Moderato) | … (Rinforzo Moderato) | 84 |
| 4 | (Superiore) | … (Rinforzo Superiore) | 100 |
| 5 | (Maggiore) | … (Rinforzo Maggiore) | 104 |
| 6 | (Supremo) | … (Rinforzo Supremo) | 128 |

**Come ho letto la stampa:** «Stampa / Salva come PDF» apre una scheda nuova, che il pannello blocca. Ho caricato la pagina vera (`/sheet/<id>/print`, senza `?print=1`) in un riquadro nascosto della stessa origine e ne ho letto il testo. Non ho guardato l'impaginazione né un PDF.

### 5. Gradi delle rune
- Tendine: «Resiliente (Superiore)/(Maggiore)», «Colpitore (Superiore)/(Maggiore)».
- Rune di proprietà: **89 d'arma e 78 d'armatura** (finestre di una Tagliaincantesimi e di un'Armatura di Cuoio): ogni grado è tra parentesi in fondo al nome; nessun «Grande».
- Composti: «+2 Resiliente (Maggiore) Ombra (Maggiore) Armatura di Cuoio» (Difesa, inventario, stampa) e «+3 Colpitore (Maggiore) Corrosivo (Superiore) Pugnale» (carte, stampa, titolo delle opzioni). «Resiliente (Superiore) Catena Lunare» senza la parola «Runa». A 375 i nomi lunghi vanno a capo senza tagli (schermata della Difesa a pagina ferma).
- Non segnalati perché dichiarati aperti: rune Mitiche, «Colpitore» o «Colpo Potente».

### 6. Nomi ricomposti
Letto **prima** di riscrivere qualcosa, su «QA-E1c Sfondi», che aveva nomi vecchi veri («Runa Grande Resiliente Moonlit Chain», «+3 Steel Shield», «+3 Colpitore Supremo …»): carte, Difesa, inventario (compreso lo zaino), attivazioni e stampa non mostrano le parole vecchie.
Le due fixture, importate come copie (file non modificati; della fixture della stampa ho importato il primo e unico personaggio): il «+3 Colpitore Supremo Vorpal Callooh Callay» salvato diventa «+3 Colpitore (Maggiore) Vorpal Callooh Callay» in carte e stampa; attivazioni «Callooh Callay»; in «Copia blocco statistiche» i nomi sono inglesi, senza parole vecchie. A 375 stesse carte, attivazioni ed esportazione per la prima fixture.
«Copia scheda» è la voce «Copia blocco statistiche»; ho intercettato la scrittura negli appunti. Gli oggetti specifici escono senza le rune di serie. Con un'arma non specifica e il nome vecchio («+2 Colpitore Maggiore Spada Lunga») l'esportazione scrive «+2 Greater Striking Longsword» (1440).

**Modale dell'Inventore.**
- Con un nome vecchio (copia importata con «+2 Colpitore Maggiore Spada Lunga»): tendina e riga dell'«Esplosione Distraente» scrivono «+2 Colpitore (Superiore) Spada Lunga» (1440 e 375).
- **Potenziamento con arma senza rune** (1440): Spada Corta appena aggiunta (nome salvato `Shortsword`), scelta nella tendina: il +1d6 fuoco passa dalla carta della Spada Lunga a quella della Spada Corta. OK.
- **Difetto noto confermato:** con il nome composto o vecchio scelto in tendina, il +1d6 non è sulla carta. In quello stato la riga dell'«Esplosione Distraente» elenca comunque l'arma tra i «Colpi con Potenziamento Offensivo» (gravità media-bassa, conseguenza dello stesso difetto).
- **Caso collegato** (bassa): se si aggiunge una runa a un'arma **già scelta**, il +1d6 resta sulla carta, ma la tendina mostra «—» e la riga dell'«Esplosione Distraente» scrive **«Shortsword»** in inglese. La scelta salvata resta `Shortsword`, che non corrisponde più al nome della voce.

### 7. Mutaforma
- Dedizione senza tipo: nessun pannello situazionale, quindi nessuna riga e nessun menù; solo il Pugno (1440 e 375).
- Le nove carte dei tipi hanno lo spazio: «Animale: Pipistrello» e le altre.
- Tipo scelto **dallo slot del piano** (Lupo): tornano le righe «Forma animale» e «Forma ibrida» con la sola Velocità del lupo, e il menù. In forma animale compaiono le «Fauci» e la Velocità passa a 9 m.
- Squalo (1440 e 375): righe con Terra 0 m / Nuoto 10,5 m (animale) e 4,5 / 7,5 (ibrida); in forma animale «Fauci» e Nuoto 10,5 m. Per la Velocità sul terreno vedi «Fuori lista», voce 2.

### 8. Dedizione tolta e ripresa
Rimozione con «Svuota» dallo slot, con la forma accesa; scheda salvata letta **prima** di riprendere. Ogni volta: nessun tipo, forma umanoide, `activeToggles` vuoto, solo il Pugno, Velocità di base, nessun pannello. Dopo la ripresa: lo stesso, tipo «Scelta richiesta»; a 1440 uguale anche dopo un ricaricamento.
Provato: 1440 lupo in forma animale (spunta del pannello), squalo ibrido (finestra e poi spunta) e lupo in forma animale scelta dal **menù delle «Opzioni dei talenti»** (la scelta sta sulla voce del talento: dopo «Svuota» sparisce con lei, e ripresi Dedizione e tipo il menù è di nuovo su «— nessuna —», senza «Fauci» e con la Velocità di base); 375 lupo ibrido e squalo animale (spunta).

## Fuori lista

Voci viste durante il giro. L'origine è controllata solo dove lo dico.

1. **Media: «Scambia» fa sparire i danni dello scudo imbracciato.** La causa è in parte già nei «Seguiti» di `fix-qa-e1-7.md` («Equipaggia» gratis dalla Difesa non salva i danni dello scudo che esce, nel caso senza copie nello zaino): è la stessa funzione, per un'altra strada e con **la voce nello zaino presente**. Scudo A imbracciato da 16 a 11 PF → dal dettaglio nell'inventario «Scambia» con lo scudo B → «Scambia» di nuovo con A: **A è a 16**, i 5 danni sono persi (riparazione gratis). Sulla voce di A restava il valore salvato dall'ultimo «Riponi». Provato a 375; il codice è lo stesso a tutte le larghezze: `equipShieldFromInventory` (`defenseEquip.ts`) non salva i PF dello scudo che esce, e `handleSwapWithDefense` (`GearPanel.tsx`) chiama solo quella. #329 non tocca quelle righe. In `BUG-REGISTRO.md` ho cercato: B272 riguarda i PF persi con «Riponi», non questo caso.
2. **Media-bassa: squalo in forma animale**, la riga dice «Velocità Terra 0 m» ma la Velocità sul terreno della scheda resta 7,5 m (`speed.land` 25 anche nel salvataggio). Il report del fix indica lo 0 come regola dello squalo; non l'ho riletta sul manuale.
3. **Media-bassa: i tre modi di scegliere la forma non sono allineati.** Scegliendo «Ibrido» nella scheda «Trasformazione» della finestra compaiono le «Fauci», ma «Forma ibrida» nel pannello resta «spento» e la Velocità non cambia (nuoto 4,5 m invece di 7,5). Con la spunta del pannello accesa il menù delle «Opzioni dei talenti» resta su «— nessuna —». Scegliendo «Animale» da quel menù compaiono «Fauci» e Velocità 9 m, e le due spunte non si vedono più nel pannello.
4. **Media: «Copia blocco statistiche» dà numeri sbagliati**: CA 10 e PF «28/19» (la scheda ha CA 16 o più e PF massimi 28), e riporta solo i primi 10 oggetti. Il calcolo e il taglio sono righe precedenti a #329, che in quel blocco ha cambiato solo il nome degli oggetti. In `BUG-REGISTRO.md` cercando «blocco statistiche», «generateStatBlock» e «stat block» non trovo niente.
5. **Bassa, da decidere:** per le armi specifiche le carte scrivono anche le rune di serie («+2 Colpitore (Superiore) Tagliaincantesimi», «+3 Colpitore (Maggiore) Vorpal Callooh Callay»), attivazioni ed esportazione no («Tagliaincantesimi», «Callooh Callay»).
6. **Bassa:** nelle «Opzioni arma», i tipi del danno extra offrono ancora «Malvagio», «Buono», «Negativo» e «Positivo».

Già nei «Seguiti» del fix e visti anche qui: il suggerimento inglese del «Tipo danno personalizzato» («slashing», «piercing»), «Compra (0.2 mo)» con il punto decimale, i materiali senza prezzo indicati come «(Standard)».

## Console e server
Console del 5182, solo errori, letta più volte durante il giro (dopo i percorsi 1, 2, 6, 8 e alla fine): nessun errore. Il pannello però conserva solo i messaggi recenti e in varie letture ne aveva scartati centinaia o migliaia: copertura parziale. Console del 5181 (solo pagina iniziale): niente. Log dei due server: nessun errore.

## Dati di prova lasciati (5182)
Nessuna credenziale inserita, niente cancellato dal cloud; sincronizzazione cloud non controllata. I personaggi dell'utente non sono stati aperti.

- **Nuovi, importati come copie:** «QA8 Fixture rune» (`21059141-…`), «QA8 Fixture stampa» (`3dbdc3dc-…`), «QA8 Inventore nome vecchio» (`881a962e-…`), «QA8 Mitral» (`13c8c25d-…`).
- **«QA-E1c Sfondi»** (`00b73e18-…`): copie comprate in più di armi, armatura e scudo (37 voci), rune cambiate su armature, un Pugnale e due scudi; 5982 mo, 8 ma; imbracciato l'ultimo scudo senza rune (20/20), quello con Rinforzo Supremo salvato a 10 PF. I nomi vecchi di questa scheda sono in parte riscritti dalle prove.
- **«QA-E1b Pannello»** (`ffccbd01-…`): Barbaro 2 con la Dedizione del Mutaforma, tipo **Lupo**, forma umanoide, spunte spente.
- **«QA312 Inventore»**: usato per il Potenziamento; arma aggiunta rimossa e scelta rimessa sulla Spada Lunga.

## Non verificato
- Telefono vero; interfaccia inglese.
- A 375: monete insufficienti, stampa, l'applicazione del Potenziamento con un'arma senza rune, la seconda fixture.
- La stampa come PDF e la sua impaginazione; il testo della pagina è stato letto in un riquadro largo 1200 px, solo nel giro a 1440.
- Rune di proprietà dello scudo.
- Armi reimpugnate dopo «Riponi» con strade diverse da quelle dette; «Compra» con un'armatura o uno scudo nello slot senza voce nello zaino.
- «Mitral ovunque»: a schermo solo il catalogo e le tendine; il resto è la ricerca sui file.
- Nessun test lanciato, nessun codice cambiato.
