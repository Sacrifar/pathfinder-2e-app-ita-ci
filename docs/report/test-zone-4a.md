# Prove automatiche: editor dei contenuti personalizzati

## Esito

Fatto. Ramo `claude/test-zone-4a`, da `origin/lavoro/migliorie-6`. Solo file di prova: nessun file dell'app cambiato, nessun push.

Trovati 8 difetti dell'app: 7 nell'uso normale, 1 quando la memoria del browser è rovinata. Nessuno riguarda la rete.

Le prove sono 85 (erano 56): chiudono gli 11 rilievi della revisione indipendente (74), seguono il codice corretto, già unito nel ramo (`claude/codex-z4a`, `9d5c91a31`; 81), e gli 8 rilievi della seconda revisione (85). Con quel codice gli 8 difetti non ci sono più. Dopo i ritocchi il ramo parte dall'unione con lo zaino, `4c40eef9d`.

Anche i tre difetti usciti dalla seconda revisione e dai ritocchi, D1–D3, sono corretti (B1060–B1062): il ramo contiene `claude/codex-u4a` a `6333a259c`. Vedi «Unione con le correzioni D1–D3».

| Zona | File | Prove |
|---|---|---|
| Talento, effetti, lignaggio, speciale, background | `HomePage.pacchettoDefinizioni.dom.test.tsx` | 9 |
| Compagno animale, famiglio, eidolon, altro compagno | `HomePage.pacchettoCompagni.dom.test.tsx` | 6 |
| Classe, materiale, arma, armatura, scudo | `HomePage.pacchettoClasse.dom.test.tsx` | 9 |
| Nomi, numeri, Annulla, memoria piena, esporta e importa | `HomePage.pacchettoArchivio.dom.test.tsx` | 36 |
| Oggetto dello zaino | `CharacterSheetPage.oggettoPersonalizzato.dom.test.tsx` | 12 |
| Le voci sulla scheda | `CharacterSheetPage.pacchetto.dom.test.tsx` | 12 |
| Livelli su e giù | `CharacterSheetPage.pacchettoLivelli.dom.test.tsx` | 1 |

## File e comportamento

Le prove aprono l'app vera, premono i pulsanti e leggono i campi e i numeri che vede chi gioca. Di finto c'è solo la rete. `src/pages/pacchettoTestUtils.ts` è l'aiuto comune: apre il pacchetto, compila i campi per etichetta, li rilegge tutti, esporta e importa file.

- **Ogni campo torna.** Per ogni editor: tutti i campi compilati, salvati, riletti dopo la ricarica; poi uno solo cambiato e gli altri confrontati di nuovo.
- **Sulla scheda.** Talento, lignaggio, background, classe, arma, armatura, scudo, materiale, compagno e oggetto dello zaino: i numeri sono quelli attesi, seguono la modifica e tornano di partenza quando la voce si elimina. Reimportata la voce, il personaggio torna com'era.
- **Limiti.** Numeri vuoti, negativi ed enormi, nome vuoto o doppio, Volume non valido, Annulla e X, memoria piena con avviso e «riprova», file rovinato, importazione che sostituisce (file del pacchetto) e che non sostituisce (file di un personaggio).
- **Livelli.** Una classe con privilegio, speciale assegnato, CD che sale e slot, più un talento con un effetto «dal livello 5»: dal 2° al 5°, giù al 1° e di nuovo su, con una ricarica a ogni giro. I numeri sono giusti a ogni livello e nessuna scelta si perde.

Regole usate per gli attesi (Player Core): competenza 2, 4, 6, 8 più il livello, zero senza addestramento; PF = stirpe + (classe + Costituzione) per livello; il limite di Destrezza taglia il modificatore; la penalità alle prove e 5 piedi di Velocità si tolgono a chi ha la Forza richiesta; bonus dello stesso tipo non si sommano.

Altri lettori controllati: nessuno, il lavoro non cambia dati né codice dell'app.

## Difetti trovati

**Tutti corretti** in `9d5c91a31` (B1019–B1026): qui resta com'era il codice prima, con le righe di allora.

Dal più grave. Le prove rosse sono in `zzZone4aDifetti.dom.test.tsx`, fuori dal ramo. Cercati prima in DECISIONI-UTENTE, seguiti-in-attesa e BUG-REGISTRO: non ci sono.

