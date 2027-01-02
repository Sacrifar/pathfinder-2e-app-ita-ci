# Rilievi minori del QA 36

## Esito
Ramo `claude/codex-minori-36`, base `18a814b2c`, senza staging né commit.

Primo intervento B2071–B2079 in `e42de4914`, CI verde. Il QA successivo ha chiarito anche il punto 5, ora corretto. Ritocco sullo stesso ramo a partire da quel commit, B2080–B2087. Resta in [attesa](seguiti-in-attesa.md) il costo della prima stampa a cache vuota.

## Secondo ritocco, solo stampa, base `1e903bc70`

Il ricontrollo in `claude/qa-minori-36:docs/report/qa-minori-36.md` ha confermato il recupero delle scelte. Sul Ladro pieno il testo minimo del PDF passava da 5,09 a 4,87 pt cambiando la finestra. Dopo una rotazione il 20° livello poteva coprire il titolo dell'inventario.

- B2088. Rimosso lo zoom della tabella. `PrintPage2` confronta le altezze A4 con `offsetHeight` dopo gli a capo. Se manca spazio riduce prima i margini delle celle e l'interlinea da 3 a 2,65 mm, poi riserva meno righe all'inventario. `layoutInventory` aggiorna «+N altri» contando solo gli oggetti omessi. Se non restasse neanche la riga del conteggio, riprova con testo da 5,5 pt e interlinea da 2,25 mm. Il formato del foglio e le pagine restano gli stessi.
- B2089. La griglia a schermo riserva la dimensione dell'anteprima di ciascun foglio. La trasformazione CSS ridimensiona il foglio intero dopo l'impaginazione e segue `--ps-scale` anche se il valore cambia dopo il resize. Nessun ascoltatore di ridimensionamento o di stampa nella tabella. Su carta non si applica la trasformazione.

## Primo ritocco dopo la revisione di e42de4914

- B2080–B2081. Le concessioni con risposte proprie o genitore lungo tornano tra i talenti gratuiti, togliendo il nome del figlio dalle parentesi. Per tenerle insieme uso una soglia prudente di 50 caratteri nella colonna da 64 mm. Tutti i testi delle celle vanno a capo anche sotto questa soglia. La pagina 2 usa la tabella completa, senza «+N altri» nei livelli. L'inventario conserva le sue righe. Se necessario `PrintPage2` riduce solo la tabella in base all'altezza disponibile dopo l'impaginazione, anche prima della stampa.
- B2082–B2084. La specializzazione segue il nome del privilegio di Druido, Bardo, Ladro e Mago. Per il Guerriero Leggendario basta la risposta completa, per Sapienza Aggiuntiva basta l'argomento. Esclusi dai livelli i talenti di Versatilità e gli incantesimi curricolari, anche del secondo Mago. La decisione riguarda solo la stampa dei livelli.
- B2085. Riutilizzata la cache del Piano con traduttore stabile per lingua. Alla prima apertura manca un risultato riutilizzabile. Evitare i calcoli per i singoli rami richiederebbe modifiche al Piano e alle condizioni delle scelte, fuori dal ritocco richiesto.
- B2086. Anche in Tesoro le etichette delle due modalità e dei destinatari erano `inline-flex` a 375 px. Estesa la regola del dono.
- B2087. Con il riquadro inglese chiuso la nota sottostante sembrava il contenuto del titolo. In tutta la libreria requisiti, frequenza e uso dell'oggetto precedono il riquadro. Titolo e descrizione restano insieme.
- Precisate le ricette 4, 5, 6 e 9 in base a `claude/qa-minori-36:docs/report/qa-minori-36.md`.

## File e comportamento
- B2071. In `scripts/qa/lingua-raccolta.mjs` salto il nodo di testo nello span del nome originale della riga di ContentBrowser. Entrambi i comandi usano raccogli e analizza. Nessuna modifica a regole, whitelist, baseline o controllo geometrico.

