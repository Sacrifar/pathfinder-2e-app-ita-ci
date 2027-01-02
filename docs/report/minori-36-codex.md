# Rilievi minori del QA 36

## Esito
Ramo `claude/codex-minori-36`, base `18a814b2c`, senza staging né commit.

Otto punti chiusi su nove, B2071–B2079. Il punto 5 non si riproduce e resta in attesa.

## File e comportamento
- B2071. In `scripts/qa/lingua-raccolta.mjs` salto il nodo di testo nello span del nome originale della riga di ContentBrowser. Entrambi i comandi usano raccogli e analizza. Nessuna modifica a regole, whitelist, baseline o controllo geometrico.

## Test visti rossi prima del fix
- B2071. `scripts/qa/lingua-raccolta.test.mjs` › Sfoglia esclude il solo nome originale. Prima compariva anche Unholy Skill. Restano HP nella stessa riga, DC sull'attributo e Skill fuori dal nome, con radice globale e locale.
- B2072–B2073. `printLevels.test.ts` › prints the current prey category (slug e `_id`), keeps choices of two free copies distinct, prints the specialization and feature picks. Prima mancavano tutte le risposte. `printLevels` usa le etichette dei talenti per indice, le tre liste del Piano e le carte autonome di Monaco, Guerriero e Psichico. `printLayoutPages` usa il nome completo lasciando intatto il nome di catalogo. Il controllo su `printPages` ha intercettato il cambio del nome base e `customEffects` una risposta residua di background personale. Risolti senza cambiare le attese. Player Core, Favored Prey, «choose animals, beasts, dragons, or both fungi and plants as your favored prey». Voice of Nature fa scegliere Animal Empathy o Plant Empathy. Nessun effetto di gioco modificato.
- B2074. `GlobalDiceDisplay.dannoAltroTipo.dom.test.tsx` › Colpo Fulminante e keeps critical-only and undoubled dice. `optionalRollStore` conserva in anteprima il tipo dei dadi effettivamente aggiunti al corpo e alla coda. `GlobalDiceDisplay` li sposta nella nota del titolo, una volta, moltiplicando solo il corpo. Formula ed etichetta del tiro restano quelle verificate dal test. Guns & Gears, Fulminating Shot, «you deal 1d6 additional damage of this type».
- B2075. `qaN260Spadaccino.dom.test.tsx` › Trucchi Eleganti nella linguetta Stile e aumenti scelti in stampa. Rosso su nome e su entrambi gli aumenti. Il glossario non ha la voce. Non ho potuto leggere la pagina Remaster pfr, ho trovato [Trucchi Eleganti sulla wiki pf2](https://pf2.altervista.org/wiki/Spadaccino), già nel Piano. `SwashbucklerModal` usa quel nome e il sottotitolo nei due dizionari. In stampa incluse le scelte separate `swashbucklerStylishTricks`. Player Core 2, Stylish Tricks, «an additional skill increase you can apply only to Acrobatics or the skill from your swashbuckler's style».
- Punto 5 non riprodotto. In `EffectLibraryPickerDuration.dom.test.tsx` ho aperto entrambi i dettagli nel DOM e verificato titolo, testo inglese completo, nota italiana adiacente con la frequenza. Il `summary` chiuso precede la nota, che sta fuori dal `details`. Prova temporanea rimossa, nessuna modifica alla libreria. Il blob locale non conteneva i due effetti. `npm test` ha dato EPERM sulla sostituzione del generato, richiesta di autorizzazione fallita. Per questa prova ho caricato in memoria i due JSON del ramo tramite `setGameData`.
- B2076. `GMSessionManager.dono.dom.test.tsx` › B2004 con i CSS reali a 375. Prima `inline-flex` ereditato dalla regola `.gm-session label` con margini azzerati dal blocco mobile, dopo `flex` e minimo 44 px. La selezione consegna ancora al secondo omonimo.
- B2077. `shieldImplementBroken.dom.test.tsx` › Shield Salvation explains the alternative… falliva in IT ed EN. `defense.saveShield` in entrambi i dizionari ora dice di premere il comando invece di sottrarre PF. Battlecry!, Shield Salvation, «the shield remains intact at 1 Hit Point instead». Resta il vincolo fino ai preparativi per singola copia, provato anche con Bastion.
- B2078. `node --test scripts/qa/sessione-finta.test.mjs` › entrambi i metodi davano l'errore di `AuthContext` su `rejectedIds.map`. `sessione-finta.mjs` restituisce un solo modello di riepilogo, incluse le liste vuote di rifiuti, ID e conflitti. Con `lingua-raccolta.test.mjs` 3/3 verdi.
- B2079. In `difetti-investigatore-codex.md` la ricetta finale contraddiceva il Primo ritocco e il QA 36 B, percorso 8. Corretto solo il testo dopo confronto con `InvestigatorModal.dom.test.tsx` I5/R5.
- Giro di critica B2072. `printPages.test.ts` › Investigatore L5, ogni Sapienza e il talento scelto con Addestramento Generico. Con la fixture salvata la prima soluzione ripeteva le due Sapienze e Iniziativa Incredibile. Ora il Piano ha precedenza sul ripiego, e la concessione senza scelte proprie già indicata sul genitore non ricompare libera.

Altri lettori controllati: ContentBrowser, lingua e lingua-layout, levelSections, featChoiceDisplay, printPages, PrintPage2 e relative colonne, weaponStrikeView, applyArmedModifiers, weaponCriticalDamage e registro del tiro, GuardianModal, DefensePanel condiviso, EffectLibraryPicker ed effectLibrary, GMTreasurePanel, AuthContext e CloudSyncSummary. Mappa aggiornata in 2.7 e 2.9.

## Comandi eseguiti (con risultato)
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
Letto docs/CSS-MAPPA.md, inclusa la lista finale. Regola in `src/styles/gm-item-library.css` perché la importa GMItemLibrary e contiene già il minimo di 44 px. Limitata alla finestra del dono sotto 768 px. Il Tesoro riusa la classe fuori da quella finestra.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .gm-item-gift-modal .gm-item-gift-recipient | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| fieldset del dono | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser
Ripetere a 1440×900 e 375×812 in italiano e inglese. Usare copie delle fixture JSON di `scripts/qa/fixtures`. Per la stampa desktop usare Menu → Stampa / Salva come PDF e leggere la pagina 2. Sul telefono verificare le corrispondenti scelte in Creazione.

1. In italiano aprire `/browse/equipment` e cercare Unholy Skill. La riga mostra Abilità Sacrilega, poi Unholy Skill con titolo Nome originale. La raccolta lingua su pagina e lista non deve segnalare Skill in quel nome. In inglese una sola occorrenza del nome.
2. `Q36-ranger-vindicator-L4`. Piano → talento di classe del 4° → Preda Prescelta → Funghi e piante. Ricaricare e stampare. Al 4° leggere Preda Prescelta (Funghi e piante), al 1° Vantaggio del Cacciatore (Giustiziere). Scendere al 3°, controllare il 4° in corsivo. Tornare al 4°, scegliere Draghi. In EN leggere Favored Prey (Dragons).
3. `utente-test1-investigator-L5`. Stampare senza modifiche. Al 1° Abilità Naturale con Sapienza (T2) e Sapienza (T3), al 5° Addestramento Generico con Iniziativa Incredibile una sola volta.
4. `QLV-13-pistolero-L5`. Portare al 6°, scegliere Via dello Spellshot al 1°, verificare Dedizione dello Spellshot al 2°, sostituire Colpo Alchemico al 4° con Arcano Base e il talento del 6° con Colpo Fulminante. In Armi impugnare la Pistola a Pietra Focaia, aprire il tiro, selezionare freddo per Colpo di Energia e fuoco per Colpo Fulminante. Titolo Danno con «1d6 perforante (+1d6 fuoco) + 1 freddo», in EN «1d6 piercing (+1d6 fire) + 1 cold». Critico e Triplo indicano ×2 e ×3 sul dado di fuoco. Tirare Danno, due d6 nel totale e il freddo separato. Sul telefono leggere gli attributi title nell'ispettore.
5. `Q19c-spadaccino-finalizzatori-L16`. Aprire il privilegio del 3° nel Piano e Spadaccino → Stile. Entrambi dicono Trucchi Eleganti (Stylish Tricks). Scegliere Acrobazia al 3° e al 7°. In stampa leggere Trucchi Eleganti (Acrobazia) a entrambi i livelli.
6. `QLV-07-guardiano-L19`. Scendere al 10°, scegliere Salvezza dello Scudo nel posto di classe del 10°. In Inventario aggiungere Scudo d'Acciaio, equipaggiarlo e alzarlo in Difesa. A 20 PF leggere «premi qui invece di sottrarre PF» o «press here instead of subtracting HP», senza tagli. Premere direttamente quel pulsante. Attesi 1 PF e scudo abbassato. Ripararlo e rialzarlo, comando usato fino ai preparativi.
7. Stessa fixture → +Bonus → Effetti. Cercare Coraggio Corazzato e poi Osso Duro. Espandere Testo originale (inglese) se chiuso. I due paragrafi devono cominciare con Granted by Armored Courage e Granted by Tough Cookie. Richiudere, resta visibile la nota italiana sulla frequenza esterna al riquadro.
8. `scripts/qa/sessione-finta.mjs`, scena GM come B2004 in `GMSessionManager.dono.dom.test.tsx` (prima Seelah offline, seconda online, due membri online senza nome). Aprire `/gm/session` → Sessione → Giocatori → Dai oggetto su Seelah #2. A 375 ogni nome occupa una riga di almeno 44 px, senza toccare la casella seguente. Solo Seelah #2 spuntata, poi Giocatore #1 e #2. A 1440 controllare i margini. Cambiare scheda del browser e tornare. Nessun errore di lettura di map in AuthContext.
9. `Q19d-investigatore-stratagemmi-L9`. Investigatore → Panoramica → annotare bersaglio Orco e 17. Riaprire, tirare un Colpo con lo Stocco e tornare in Panoramica. Il 17 resta un promemoria manuale fino a inizio turno.

## Non verificato
Nessun browser, suite completa, build, tsc -b, audit o giro. Esaminate le fonti condivise delle scelte, senza costruire un PG per ogni talento o finestra di classe. Da verificare visivamente il troncamento dei nomi più lunghi e la capienza del foglio con molte concessioni. Lasciati invariati ricerca incantesimi, nome sul telefono, dado 3D e i due problemi dei runner.

## Decisioni richieste
Nessuna.