Nell'uso normale:

1. **F4, medio: l'armatura eliminata continua a dare CA.**
   - Passi: armatura personalizzata con bonus CA 4, indossata; poi eliminata dal pacchetto.
   - Atteso: CA 14, come senza armatura. La casella dice «Equipaggia armatura» e la conferma dice che i personaggi perdono i suoi effetti.
   - Ottenuto: CA 18, anche dopo la ricarica, e nessun pulsante per togliere l'armatura.
   - `defenseEquip.ts:84-90` salva una copia del bonus; `recalcDefenses.ts:813-825` non la azzera quando l'armatura non si trova.
2. **F1, medio: «Dal livello» non accetta i livelli da 10 a 19 dalla tastiera.**
   - Passi: in un effetto, digitare 12 in «Dal livello».
   - Atteso: 12. Ottenuto: 2 (10 diventa vuoto, 19 diventa 9), e si salva così.
   - `CustomEffectEditor.tsx:486-490`: il primo tasto, 1, vale come vuoto e sparisce.
3. **F2, medio: in «Tratti dell'arma» non si può scrivere un secondo tratto.**
   - Passi: digitare «agile, finesse» in un effetto Bonus al danno o Danni extra.
   - Atteso: due tratti. Ottenuto: «agilefinesse», un tratto che non esiste, quindi l'effetto non si applica mai.
   - `CustomEffectEditor.tsx:198-203` e `:416-417`: virgola e spazio finali spariscono a ogni tasto.
4. **F3, medio: in inglese la gittata di un'arma viene sbagliata mentre si digita.**
   - Passi: app in inglese, arma a distanza, digitare 30 in «Range».
   - Atteso: 30. Ottenuto: 50 (100 diventa 500).
   - `DistanceInput.tsx:28-36` con il minimo 5 di `CustomGearModal.tsx`: il 3 diventa subito 5. In italiano funziona.
5. **F8, medio: una parte compilata ma senza nome si perde senza dirlo.**
   - Passi: un privilegio di classe con descrizione ed effetti, o un attacco di compagno, senza nome; oppure un effetto col valore vuoto in un oggetto dello zaino. «Salva» è acceso.
   - Atteso: «Salva» spento con il motivo, come per gli effetti del pacchetto, oppure la parte resta.
   - Ottenuto: salvato, e la parte non c'è più.
   - `customClass.ts:60-61`, `customPets.ts:164` e `:234`, `customItems.ts:115`.
6. **F6, basso: «Rimuovi pacchetto» non rimuove tutto.**
   - Passi: un'arma e un compagno nel pacchetto, «Rimuovi pacchetto», conferma «Rimuovere TUTTE le definizioni custom?».
   - Atteso: elenco vuoto. Ottenuto: arma e compagno restano.
   - `CustomPackModal.tsx:374-379` svuota uno solo dei tre archivi. In alternativa si cambia il testo.
7. **F7, basso: uno scudo con più PF del suo massimo.**
   - Passi: scudo da 30 PF imbracciato, poi PF portati a 10 nel pacchetto.
   - Atteso: 10/10. Ottenuto: 30/10.
   - `DefensePanel.tsx:468` limita i PF solo verso il basso.

Con la memoria del browser rovinata:

8. **F5, medio: il pacchetto illeggibile viene cancellato senza avviso.**
   - Passi: `pf2e-custom-pack` tagliato a metà; aprire il pacchetto, creare una voce, salvare.
   - Atteso: un avviso, oppure una copia del contenuto vecchio, come già fanno le raccolte del GM (B928, B929, B930).
   - Ottenuto: elenco vuoto senza una parola; al primo salvataggio il contenuto vecchio è perso.
   - `customPack.ts:60-69`.

Non contati:

- La «Forza» dell'armatura è il modificatore richiesto, come nel Remaster, ma il campo accetta fino a 30 e non lo spiega: chi scrive 14 ottiene un'armatura che penalizza tutti.
- Eliminata la classe in uso, tiri salvezza e CD cadono ma PF massimi e competenza nella CA restano (`recalcDefenses.ts:155-157`). Reimportata la classe, tutto torna.

## Rinforzo dopo la revisione