## Test visti rossi prima del fix
- Secondo ritocco, `PrintPage2.dom.test.tsx`. Due prove rosse sul codice di `1e903bc70`. Con altezze simulate di 840 e 750 px e intestazione da 5,5 pt, il vecchio zoom dava 4,904 pt a 1440 e 4,896 pt a 375. Anche a parità di contenuti il valore cambiava dopo la rotazione. Ora le prove verificano anche le 20 concessioni del GM, la priorità degli spazi, il conteggio degli oggetti rimasti fuori e il ripristino delle righe quando cambia la scheda. Il vecchio test richiedeva che lo zoom riducesse la tabella durante `beforeprint`. Aggiornato per verificare la geometria dell'anteprima alla nuova scala conservando le prove del ritorno a capo.
- Ritocco, `printPages.test.ts`. Otto prove rosse sul commit di partenza. Mancavano le righe autonome dei due talenti di Q08, il Ladro pieno aveva dieci righe «+N altri», le quattro specializzazioni finivano in coda, nome del Guerriero e Sapienza si ripetevano, comparivano Scudo curricolare e Double Slice giornaliero. Verdi dopo il ritocco.
- Ritocco, altre tre prove rosse poi verdi. Due stampe uguali chiamavano due volte `getFeatPlanChoices`. In `GMSessionManager.dono.dom.test.tsx` le etichette del Tesoro restavano in linea. In `EffectLibraryPickerDuration.dom.test.tsx` la frequenza seguiva il titolo chiuso.
- B2071. `scripts/qa/lingua-raccolta.test.mjs` › Sfoglia esclude il solo nome originale. Prima compariva anche Unholy Skill. Restano HP nella stessa riga, DC sull'attributo e Skill fuori dal nome, con radice globale e locale.
- B2072–B2073. `printLevels.test.ts` › prints the current prey category (slug e `_id`), keeps choices of two free copies distinct, prints the specialization and feature picks. Prima mancavano tutte le risposte. `printLevels` usa le etichette dei talenti per indice, le tre liste del Piano e le carte autonome di Monaco, Guerriero e Psichico. `printLayoutPages` usa il nome completo lasciando intatto il nome di catalogo. Il controllo su `printPages` ha intercettato il cambio del nome base e `customEffects` una risposta residua di background personale. Risolti senza cambiare le attese. Player Core, Favored Prey, «choose animals, beasts, dragons, or both fungi and plants as your favored prey». Voice of Nature fa scegliere Animal Empathy o Plant Empathy. Nessun effetto di gioco modificato.
- B2074. `GlobalDiceDisplay.dannoAltroTipo.dom.test.tsx` › Colpo Fulminante e keeps critical-only and undoubled dice. `optionalRollStore` conserva in anteprima il tipo dei dadi effettivamente aggiunti al corpo e alla coda. `GlobalDiceDisplay` li sposta nella nota del titolo, una volta, moltiplicando solo il corpo. Formula ed etichetta del tiro restano quelle verificate dal test. Guns & Gears, Fulminating Shot, «you deal 1d6 additional damage of this type».
- B2075. `qaN260Spadaccino.dom.test.tsx` › Trucchi Eleganti nella linguetta Stile e aumenti scelti in stampa. Rosso su nome e su entrambi gli aumenti. Il glossario non ha la voce. Non ho potuto leggere la pagina Remaster pfr, ho trovato [Trucchi Eleganti sulla wiki pf2](https://pf2.altervista.org/wiki/Spadaccino), già nel Piano. `SwashbucklerModal` usa quel nome e il sottotitolo nei due dizionari. In stampa incluse le scelte separate `swashbucklerStylishTricks`. Player Core 2, Stylish Tricks, «an additional skill increase you can apply only to Acrobatics or the skill from your swashbuckler's style».
- Punto 5 al primo intervento. Avevo verificato i due dettagli aperti, con testo inglese corretto e nota italiana esterna. Il QA ha poi identificato l'ambiguità a riquadro chiuso, risolta in B2087.
- B2076. `GMSessionManager.dono.dom.test.tsx` › B2004 con i CSS reali a 375. Prima `inline-flex` ereditato dalla regola `.gm-session label` con margini azzerati dal blocco mobile, dopo `flex` e minimo 44 px. La selezione consegna ancora al secondo omonimo.
- B2077. `shieldImplementBroken.dom.test.tsx` › Shield Salvation explains the alternative… falliva in IT ed EN. `defense.saveShield` in entrambi i dizionari ora dice di premere il comando invece di sottrarre PF. Battlecry!, Shield Salvation, «the shield remains intact at 1 Hit Point instead». Resta il vincolo fino ai preparativi per singola copia, provato anche con Bastion.
- B2078. `node --test scripts/qa/sessione-finta.test.mjs` › entrambi i metodi davano l'errore di `AuthContext` su `rejectedIds.map`. `sessione-finta.mjs` restituisce un solo modello di riepilogo, incluse le liste vuote di rifiuti, ID e conflitti. Con `lingua-raccolta.test.mjs` 3/3 verdi.
- B2079. In `difetti-investigatore-codex.md` la ricetta finale contraddiceva il Primo ritocco e il QA 36 B, percorso 8. Corretto solo il testo dopo confronto con `InvestigatorModal.dom.test.tsx` I5/R5.
- Giro di critica B2072. `printPages.test.ts` › Investigatore L5, ogni Sapienza e il talento scelto con Addestramento Generico. Con la fixture salvata la prima soluzione ripeteva le due Sapienze e Iniziativa Incredibile. Ora il Piano ha precedenza sul ripiego, e la concessione senza scelte proprie già indicata sul genitore non ricompare libera.

Altri lettori controllati: ContentBrowser, lingua e lingua-layout, levelSections, featChoiceDisplay, printPages, PrintPage2 e relative colonne, weaponStrikeView, applyArmedModifiers, weaponCriticalDamage e registro del tiro, GuardianModal, DefensePanel condiviso, EffectLibraryPicker ed effectLibrary, GMTreasurePanel, AuthContext e CloudSyncSummary. Mappa aggiornata in 2.7 e 2.9.

## Comandi eseguiti (con risultato)
- Secondo ritocco, `node node_modules/vitest/vitest.mjs run <file> --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --silent`. Stampa 56/56 in PrintPage2.dom, PrintSheet, PrintPages23, printPageScale, printLevels e printPages. Le prove DOM usano i CSS reali e altezze simulate. Nessun PDF generato in questa sessione.
- Registro aggiornato, `bugRegistryAreas.test.ts` 2/2. `npm.cmd run check:delegato -- --no-tsc --base 1e903bc70 --allow …` senza audit, **ESITO VERDE**. Fixture QA e 7 file verdi, ESLint senza errori né nuovi avvisi su 4 file. Nessuna prova del banco o dell'emulatore tra quelle selezionate. Come al primo ritocco, impostati temporaneamente due fork al massimo e `--no-cache` sui due comandi Vitest interni, poi ripristinato lo script.
- Ritocco, stessi parametri Vitest. 46/46 fra printPages, GMSessionManager.dono, GMTreasurePanel ed EffectLibraryPickerDuration. Il generato locale è privo dei due effetti del Guardiano. Il pretest di `npm test` ha dato EPERM sul rename e la richiesta di autorizzazione è fallita. Per le prove degli effetti ho caricato temporaneamente i due JSON del ramo in memoria con `setGameData`.
- Stampa e cache 64/64 in printPages, printLevels, PrintPages23, PrintSheet, PrintPage2.dom e featPlanCache. Il test DOM legge il CSS reale e simula due altezze per verificare la riduzione prima della stampa e il ritorno alla scala normale. I due gruppi di prove hanno printPages in comune.
- `npm.cmd run check:delegato -- --no-tsc --base e42de4914 --allow …` senza audit, **ESITO VERDE**. Fixture QA e 9 file verdi, ESLint senza errori né nuovi avvisi su 8 file. Nessuna prova del banco o dell'emulatore tra i file selezionati. Come per i test mirati, caricamento temporaneo dei due effetti in memoria e massimo due fork senza cache nei due comandi Vitest interni. Ripristinati lo script e la preparazione del test. Registro ricontato su 1.888 righe distinte.

Primo intervento fino a `e42de4914`
- `node --test scripts/qa/lingua-raccolta.test.mjs scripts/qa/sessione-finta.test.mjs` verde 3/3.
- `node node_modules/vitest/vitest.mjs run <file> --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --silent`. Stampa 265/265 in 11 file (printLevels, printPages, PrintPages23, rangerPrey, classFeatureGrantedFeats, secondaryClassFeatSlots, customEffects, originDuplicateFeats, clericDomainSystem, formLock, futureClassGrants). Dadi 73/73 su dannoAltroTipo, titoloSomma, gunslingerStrikes, weaponCriticalDamage e optionalRollStore. Spadaccino 33/33 con printLevels, swashbucklerStylishTricks e qaN260Spadaccino. Dono 7/7, scudo 19/19. Prova temporanea della libreria 1/1 con i due effetti caricati dai JSON.
- `git diff --check` verde. Registro ricontato su 1.880 righe, comprese B2071–B2079. Nessun numero assegnato al caso non riprodotto.
- test:guardie: non eseguito, il brief limita la verifica ai test mirati e a check:delegato senza audit né tsc.
- `npm.cmd run check:delegato -- --no-tsc --base 18a814b2c --allow …` senza audit, **ESITO VERDE**. Fixture QA e 41 file di test verdi, ESLint su 13 file senza errori né nuovi avvisi (3 preesistenti). Per rispettare il brief ho impostato temporaneamente i due comandi Vitest interni con massimo due fork e `--no-cache`, poi ho ripristinato `scripts/check-delegato.mjs`.

## Checklist
1. Test rossi prima delle modifiche di logica, sì. Dettagli sopra.
2. IT ed EN, sì. Sottotitolo e comando nei due dizionari.
3. Nomi inglesi, verificato il nome intenzionale in Sfoglia e il testo delle scelte nelle fixture provate.
4. Slug e ID, sì per Preda Prescelta. Nessun nuovo registro.
5. Livello, sì. Scelta al 4°, discesa al 3° e cambio di preda.
6. Pannello situazionale, non applicabile.
7. Dati calcolati nell'inventario, non applicabile.
8. Desktop e mobile, componenti comuni e ricette sotto. Mancano scatti reali.
9. Doppia applicazione, controllati il dado a spunta, il fisso e la coda del critico.
10. Report confrontato col diff e con gli esiti, sì.
11. Nessuna regola di gioco modificata. Frasi dei dati sopra, per lo scudo anche Battlecry! p. 46 come in B1958.
12. Giro di critica, sì. Scheda salvata, cambio scelta, discesa di livello, omonimi e danni multipli.
13. Estensione ad altri oggetti, non applicabile. Cambiati i lettori comuni di presentazione.
14. Test dell'area, mirati come da brief. Elenco sopra.
15. Percorsi seguiti fino alle righe stampate, ai pulsanti e al tiro. Vedi altri lettori.
16. Doppioni, verificati copie di Garanzia, Sapienze e concessione di Addestramento Generico.

## Misure CSS
Letto docs/CSS-MAPPA.md, inclusa la lista finale. Regola in `src/styles/gm-item-library.css` perché la importano GMItemLibrary e GMTreasurePanel e contiene già il minimo di 44 px sotto 768 px. In `src/styles/print-sheet.css` vivono le misure della sola pagina A4. Per gli effetti cambia solo l'ordine nel DOM.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .gm-item-gift-modal .gm-item-gift-recipient | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| fieldset del dono | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| Tesoro, fieldset e destinatari | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| Pagina 2, tabella e inventario | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| Griglia delle pagine e scala del foglio | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| Libreria, frequenza e riquadro inglese | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser
**Secondo ritocco, IT ed EN**. Usare il Ladro, il Guerriero Leggendario e il Mago al 20° del ricontrollo su `1e903bc70`, con Archetipo Gratuito, cinque Maestrie nelle Abilità e 34 oggetti. Confrontare anche Q08 e Q09 della ricetta 10.

1. Aprire `/sheet/:id/print` a 1440×900 e 375×812. Salvare i PDF A4 con margini zero e scala 100%. Confrontare pagina 2, ritorni a capo, nomi, corpo minimo identico e almeno 5 pt, quattro pagine per i PG del QA. Ripetere sul Ladro con talenti GM aggiunti a due e poi a quattro livelli. Controllare che tutte le concessioni si leggano e che gli oggetti visibili più quelli in «+N altri» diano 34.
2. Nella stessa anteprima passare da 375×812 a 812×375 e tornare a 375×812. Ripetere da 700 a 375 e da 1000 a 500 px, anche su FL6. Dopo ciascun cambio verificare il 20° livello sopra il bordo dell'inventario, senza sovrapposizioni né scorrimento orizzontale. Controllare i margini tra tutti i fogli e riaprire la stampa.

**Ricette precedenti**

Ripetere a 1440×900 e 375×812 in italiano e inglese. Usare copie delle fixture JSON di `scripts/qa/fixtures`. Per la stampa desktop usare Menu → Stampa / Salva come PDF e leggere la pagina 2. Sul telefono verificare le corrispondenti scelte in Creazione.

1. In italiano aprire `/browse/equipment` e cercare Unholy Skill. La riga mostra Abilità Sacrilega, poi Unholy Skill con titolo Nome originale. La raccolta lingua su pagina e lista non deve segnalare Skill in quel nome. In inglese una sola occorrenza del nome.
2. `Q36-ranger-vindicator-L4`. Piano → talento di classe del 4° → Preda Prescelta → Funghi e piante. Ricaricare e stampare. Al 4° leggere Preda Prescelta (Funghi e piante), al 1° Vantaggio del Cacciatore (Giustiziere). Scendere al 3°, controllare il 4° in corsivo. Tornare al 4°, scegliere Draghi. In EN leggere Favored Prey (Dragons).
3. `utente-test1-investigator-L5`. Stampare senza modifiche. Al 1° Abilità Naturale con Sapienza (T2) e Sapienza (T3), al 5° Addestramento Generico con Iniziativa Incredibile una sola volta.
4. `QLV-13-pistolero-L5`. Portare al 6°, scegliere Via dello Spellshot al 1°, verificare Dedizione dello Spellshot al 2°, sostituire Colpo Alchemico al 4° con Arcano Base e il talento del 6° con Colpo Fulminante. In Armi impugnare la Pistola a Pietra Focaia, aprire il tiro, selezionare freddo per Colpo di Energia e fuoco per Colpo Fulminante. Titolo Danno con «1d4 perforante (+1d4 precisione +1d6 fuoco) + 1 freddo», in EN «1d4 piercing (+1d4 precision +1d6 fire) + 1 cold». Critico e Triplo indicano ×2 e ×3 sul dado di fuoco. Tirare Danno, verificare i due d4 del Colpo e della precisione del Tiratore, il d6 di fuoco e il freddo separato. Sul telefono leggere gli attributi title nell'ispettore.
5. `Q19c-spadaccino-finalizzatori-L16`. Aprire il privilegio del 3° nel Piano e Spadaccino → Stile. Il Piano dice «Trucchi Eleganti», la finestra «Trucchi Eleganti: aumenti di abilità aggiuntivi». Scegliere Acrobazia al 3° e al 7°. In stampa leggere Trucchi Eleganti (Acrobazia) a entrambi i livelli.
6. `QLV-07-guardiano-L19`. Scendere al 10°, scegliere Salvezza dello Scudo nel posto di classe del 10°. In Difesa → Equipaggia scudo aggiungere Scudo d'Acciaio e alzarlo. A 20 PF leggere «premi qui invece di sottrarre PF» o «press here instead of subtracting HP», senza tagli. Premere direttamente quel pulsante. Attesi 1 PF e scudo abbassato. Ripararlo e rialzarlo, comando usato fino ai preparativi.
7. Stessa fixture → +Bonus (a 375 Stato → Aggiungi bonus personalizzato) → Effetti. Cercare Coraggio Corazzato e poi Osso Duro. Lasciare chiuso «Testo originale (inglese)». Verificare sopra il titolo «Una volta all’ora» e «Una volta al giorno» rispettivamente. Espandere. I due paragrafi devono cominciare con Granted by Armored Courage e Granted by Tough Cookie. Richiudere, resta visibile la nota italiana sulla frequenza sopra il riquadro.
8. `scripts/qa/sessione-finta.mjs`, scena GM come B2004 in `GMSessionManager.dono.dom.test.tsx` (prima Seelah offline, seconda online, due membri online senza nome). Aprire `/gm/session` → Sessione → Giocatori → Dai oggetto su Seelah #2. A 375 ogni nome occupa una riga di almeno 44 px, senza toccare la casella seguente. Solo Seelah #2 spuntata, poi Giocatore #1 e #2. A 1440 controllare i margini. Cambiare scheda del browser e tornare. Nessun errore di lettura di map in AuthContext.
9. `Q19d-investigatore-stratagemmi-L9`. Scegliere prima la Metodologia Esoterica, altrimenti Panoramica è vuota. Investigatore → Panoramica → annotare bersaglio Orco e 17. Ricaricare, tirare un Colpo con la Spada da Lato e tornare in Panoramica. Il 17 resta un promemoria manuale fino a inizio turno.
10. `Q08-cinetista-body-of-air-L14` e `Q09-automa-augmentation-L17` al 20°. Aprire `/sheet/:id/print`, anche a 375 px, con media print. Leggere tutte le risposte di Dedizione della Canaglia al 10°, Maestria nelle Abilità al 12° e al 20°, Trattamento Insolito e Consultare gli Spiriti una volta ciascuno. Sul secondo PG controllare Potenziamento Inferiore al 9°. Verificare le giunzioni di Soglia del Portale. Niente ellissi né sovrapposizioni.
11. Ladro al 20° con Archetipo Gratuito, riempire tutti gli slot e almeno 33 voci di inventario. Aggiungere Portamento Aristocratico al 19°. In pagina 2 verificare 20 livelli, Portamento visibile, ultima riga sopra l'inventario e stesso numero di pagine di prima. In `QFA-25-guerriero-della-leggenda-concesso-L3` verificare al 1° la debolezza ai danni taglienti con un solo «Guerriero Leggendario».
12. Al 1° di quattro PG scegliere Ordine Animale, Musa Enigmatica, Racket Ladro e Scuola della Magia Bellica. Una sola voce per privilegio con la risposta accanto. Al Mago assegnare Scudo curricolare e a un Guerriero di 9° Doppio Taglio giornaliero. Nessuno dei due compare nella tabella. In `stampa-molte-righe-L5` leggere le quattro Sapienze, tra cui «Sapienza Aggiuntiva (Guerra)».
13. Stessa scena della ricetta 8 → Tesoro → monete. A 375 verificare le due modalità e i tre destinatari online, ciascuno su una riga di almeno 44 px. A 1440 controllare i margini. Cambiare modalità e spuntare un solo omonimo senza inviare.

## Non verificato
Nessun browser, suite completa, build, tsc -b, audit o giro. Esaminate le fonti condivise delle scelte, senza costruire un PG per ogni talento o finestra di classe. Da verificare visivamente il ritorno a capo dei nomi più lunghi e la capienza del foglio con molte concessioni. Lasciati invariati ricerca incantesimi, nome sul telefono, dado 3D e i due problemi dei runner.

## Decisioni richieste
Nessuna.
