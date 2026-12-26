# Supporto e danni ad area dei compagni

## Esito

Fatto, in attesa di revisione. PR in bozza https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/721 verso `lavoro/migliorie-6`. Branch `claude/fix-supporto-compagni`, creato da `origin/claude/fix-danni-compagni`; dopo l'unione della #716 ho unito `origin/lavoro/migliorie-6` (17b867e14), conflitto solo in `docs/MAPPA-APP.md` (§2.14, tenute le righe della base più le due trappole nuove).

Controlli finali (al via del coordinatore, base `9a95eb716` unita): `tsc -b` pulito, `check:delegato --base origin/lavoro/migliorie-6` **VERDE**, `test:guardie` **verde** (principale 5704, audit 195, isolati 14) al secondo giro.

- Al primo giro `test:guardie` era rosso su due controlli del primo lotto. (1) `featSlugConstants`: Calpestio dell'Eidolon e Alla Guerra! cercavano gli slug `eidolons-trample` e `to-war` invece di `eidolon's-trample` e `to-war!`: coi talenti salvati per slug i due pulsanti di danno mancavano. Difetto vero, corretto con test visto rosso (i dati dei test usavano lo stesso slug sbagliato). (2) `spellDamageLocalizeScan`: aggiunta l'eccezione «non-incantesimo» per `PetAreaDamageRolls`.
- `strikeDamageCaratterizzazione` resta **rosso di proposito** (coordinatore): aggiunte all'istantanea solo le voci DCP15-18; quelle di DCP1-14 entrano con la #724. Verificato che l'istantanea rigenerata differisce solo per quelle 14 voci, nessun numero esistente cambia.
- Dopo la correzione degli slug `check:delegato` è stato rilanciato per intero sulla punta `6d12fda7e`: **VERDE** (39 file di test dei file cambiati, fixture QA, `tsc -b`, ESLint).
- Altri slug scritti a mano (richiesta del coordinatore): **nessuno**. Confrontate coi dati dei talenti le 134 coppie `{slug, id|rawId}` di `src/` (esclusi test e audit), nessuna discordanza; le uniche coppie con id non di talento sono i 10 studi ibridi del Magus (`magusSpellcasting.ts`, id di capacità di classe). I letterali senza id sono coperti dagli audit `featSlugConstants` e `featSlugUnknown`, verdi nelle guardie (restano i casi già noti nei loro elenchi KNOWN).

## File e comportamento

**1. Azione Supporto sui Colpi del personaggio** (Player Core p. 206: il beneficio dura fino all'inizio del tuo turno seguente)

- `src/utils/companionSupport.ts` (nuovo), `companionSupportState.ts` (nuovo), campo `character.companionSupport` (id delle carte che stanno supportando).
- Sulla carta di ogni arma (e del pugno), desktop e telefono: una spunta «Supporto: <beneficio> (<compagno>)» per ogni compagno animale che ne ha uno, di classe o aggiunto. Spenta di partenza. Accesa mostra il testo del beneficio e:
  - sanguinamento / veleno persistente «dei tuoi Colpi» (uccello, cinghiale, scorpione, triceratopo): pulsanti persistente, ×2 sul critico, ×3 col triplo;
  - danno inflitto dal compagno (orso, squalo, draghetto): pulsante «Danni del compagno», uno solo, mai moltiplicato dal critico del tuo Colpo (squalo: solo su armi che possono fare danni taglienti o perforanti);
  - cavallo: spunta +2 di circostanza per dado d'arma sui Colpi in mischia (+3 con giostra; con la spunta di Giostra non si sommano);
  - tutti gli altri: nessun numero, promemoria sull'esito del Colpo nella finestra del tiro.
- Si spegne all'inizio del proprio turno e alla fine del combattimento (`turnEffects.ts`). Senza sessione col GM non c'è il tracciamento dei turni: si toglie a mano.

Censimento:

| compagno | cosa fa la spunta |
|---|---|
| uccello | 1d4 sanguinamento persistente (2d4 agile/selvaggio) + nota Abbagliato |
| cinghiale | 1d6 sanguinamento persistente (2d6) |
| scorpione | 1d6 veleno persistente (2d6) |
| triceratopo | 1d8 sanguinamento persistente (2d8), solo contro un Prono |
| orso | 1d8 taglienti del compagno (2d8) |
| squalo | 1d8 taglienti del compagno (2d8), Colpi taglienti o perforanti |
| draghetto | 1d4 fuoco del compagno (2d4), in sella |
| cavallo | bonus di circostanza ai danni in mischia |
| lupo, gatto, serpente, scimmia, tirannosauro, rinoceronte, alberello, tasso, pipistrello, coccodrillo, dromeosauro, elefante, unicorno | promemoria (serpente, dromeosauro e unicorno su ogni esito) |
| megafauna (Signore dei Mammut) | elefante, rinoceronte, triceratopo e tirannosauro sono le righe sopra; un tipo base reso megafauna tiene il supporto del tipo, con i dadi doppi se selvaggio, non se indomabile (il testo li dà solo ad agile e selvaggio; test) |
| beneficio senza nome proprio (unicorno, elefante, rinoceronte, triceratopo, tirannosauro) | la spunta si chiama col compagno: «Supporto: Unicorno» |
| compagno del Custom Pack | promemoria col testo del beneficio |
| famiglio, eidolon, costrutto dell'Inventore | niente: non hanno un beneficio di Supporto |
| cavalcature | quelle che sono compagni animali sono nelle righe sopra |

**2. Danni ad area dei compagni** (`src/utils/petAreaDamage.ts`, `src/components/common/PetAreaDamageRolls.tsx`; schede in `PetsPanel` e `ClassCompanionPanel`)

Riquadro «Danni ad area» con dadi, tipo, tiro salvezza, CD, area e pulsanti «Fallimento», «Fallimento critico (×2)», «Successo (½)». Campo di Radici non è un tiro base: fallimento metà, fallimento critico pieno.

| effetto | dadi / tipo | tiro salvezza e CD | fonte |
|---|---|---|---|
| Soffio di Fuoco (draghetto agile/selvaggio) | 1d6 ogni 2 livelli, fuoco | base Riflessi; CD addestrata (esperta se specializzato) su Costituzione | testo della manovra: «The DC is a trained DC using the drake's Constitution modifier» |
| Soffio del Drago (eidolon) | metà livello per eccesso d6; tipo e area scelti e salvati sull'eidolon (partenza fuoco, cono) | base Riflessi, CD incantesimi | Impossible Magic, eidolon drago (letto) |
| Soffio Potenziato | spunta: dadi e area raddoppiati | | «both its damage dice and its area are doubled» |
| Scoppio Elementale | max(6, livello-1) d6, fuoco o tipo dell'attacco primario | base Riflessi, CD incantesimi | Rage of Elements, eidolon elementale (letto) |
| Mente Insondabile | 4d6 +1d6 dal 9° ogni 2 livelli, mentali, non letali | base Volontà, CD incantesimi | Impossible Magic (letto) |
| Campo di Radici | danni del Colpo più forte | Riflessi non base, CD incantesimi | Impossible Magic / Secrets of Magic (letto) |
| Calpestio dell'Eidolon | danni dell'attacco secondario, contundenti | base Riflessi, CD incantesimi | «damage equal to the damage of their secondary attack» |
| Posizione del Cavaliere da Guerra | dadi del supporto del draghetto | base Riflessi, CD Atletica del draghetto | «takes the damage listed under the dragon's support benefit» |
| Carica Calpestante | un riquadro per Colpo in mischia della cavalcatura con un attacco di zampa | base Riflessi, CD Atletica | «deals the damage of one of its melee Strikes» |
| Alla Guerra! | un riquadro per Colpo in mischia della cavalcatura apocalittica | base Riflessi, CD Atletica | «damage equal to one of its unarmed attack Strikes» |
| Creatura del Mito, Corpo Funesto | 14d6 del tipo scelto sul talento | base Riflessi, la più alta tra CD di classe e incantesimi | «deal 14d6 damage of the chosen type» |

Lasciati fuori: Stritolare del serpente, Constricting Hold e Drain Life (numero fisso, niente da tirare); Flowing Engulf e Visions of Sin (nessun danno); Ostentatious Arrival ed Esplodere del costrutto (effetti del personaggio, gestiti altrove); testo libero del Custom Pack.

Una modifica collegata: la CD scritta accanto al nome delle capacità dell'eidolon in `PetsPanel` ora conta le condizioni dell'evocatore (`getMagusSpellstrikeDC`), come i riquadri sotto.

## Comandi eseguiti

- `npx vitest run <file> --poolOptions.forks.maxForks=2` sui test nuovi: verdi.
- Test esistenti delle aree toccate (compagni, eidolon, turni, modificatori e viste dei Colpi, `WeaponsPanel`, persistenti, giostra, parità e glossario i18n, cicli di import): 80 file, 794 test verdi.
- Dopo il riallineamento e le ultime correzioni (fixture QA, test nuovi, `PetsPanel`, `WeaponsPanel`, persistenti, `petStats`, test dei CSS): 57 file, 3610 verdi, 32 saltati.
- Sullo stato unito con la base 17b867e14, a PC libero: gli stessi test più `src/i18n`, `ClassCompanion*`, `turnEffects`, `weaponOptionalModifiers`, `weaponStrikeView`, cicli di import: 89 file, 3899 verdi, 32 saltati.
- `npx eslint <file toccati>`: pulito.
- `npx tsc -b`: un errore di tipo in `companionSupport.test.ts` (compagno di classe senza `hitPoints`), corretto; rilanciato per intero: pulito.
- check:delegato e test:guardie: esito in cima, sotto «Esito».

## Checklist

1. Test rosso prima del fix: sì, con due eccezioni dichiarate sotto.
2. Stringhe in entrambe le lingue: sì (`en.ts`/`it.ts`, testi dei moduli in coppia).
3. Nomi inglesi nell'interfaccia italiana: sì, nomi italiani esistenti, distanze in metri.
4. Slug e `_id`: sì per i talenti dei danni ad area (test sul `_id` per tre; Alla Guerra! e Creatura del Mito cercati per entrambi ma provati solo per slug).
5. Livello: sì (draghetto giovane, Scoppio al 6°/7°+, Soffio Potenziato 16°/17°, talento sopra il livello).
6. Righe inerti nel pannello situazionale: n.a., nessuna riga nel pannello.
7. Dati calcolati nell'inventario: sì, si salvano solo scelte del giocatore (id in supporto, tipo e area del soffio).
8. Desktop e mobile: stessi componenti nelle due schede; righe «Da ricontrollare» a 1440 e 375.
9. Doppia applicazione: sì (cavallo + Giostra non si sommano, test; il bonus ai danni persistenti del personaggio non va sul danno del compagno).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, vedi tabelle; casi limite (critico, cumulo, durata, esito) con test.
12. Advisor: sì, vedi sotto.
13. Estensione ad altri oggetti: sì, una riga per compagno e per effetto nelle tabelle.
14. Test di tutta l'area: sì, elenco in «Comandi eseguiti».
15. Tutte le strade dello stesso dato: sì (carta, finestra del tiro, etichetta del registro, promemoria sull'esito, CD accanto alla capacità); le forme di battaglia no.
16. Collisioni e doppioni: chiavi React per id della carta e dell'effetto; lo stato del supporto sta sul personaggio, quindi gli id uguali dei compagni di classe non si mescolano tra schede.

## Test visti rossi prima del fix

- `companionSupport.test.ts`: il primo giro è arrivato dopo il codice. Rosso rifatto staccando i due agganci (`weaponOptionalModifiers`, `turnEffects`): 8 su 12 rossi. «serpente, dromeosauro e unicorno…» visto rosso prima della correzione.
- `CompanionSupport.dom.test.tsx` › «cinghiale: la spunta accende…», «orso e lupo…»: rossi prima della spunta.
- `PersistentStrikeButtons.registro.dom.test.tsx` › «il danno del compagno…»: rosso prima.
- `petAreaDamage.test.ts`: rosso solo perché il modulo non c'era (il file non si caricava). «i talenti valgono anche salvati col _id…» è nato verde.
- `PetAreaDamage.dom.test.tsx`: 5 su 5 rossi prima del componente.

## Misure CSS

Letto `docs/CSS-MAPPA.md`. Classi nuove `.pet-area-damage*` in `src/styles/pet-damage-rolls.css` (stesso aspetto dei pulsanti dei danni dei Colpi; 44 px di altezza minima sotto 767,98 px per pulsanti, menu e spunta). Le righe del supporto sulle carte delle armi riusano `.crit-spec-row` / `.crit-spec-effect-text`, senza CSS nuovo. Mappa aggiornata.

- 1440: non misurato: nessun browser.
- 375: non misurato: nessun browser.

## Da ricontrollare nel browser

Interfaccia in italiano. Tutte le righe a 1440 e a 375. In inglese: S1 («Support: Goring Tusks (Boar)») e S6 («Area damage», «Fire Breath», «Basic Reflex save»).

| # | fixture | passi | atteso |
|---|---|---|---|
| S1 | `DCP15-druido-supporti-L8` | linguetta Armi, carta «Spada lunga» | cinque spunte spente: «Supporto: Zanne Squarcianti (Cinghiale)», «Supporto: Squarcio (Bruno)», «Supporto: Carica (Fulmine)», «Supporto: Tendini Lacerati (Zanna)», «Supporto: Sbuffo Infuocato (Fumo)»; nessun pulsante dei persistenti dei compagni; niente scorre di lato |
| S2 | stessa | spunta Cinghiale | sotto la spunta il testo del beneficio; tre pulsanti 2d6 sanguinamento persistente (normale, critico ×2, triplo ×3) con «(solo se: bersaglio nella portata del compagno)» |
| S3 | stessa | spunta Squarcio (Bruno), premi «Danni del compagno 2d8» | un solo pulsante, senza la parola «persistente»; finestra del tiro con «Danni del compagno: Spada lunga - Squarcio (Bruno)» e due d8 |
| S4 | stessa | la carta dice «Danni: 1d8+4»; spunta «Supporto: Carica (Fulmine)», poi sotto «Modificatori opzionali per un tiro» spunta «+2 Carica (Fulmine)», apri il tiro della spada e tira i danni | prima della spunta «Supporto» la riga «+2 Carica (Fulmine)» non c'è; il tiro dei danni è 1d8 + 6 (senza «+2 Carica (Fulmine)» 1d8 + 4) |
| S5 | stessa | spunta «Supporto: Tendini Lacerati (Zanna)», apri il tiro della spada e tira per colpire | tra le note dell'esito, con successo: «Il bersaglio ha una penalità di stato di -1,5 m alle Velocità per 1 minuto (se il compagno lo minaccia)»; con successo critico la stessa frase con «-3 m»; con fallimento nessuna delle due |
| S6 | stessa | linguetta Compagni, carta del draghetto «Fumo» | «Danni ad area»: «Soffio di Fuoco», 4d6 fuoco, «Tiro salvezza base su Riflessi, CD 24», «cono di 9 m; una volta all'ora»; pulsanti «Fallimento (4d6)», «Fallimento critico (×2)», «Successo (½)» |
| S7 | `DCP16-evocatore-drago-L17` | linguetta Compagni, carta di «Vampa» | «Soffio del Drago», 9d6 fuoco, CD 38, «cono di 9 m; non si può riusare per 1d4 round»; la riga della capacità sotto dice la stessa CD 38 |
| S8 | stessa | «Tipo di danno» → acido, «Area» → Linea, spunta «Soffio Potenziato», premi «Fallimento (18d6)» | testo «linea di 36 m…»; tiro 18d6 con etichetta «Vampa - Soffio del Drago: Fallimento (acido)»; ricaricando la pagina restano acido e linea, la spunta torna spenta |
| S9 | `DCP17-druido-draghetto-classe-L8` | linguetta Compagni, carta del Draghetto da Sella; poi la finestra del Druido, parte del compagno | in tutti e due i posti «Danni ad area», «Soffio di Fuoco», 4d6 fuoco, CD 24, tre pulsanti |

## Non verificato

- Audit degli effetti completi e del testo italiano (`testoItComponenti.ts` ha le voci nuove di `PetAreaDamageRolls` e `PetHealingRoll`, non eseguite se non dalle guardie).
- Nessuna prova nel browser; aspetto dei riquadri e delle spunte a 375.
- Spegnimento a inizio turno dentro una sessione col GM: solo test sulla funzione.
- Creatura del Mito: la CD di classe è provata solo come presenza del riquadro, non come numero.

## Decisioni

- Il danno «subisce danni dal compagno» è un tiro a parte mai moltiplicato; il «i tuoi Colpi infliggono anche… persistente» è danno del Colpo e si moltiplica.
- Condizioni che la scheda non può sapere (portata del compagno, in sella, bersaglio Prono, movimento di 3 m) scritte sul pulsante o sulla spunta, non chieste.
- Una spunta per compagno, uguale su tutte le carte delle armi.
- Soffio del Drago di partenza fuoco e cono; i tipi forza, spirituale e mentale sono sempre offerti (il tratto richiesto lo controlla il giocatore).
- Creatura del Mito vale per qualunque compagno specializzato.
- Testi italiani nuovi (inglese accanto): «Supporto» (Support), «Danni del compagno» (Companion damage), «Danni ad area» (Area damage), «Soffio Potenziato (dadi e area raddoppiati)» (Empower Breath), «Tipo di danno», «Area», «Cono», «Linea», «Tiro salvezza base su Riflessi / su Volontà», «Fallimento», «Fallimento critico», «Successo». Nessun nome di talento o capacità nuovo: «Respiro Mitragliante» (Strafing Breath), «Calpestio dell'Eidolon», «Carica Calpestante», «Alla Guerra!», «Posizione del Cavaliere da Guerra», «Creatura del Mito» e la sua opzione «Corpo Funesto» (Baleful Body, già in `translations.ts`) sono quelli esistenti.
- `pets.area.breathShape` («Area») è uguale in inglese: aggiunta a `IDENTICHE_VOLUTE` di `itDictionaryEnglishScan.test.ts`, nel gruppo delle parole italiane identiche.
- `DCP17` ha il numero 942: 940 e 941 sono già presi sulla base (`qaFixturesInnati5.ts`).

## Advisor

Tre chiamate. La prima non disponibile (sovraccarico). La seconda: tipo esplicito sui modificatori, nota di riserva per un tipo senza effetto, controllo del doppio bonus con Giostra, rosso rifatto per il supporto, note su ogni esito per serpente, dromeosauro e unicorno, etichetta non «persistente», controllo dei cicli di import. La terza: import di tipo, ramo base riallineato, megafauna ed etichetta «Supporto: Supporto», stili in linea, ricette esatte e finestra di classe.

## Altri lettori controllati

`getWeaponOptionalModifiers` (carta e finestra del tiro), `persistentStrikeButtons` / `PersistentStrikeButtons`, `buildWeaponStrikeViews`, `applyTurnStartEffects` / `applyCombatResetEffects`, `getPersistentDamageBonus`, `getEidolonAbilityStats`, `stackOptionalBonus`. `docs/MAPPA-APP.md` §2.14 aggiornata.

## Seguito: le tre funzioni viste di passaggio (dopo c1953765c)

| funzione | cosa fa | fonte |
|---|---|---|
| Nobiltà Rinvigorente (unicorno agile/selvaggio) | pulsante «Guarigione (2d8+livello)» sulla carta e nella finestra di classe (`PetHealingRoll`) | testo della manovra: «restores 2d8 + your level Hit Points» |
| Carica Feroce (Signore delle Bestie 10°) | capacità sulla carta dei compagni con un Colpo di corna, testa o corno; spunta spenta di partenza «Carica Feroce, dopo almeno 6 m» +1d8 (2d8 specializzato), si spegne col tiro di danno; alternativa a Carica del Rinoceronte | descrizione completa del talento |
| Supporto nelle forme di battaglia | spunte «Supporto: …» sopra i Colpi della forma; sul Colpo con danni i pulsanti dei persistenti / del compagno e, col cavallo, la spunta «+2 per dado» che si somma al tiro dei danni | vedi sotto |

Forme di battaglia: la regola lo permette. I Colpi della forma sono Colpi del personaggio; Player Core: le statistiche speciali della forma si possono modificare solo con bonus di circostanza, di stato e penalità. La carica del cavallo è di circostanza; i persistenti e i danni del compagno non modificano le statistiche della forma (sono danni in più dati dal compagno).

Test visti rossi: Nobiltà Rinvigorente (`PetAreaDamage.dom`), Carica Feroce (`petStrikeOptions`, `ferociousCharge`), supporto in forma (`BattleFormTab.support.dom`, 2 su 3; «senza compagni» è nato verde).

Ricette (1440 e 375):

| # | fixture | passi | atteso |
|---|---|---|---|
| S10 | `DCP18-druido-unicorno-rinoceronte-L10` | linguetta Compagni, carta di «Luce», «Guarigione (2d8+10)» | riquadro «Nobiltà Rinvigorente»; nel registro «Luce - Nobiltà Rinvigorente: Guarigione», 2d8 + 10 |
| S11 | stessa | carta di «Corno»: spunta «Carica Feroce, dopo almeno 6 m (+1d8)», poi spunta «Carica del Rinoceronte», poi di nuovo Carica Feroce, tira i danni | le due spunte partono spente e si escludono; il danno ha 1d8 in più e la spunta si spegne dopo il tiro |
| S12 | `SF4` (Kitsune Druido L17) | linguetta Compagni: aggiungi un compagno Cinghiale; linguetta Forma: attiva Forma Elementale; spunta «Supporto: Zanne Squarcianti (Cinghiale)» | sotto ogni Colpo con danni i pulsanti 2d6 o 1d6 sanguinamento persistente (normale, critico, triplo); nessuno prima della spunta |
| S13 | stessa | aggiungi un compagno Cavallo, spunta «Supporto: Carica (Cavallo)», poi sul Colpo «+2×dadi Carica (Cavallo)» e tira i danni | il pulsante dei danni mostra la formula seguita da «+N», N = 2 × dadi del Colpo; spunta spenta di partenza |

## Visto di passaggio

Nessun altro.