La revisione indipendente aveva 50 guasti suoi: 35 sfuggivano su gesti dichiarati coperti (rilievi 1–10), più 3 «non contati». Il rinforzo ne vedeva 36; gli ultimi 2, «Elimina» sulla seconda riga che toglie la prima, li vedono i ritocchi qui sotto. In più, uno sui PF dello scudo.

1. Annulla, copia e «no» alla conferma: provati su tutte le voci con un modulo loro.
2. Classe e background sulla scheda: effetti propri, abilità, attributo chiave, punti abilità, caselle dei talenti e talento del background.
3. Personaggio importato: anche arma, compagno, classe e lignaggio.
4. Memoria piena: anche armi e compagni.
5. Nomi uguali: anche armi e compagni.
6. Oggetto dello zaino: Debolezza, Velocità, due attivazioni con usi separati.
7. «Rimuovi pacchetto»: una voce per ogni elenco.
8. Effetti: competenza che non scende, condizione da spuntare, bonus di status che non si sommano, filtro «Tratti dell'arma».
9. Arma a distanza, tipo di danno, Velocità con lo scudo.
10. Compagno: secondo attacco, tutte le Velocità, capacità di supporto.
11. Attesi che fissavano un comportamento discutibile: tolti.

Resta di oggi, non una regola: «Volte selezionabile» accetta 9999.

## Adeguamento al codice corretto

Il ramo contiene `claude/codex-z4a` a `9d5c91a31`. Sull'unione 14 prove erano rosse. Ogni atteso nuovo è stato controllato sul codice o sul manuale prima di cambiarlo; nessuno dei 14 è un difetto dell'app.

| Comportamento | Prova che lo fissa |
|---|---|
| «Condizione» c'è solo dove serve: non per PF massimi, Velocità, attributi, CD. Se resta da prima, l'effetto è fermo, un avviso lo dice e «Rimuovi condizione» lo sblocca | Definizioni, «la condizione si offre solo dove la scheda la rispetta» |
| Resistenza, debolezza, immunità e Velocità con una condizione: si leggono con la condizione accanto e non contano; tolta, contano. Il senso si legge nella barra sotto «Situazionale» (D2, corretto con B1061) | Scheda, «con una condizione, difese, sensi e Velocità…» |
| Velocità del compagno in metri in italiano (7,5 m, 1,5 m), in piedi in inglese (35, 5) | Compagni, «le Velocità si scrivono in metri»; scheda, compagno animale |
| «reach 10» torna «reach-10»; tratti, sensi e lingue propri si salvano, con un avviso che elenca solo quelli | Compagni, altro compagno; Definizioni, «tratti, sensi e lingue propri» |
| Un modificatore fuori misura spegne «Salva» col motivo; i valori ai limiti si salvano | Oggetto dello zaino, «un modificatore fuori misura» (bonus, resistenza, debolezza, Velocità, tipo di danno) |

Fissano ora la correzione, non più il difetto: «Rimuovi pacchetto» svuota anche armi e compagni (F6); «Dal livello» 12 e «agile, finesse» un tasto alla volta (F1, F2); nomi italiani degli incantesimi, del talento del background e della conferma. Dove c'erano due attesi in alternativa ne resta uno.

## Ritocchi dopo la seconda revisione

La seconda revisione promuove le prove e lascia 8 punti. Chiusi tutti, sopra l'unione `4c40eef9d`:

1. «Elimina» sulla seconda riga: attacchi del compagno e passi della CD, tolti prima il primo e poi l'ultimo.
2. «Rimuovi pacchetto»: anche famiglio specifico, eidolon, altro compagno e modelli di bonus; la domanda conta le voci di ogni elenco.
3. Modificatore fuori misura: Velocità negativa, debolezza, tipo di danno scritto male.
4. Condizione tolta: «Dal livello» resta; la nota è quella giusta per bonus e difese.
5. Danni extra con e senza condizione. Lingua, abilità addestrata, taglia, Punto Focalizzazione, incantesimo di focalizzazione, incantesimo innato e limite di Destrezza dell'armatura: tutti letti sulla scheda.
6. Classe: le caselle dei talenti di abilità stanno ai livelli scritti.
7. In inglese le Velocità del compagno dicono «(ft)».
8. Report e commenti corretti: i 36 guasti su 38, il senso con condizione, i 6 non visti, la fonte dei metri.

Difetti usciti qui, com'erano a `4c40eef9d`; ora corretti, vedi la sezione dopo:

- **D1** (revisione): i livelli dei talenti generici e di stirpe della classe personalizzata non contavano.
- **D2** (revisione): il senso con condizione si leggeva solo passando il mouse.
- **D3** (ritocchi): in italiano la spunta di un effetto con condizione portava il nome inglese della voce, «+1d6 Fuoco Star Oath (solo se: Contro i draghi)» invece di «Giuramento Stellare», anche con un «Bonus» al danno. `customEffects.ts` passava solo `src.name`. Due prove rosse, fuori dal ramo.

## Unione con le correzioni D1–D3

Unito `claude/codex-u4a` a `6333a259c` (B1052–B1065, [difetti-u4a-codex.md](difetti-u4a-codex.md)). Un solo conflitto, nel controllo del senso con condizione: tenuto quello di Codex, che vuole la riga «Situazionale» nella barra; il mio era più largo solo perché la correzione mancava.

| Difetto | Prove di Codex (`CharacterSheetPage.trattiPropri.dom.test.tsx`) | Aggiunto qui |
|---|---|---|
| D1, B1060 | caselle e stampa ai livelli della classe, gli stessi (4 e 8) per generici e stirpe | Livelli: generici e stirpe scritti nell'editor con livelli diversi fra loro, 2 e 5 contro 1 e 4 |
| D2, B1061 | barra con il solo senso condizionato | niente: bastano quella e il controllo del conflitto |
| D3, B1062 | bonus e dado, cambio lingua, rinomina, tiro e cronologia | niente di nuovo: la prova «danni extra» ora pretende «Giuramento Stellare». Le due prove rosse di D3 erano già coperte e restano fuori |

Seguiti in attesa: nessuno chiuso da queste correzioni. I due più vicini, l'armatura indossata senza voce nello zaino e la seconda classe personalizzata mancante, passano da righe non cambiate (`keepEquippedDefenseItem`, `recalculateHP`).

## Comandi eseguiti (con risultato)

Unione con `6333a259c`, un file per volta con un fork:

- I sette file: 85 prove verdi su 85, da 30 a 66 s l'uno. Al primo lancio i livelli erano rossi per un atteso mio: il numero dopo il trattino di una casella dipende dalle altre dello stesso livello. Corretto e rilanciato.
- I file toccati da Codex: 162 verdi su 162. `trattiPropri` 20 in 33 s, `archivi` 51 in 72 s, `incastriZaino` 38 in 74 s, `containerCopies` 13, `customEffects` 40.
- Guasti: 5 lanciati, 5 rossi. Nome inglese nella spunta, senso solo al passaggio del mouse, livelli di generici e stirpe scambiati nell'editor, tabella fissa per entrambi, livelli dei talenti di abilità.
- ESLint sui due file cambiati qui: pulito.
- NON eseguiti: gli altri guasti di prima (due hanno perso l'aggancio, perché il codice dei filtri è cambiato), ordini casuali, guardie, `check:delegato`, `tsc`, suite.

Ritocchi, sopra `4c40eef9d`, un file per volta con un fork:

- I sette file: 85 prove verdi su 85, da 31 a 74 s l'uno (sopra il minuto: oggetto dello zaino 74 s, scheda 69 s; Archivio 58 s). In più corse: scheda e livelli sono stati rilanciati dopo aver corretto attesi miei sbagliati; nessun file è cambiato dopo la sua corsa verde.
- Guasti: 23 lanciati, 23 rossi. Sono i 13 indicati dalla revisione sui punti 1–7 e 10 miei sugli effetti del punto 5 e sul senso con condizione.
- ESLint sui file cambiati: pulito.
- NON ripetuti: i 138 guasti di prima, gli ordini casuali, le prove F e N da fuori.

Sul codice corretto (prove a `b3dd188e2`), un file per volta con un fork:

- I sette file: 81 prove verdi su 81, da 35 a 67 s l'uno (tre file sopra o vicini al minuto: Archivio, oggetto dello zaino, scheda). In tre corse; nessun file è cambiato dopo la sua corsa verde.
- Da fuori dal ramo, i difetti di prima: F1–F8 16 verdi su 16, N1–N9 della revisione 12 su 12 (in una copia con la nuova etichetta «Condizione» e i nomi italiani; N3 ora è vera perché il campo non c'è, l'effetto fermo lo prova la scheda).
- Guasti: 138 lanciati, 134 rossi al primo giro, vedi «Test visti rossi prima del fix».
- ESLint sugli otto file: pulito.
- Ordini casuali: NON ripetuti dopo il rinforzo e l'adeguamento.

Prima della revisione, sul ramo di partenza:

- I sette file nuovi insieme: 56 prove verdi su 56, in 95 s. Dopo sono cambiati un controllo dei compagni e il limite di tempo delle prove della scheda; gli ordini casuali sotto comprendono entrambi.
- Due ordini casuali coi file vicini (semi 41 e 97, 46 file, due processi): 509 verdi su 509 in entrambi, in 513 s e 195 s.
- Un primo tentativo col seme 41 era finito con 25 rossi: col PC al 100% due prove della scheda avevano superato i 20 s e, continuando a girare, avevano fatto cadere le successive. Ora le prove della scheda hanno un limite di 60 s.
- Tempi per file: col seme 97 al massimo 30 s. Col seme 41, a PC carico, `pacchetto` 89 s e `oggettoPersonalizzato` 85 s: sopra il minuto.
- Difetti, da fuori dal ramo: 14 rosse e 2 guardie verdi su 16, in 40 s, rilanciate alla fine. Le etichette cercate da F8 esistono: 3 controlli verdi su 3.
- Guasti: 82 su 82 visti.
- ESLint sui file nuovi: pulito.
- `test:guardie` e `check:delegato`: NON eseguiti, su indicazione del coordinatore perché il PC era occupato. Li copre la CI.
- `tsc`: non eseguito in locale, va letto in CI.

Regola non rispettata: il giro dei guasti e alcune corse si sono sovrapposti alle guardie di un'altra sessione, perché non avevo ricontrollato il PC prima di partire. Un processo di un'altra sessione girava anche durante il primo ordine casuale.

## Checklist

1. Test rosso prima del fix: sì, con i guasti elencati sotto (qui non ci sono fix).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo nell'app.
3. Nomi inglesi nell'interfaccia italiana: sì; le prove vogliono i nomi italiani di incantesimi, talento e conferma.
4. Slug e `_id`: sì, le voci si riconoscono dal loro `custom:` e due nomi uguali restano due voci.
5. Livello: sì, dal 1° al 5° su, giù e di nuovo su; non oltre il 5°.
6. Righe inerti: n.a.
7. Dati calcolati non salvati: sì, i numeri si rileggono dopo una ricarica; da qui F4.
8. Desktop e mobile: solo la scheda desktop.
9. Doppia applicazione: sì, importare due volte non raddoppia.
10. Il report dice quello che fa il codice: sì, conteggi presi dall'uscita dei comandi.
11. Regola dal manuale: sì, vedi «File e comportamento».
12. Giro di critica: sì, vedi i guasti.
13. Estensione ad altri oggetti: sì, ogni editor ha la sua prova.
14. Test di tutta l'area: in parte, prove vicine in due ordini casuali; guardie non eseguite, in CI.
15. Tutte le strade dello stesso dato: in parte, pacchetto aperto dalla pagina iniziale e dalla scheda, file del pacchetto e file del personaggio; non il cloud.
16. Collisioni e doppioni: sì, nomi uguali, copie, voci già presenti.

## Test visti rossi prima del fix

Gli 8 difetti: 14 prove rosse sul codice del ramo, più 2 guardie verdi (F1 con 1, F3 con 60).

Guasti messi solo in memoria, uno per volta: 82, tutti visti.

- **Talento, effetti, origini** (10): volte selezionabile fisse, requisito che sostituisce il primo, storia, stirpe e tipo di speciale persi, terzo aumento permesso, effetto scritto anche sul vicino, tolto l'effetto sbagliato, «dal livello» perso, niente scritto su disco.
- **Compagni** (8): grado perso, tipi dell'eidolon uguali, tipo non richiesto, taglia e sensi persi, copia che sostituisce l'originale, eliminati tutti, un elenco che svuota l'altro.
- **Classe, materiale, armi** (12): slot nel grado sbagliato, privilegi uguali, un solo livello dei talenti, lancio che non si toglie, livello dello speciale perso, gradi del materiale tolti tutti, materiale senza gradi, ricarica persa, segno della penalità, durezza uguale ai PF, Annulla che salva, eliminati tutti.
- **Archivio e limiti** (20): nome vuoto accettato (due moduli), nomi uguali che si sostituiscono, copia legata all'originale, Annulla che salva, effetto vuoto accettato, PF, dadi e durezza senza limiti, Volume non valido accettato, memoria piena senza avviso, «riprova» che scrive la versione vecchia, importazione senza armi, che non sostituisce, che azzera, che accetta file di altro tipo, personaggio che sovrascrive, rimozione senza chiedere o senza effetto, classe cambiata dalla pagina iniziale ignorata.
- **Oggetto dello zaino** (9): effetti e capacità persi, livello della pergamena, attivo senza investirlo, usi che tornano, nome vuoto e Volume accettati, quantità negativa, «Paga subito» gratis.
- **Sulla scheda** (17): talento, lignaggio, background e materiale senza effetto, numeri non ricalcolati dopo la modifica, eliminazione che ne toglie altri, classe, arma, armatura, scudo e compagno fermi alla prima versione, classe che non si elimina, arma e materiale attivi anche da riposti, limite di Destrezza, Forza, bonus dello scudo, dado del compagno, compagni non importati.
- **Livelli** (6): «dal livello» ignorato, privilegio attivo dal 1°, speciale in ritardo di un livello, passo della CD perso, slot di un solo grado, talento cancellato scendendo.

Dopo il rinforzo: gli 82 sono stati ripetuti, tutti rossi, e se ne aggiungono 39, tutti rossi (vedi «Rinforzo dopo la revisione»).

Sul codice corretto: 138 lanciati, cioè gli 82, i 39, 15 nuovi e 2 senza effetto. 14 agganci sono stati riscritti perché il codice attorno era cambiato.

- 134 rossi al primo giro.
- 2 verdi, dadi dell'arma e durezza dello scudo senza limite: ora il limite sta sia nel campo sia nei dati, e toglierne uno non cambia niente. Tolti entrambi, le due prove sono rosse.
- 2 verdi perché senza effetto per chi gioca: i livelli dei talenti e degli incrementi in `customClassLoaded.ts` li legge solo il banco di certificazione.
- I 15 nuovi: condizione offerta ovunque o ferma senza avviso, condizione che conta su difese, sensi e Velocità o sui PF, termini propri buttati, avviso muto (due moduli), «reach 10» non riconosciuto, metri letti come piedi (due modi), misura o velocità senza limite, motivo taciuto, rimozione che lascia armi o compagni.

Nella prima consegna, dei soli 82 guasti di allora, 6 non erano stati visti al primo giro. Tre prove sono state rinforzate (classe eliminata, materiale riposto, elenchi dei compagni); gli altri 3 guasti non avevano effetto e sono stati riscritti. Un guasto scritto male bloccava React e faceva diventare rosse anche le prove dopo: corretto, il giro è stato ripetuto per intero.

## Da ricontrollare nel browser

- Un attributo negativo del compagno scritto dalla tastiera («-» e poi 2): corretto nel codice e verde nella prova di fuori, che però imita il tasto; il browser finto non lo riproduce davvero.

## Non verificato

- `test:guardie`, `check:delegato`, `tsc` e suite completa: in CI.
- La scheda mobile.
- Speciali personalizzati scelti come sottoclasse (istinto, musa e così via): provati solo quelli assegnati da una classe.
- Famiglio specifico, eidolon e altro compagno sulla scheda: provati nell'editor, sulla scheda solo il compagno animale.
- Incantesimi e stirpi personalizzati: non erano nell'incarico; passano solo dall'esportazione.
- Archivio illeggibile di armi e di compagni: F5 è provato sul pacchetto.
- Immunità, debolezza, senso e Velocità condizionati sulla scheda: provati da un talento, non da ogni altra voce.
- L'avviso sui termini propri è provato su tratti, sensi, lingue e tratti dell'arma, non su ogni campo che lo mostra.

## Decisioni richieste

Nessuna: con B1024 «Rimuovi pacchetto» toglie anche armi e compagni (F6).

## Lezione nuova

- `digita`, un tasto alla volta, trova difetti che riempire il campo in un colpo solo non vede: F1, F2 e F3 sono usciti così.
- Una prova che supera il limite di tempo continua a girare e fa cadere quelle dopo, anche in altri file: davanti a molti rossi insieme, guardare prima se il primo è un tempo scaduto.
