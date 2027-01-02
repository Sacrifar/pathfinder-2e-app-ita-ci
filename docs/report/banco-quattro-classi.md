# Guardiano, Rodomonte, Tiratore e Investigatore nel banco di certificazione

## Esito

Fatto in locale; il giro intero resta alla CI. Ramo `claude/banco-quattro-db2c41`, base `36e31c142`, niente push e niente PR.

| Commit | Contenuto |
|---|---|
| `3abcd7645` | Guardiano e Rodomonte collegati |
| `8b5a99a41` | Tiratore e Investigatore collegati |
| `07c353dc4` | Revisione indipendente dei valori attesi |

- Il banco passa da 156 a **193 PG**. I primi 156 sono identici a prima per ID, scelte e copioni (confronto completo dei due piani generati).
- **Nessun rosso sui difetti già corretti B1950-B2049** nei PG provati in locale.
- Difetti dell'app trovati: 0 gravi, 2 medi, 7 lievi (uno già noto). Nessuno è stato corretto e nessuna eccezione nuova è stata scritta.
- Quattro difetti **terranno rosso il giro** finché non si correggono:
  - il libro dei trucchetti di Spellshot, nello strato `scheda` (gunslinger-07, 08, 09 e 11);
  - le formule perse cambiando metodologia, negli strati `rimozione` e `scelte` (investigator-01 e 10);
  - i nomi inglesi in quattro testi italiani, nello strato `scheda` (chiunque prenda quei talenti);
  - Empirismo senza Sapienza, nello strato `scelte` (investigator-02, 05, 06 e 07).
- Di questi, in locale sono stati visti gunslinger-08, investigator-01 e 02; gli altri PG sono attesi rossi per la stessa causa.

## PG e copertura

| Classe | PG | Indici | Sottoclassi | Talenti presi | Passi dei copioni |
|---|---:|---|---|---:|---:|
| Guardiano | 7 | 156-162 | nessuna nella classe | 205 | 812 |
| Rodomonte | 9 | 163-171 | sei stili (Battledancer quattro volte) | 281 | 1097 |
| Tiratore | 11 | 172-182 | sei Vie (Spellshot quattro volte, Pistolero e Drifter due) | 311 | 1314 |
| Investigatore | 10 | 183-192 | quattro metodologie e Palatine Detective (due volte) | 307 | 1448 |

Le coperture scoperte sono 0: ogni talento delle liste attese, ogni sottoclasse e ogni scelta ha almeno un PG, oppure un'eccezione che c'era già.

## File e comportamento

Nessun file dell'app è cambiato. Tutto sta in `src/certificazione`, `scripts/giro-banco`, `scripts/qa` e nella guida.

- **Registro, schema e tipi**: le quattro classi stanno in coda a `classi.json`, così il prefisso non si sposta. I campi di stato nuovi sono letti da `strati/numeri.ts` e `strati/mostrato.ts`.
- **Scelte solo nella finestra di classe**: l'abilità del Pistolero e le formule delle Scienze Alchemiche usano il gesto nuovo `finestra` (`banco/istinto.ts`, `banco/gestiBrowser.ts`, `scripts/qa/certificazione.mjs`).
- **Dedizioni di classe imposte al 2°**: Spellshot vale come Wizard Dedication, Palatine Detective come Exorcist Dedication (`CON_DEDIZIONE_EQUIVALENTE` in `banco/prerequisiti.ts`).
- **Oggetti**: precisione di Rodomonte e Tiratore, Deadly Grace, resistenza di Guardian's Armor e grado del Tiratore con armi da fuoco e balestre.
- **Magia d'archetipo preparata**: un incantesimo per slot, nessuna firma, nessun gesto per preparare (la scheda non ha quei posti).
- **Eccezioni**: tolte due voci superate (`ongoing-investigation` e `thorough-research` senza copione). Il conteggio scende da 64 a 62.
- **Guida** `docs/certificazione/aggiungere-una-classe.md`: indici nuovi, gesto `finestra`, precisione di classe, `preparata`, parti inesistenti di `sequenze`.

## Scarti smistati

### Difetti dell'app, dal più grave

1. **Spellshot: il libro tiene 2 trucchetti invece di 4.** Gravità media, probabilità alta per chi gioca uno Spellshot.
   - Caso minimo: Tiratore, Way of the Spellshot, livello 2 con Spellshot Dedication.
   - Atteso: libro con quattro trucchetti arcani comuni, due preparati ogni giorno (description di Spellshot Dedication; Archives of Nethys, Archetypes 122).
   - Ottenuto: «Incantesimi conosciuti 2/2», nessuna distinzione fra libro e preparati, né in scheda né in stampa.
   - Causa: `src/utils/dedicationSpellcastingConfig.ts:57`, alla voce `spellshot` manca `bookCantrips: 4`, che Wizard, Magus e Necromancer hanno.
   - Nel banco: 152 righe rosse in `scheda` su gunslinger-08, tutte di questa causa.
2. **Manca l'addestramento sostitutivo di due talenti.** Gravità media, probabilità media.
   - Caso minimo A: Tiratore già addestrato in Artigianato che prende Munitions Crafter. Atteso: un'altra abilità a scelta. Ottenuto: solo il menu delle quattro formule.
   - Caso minimo B: Investigatore già addestrato in Underworld Lore che prende Underworld Investigator. Atteso: un'altra Lore a scelta. Ottenuto: nessun menu.
   - Fonte: Player Core p. 225 e description dei due talenti. L'app lo fa già per i talenti di stirpe (B1795).
   - Visto con una sonda sulle scelte; non è detto che un PG del banco lo mostri.
3. **Spellshot: gli incantesimi di rango del libro si registrano solo quanti sono gli slot.** Gravità lieve, probabilità media. Basic Wizard Spellcasting fa crescere il libro oltre gli slot, ma non c'è dove scriverlo. È un limite di tutte le Dedizioni che preparano, non solo di Spellshot.
4. **Scienze Alchemiche: cambiare metodologia e tornare indietro svuota le quattro formule.** Gravità lieve, probabilità bassa.
   - Caso minimo: Investigatore di 1° con Alchemical Sciences e le quattro formule di Alchemical Crafting confermate; passa a Empirismo e poi torna ad Alchemical Sciences.
   - Atteso: i quattro posti tornano pieni, come quando si toglie e si riprende il talento (`reconcileCraftingChoices` in `src/utils/alchemicalCraftingFormulas.ts`), e come vuole l'invariante del builder.
   - Ottenuto: quattro formule nel libro ma quattro posti di nuovo vuoti. Riempiendoli il libro arriva a otto.
   - Causa: `applyClassSpecializationSelection` in `src/utils/characterSelections.ts` toglie il talento concesso senza chiamare `reconcileCraftingChoices`.
   - Nel banco, su investigator-01: «sottoclasse method_alchemy formulas» in `rimozione` e «ripresa-formule» in `scelte`. Lo stesso è atteso su investigator-10.
5. **Alchemical Discoveries conta anche i livelli passati.** Gravità lieve, probabilità media. La description dà le formule «each time you level up»; `src/utils/investigatorVials.ts:68-69` calcola `2 + gained*2` a partire dal 2°, anche se il talento è preso dopo.
6. **Scelte che esistono in un solo posto o in nessuno.** Gravità lieve, probabilità media.
   - L'aumento in più di Stylish Tricks, l'abilità del Pistolero e le formule dell'Investigatore stanno solo nella finestra di classe, non nel Piano.
   - Il terreno di Shooter's Camouflage non si può registrare.
   - I rituali non comuni di Thaumaturgic Ritualist (Palatine Detective) non hanno una casella.
7. **Nomi inglesi in quattro testi italiani dell'Investigatore.** Gravità lieve, probabilità alta per chi prende quei talenti.
   - Share Tincture: «per usare Quick Tincture» (`src/data/i18n/feats.it.json:4866`).
   - Lie Detector: «bonus di Pursue a Lead» (riga 4909).
   - Predictive Purchase e Implausible Purchase: «Prescient Planner» (righe 5393 e 5444).
   - Atteso: il nome italiano, come nel resto delle stesse frasi.
   - Nel banco: 18 righe rosse in `scheda` su investigator-01 e 37 su investigator-02, tutte di questa causa.
8. **Empirismo non offre una Sapienza.** Gravità lieve, probabilità bassa. Era già noto come I11 in `banco-gunslinger-investigator-codex.md` e lasciato come seguito: non è un ritorno di B1950-B2049.
   - Caso minimo: Investigatore di 1° con Empirismo, casella dell'abilità di Intelligenza.
   - Atteso: anche Lore, perché il testo dice una qualsiasi abilità basata sull'Intelligenza (Player Core 2 p. 104). Ottenuto: solo Arcano, Artigianato, Occultismo e Società.
   - Causa: `src/utils/featurePlanChoices.ts:313-314`, elenco fisso.
   - Nel banco: una riga rossa in `scelte` su investigator-02; attesa anche su 05, 06 e 07.
9. **Crossbow Crack Shot con un'arma backstabber.** Gravità lieve, probabilità bassa. Contro un bersaglio impreparato, per Archives of Nethys il danno aumentato di backstabber sostituisce i normali benefici del talento, quindi anche i +10 piedi. Le regole del JSON, che l'app segue, tengono i +10 piedi. Letto nei dati, non provato a schermo.

### Errori del banco, corretti

| Dove | Scarto | Correzione |
|---|---|---|
| numeri | Spellshot giudicato come repertorio | gli incantesimi noti seguono gli slot di chi prepara |
| numeri | grado degli incantesimi a 0 per Palatine Detective | i due trucchetti innati della metodologia contano come dati dalla classe |
| numeri | tolta la metodologia, trucchetti, grado e abilità scelta risultavano in più | fanno parte di ciò che la metodologia dà |
| numeri | Skill Stratagem provato contro sé stesso con Pursue a Lead attivo | è un aumento dello stesso bonus, non un secondo bonus |
| scelte | «Wizard Dedication» mancante su Basic Arcana e Basic Wizard Spellcasting | Spellshot Dedication vale come equivalente |
| scelte | riga «Methodology» e abilità scelta di Empirismo ed Esoterica | la riga porta il nome della metodologia; l'abilità si legge dalla sua casella |
| scheda | incantesimi di rango di una Dedizione attesi come preparati | la scheda d'archetipo non ha quei posti |
| rimozione | prova «condizionale» pretesa per Spellshot Dedication | Arcano viene dalla Via, che impone la Dedizione |
| scelte, rimozione | formule di Munitions Crafter cercate nel libro del personaggio | stanno nelle caselle del talento; il catalogo ammesso è scritto nel banco |
| comandi | usi dei due trucchetti di Esoterica «non leggibili» | letti dal testo del privilegio Palatine Detective |
| oggetti | attacco delle balestre semplici più alto dell'atteso | letto il grado del Tiratore per gruppo d'armi |

### Errori dell'atteso

Corretti con la fonte: sono nella tabella della revisione qui sotto.

## Revisione indipendente dei valori attesi

AoN = Archives of Nethys. G&G = Guns & Gears.

| Voce | Esito | Fonte |
|---|---|---|
| S1 Fight or Flight doppio | corretto (nel primo commit) | JSON, un solo ID |
| S2 Bon Mot, replica | corretto | AoN Feats 6466 |
| P1 Ghost Shot | corretto: flourish | AoN Actions 917 |
| P3 Trick Shot, P4 Dance of Thunder | corretti | JSON e G&G |
| P14 Munitions Crafter | corretto: abilità sostitutiva (difetto 2) | Player Core p. 225 |
| I1 Master Detective | corretto: luogo nuovo | AoN class-feature 925 |
| I2 Mystic Aegis, I3 Challenge Insight | corretti | AoN Archetypes 306 |
| I6 Forensic Countermeasures | corretto | AoN |
| I12 Underworld Investigator | corretto: altra Lore (difetto 2) | Player Core p. 225 |
| G1 e S4 flourish | corretti: una volta per round, non per turno, anche nel Tiratore | AoN Traits 606, Player Core p. 139 |
| S3 Illimitable Finisher | confermato | AoN Feats 6181 |
| S5 Fight or Flight, accesso | corretto: l'accesso non è una condizione d'uso | JSON |
| S6 Twirling Throw | confermato | AoN |
| S7 The Bigger They Are | confermato: testo circolare, lettura già annotata | JSON, Player Core 2 |
| S8 You're Next | confermato | JSON |
| P2, P5, I4, I13 scelte all'uso | non applicati: `choices` vale per le scelte che la scheda chiede, queste sono già in `situational`. Per coerenza tolte le `choices` di Targeting Finisher | guida §1 |
| P6 Crossbow Crack Shot | corretto (difetto 9) | AoN |
| P7 Dual-Weapon Reload | confermato: passivo | AoN Feats 3294 |
| P8 Munitions Machinist | confermato | AoN |
| P9 Energy Shot | confermato: arma da fuoco o balestra | AoN Actions 923 |
| P10 Way of the Triggerbrand | corretto: armi combinate | G&G, JSON |
| P11 balestra nei gesti successivi | **non verificata**: AoN ripete l'ambiguità (requisito con balestra, corpo con arma da fuoco). Resta la lettura annotata | AoN, G&G |
| P12 Spell-Woven Shot | confermato | JSON |
| P13 Basic Arcana | invariato, motivo aggiunto fra le interpretazioni: Spellshot Dedication apre la catena | AoN, G&G p. 140 |
| I5 accesso Mantide Rossa | non aggiunto: la tabella non ha un campo per l'accesso e non è un prerequisito | AoN |
| I7 Devise a Stratagem | confermato | AoN, JSON |
| I8 Empirismo | confermato, Lore compresa | Player Core 2 p. 104 |
| I9 Palatine Detective Dedication | confermato: il prerequisito è essere Investigatore; tolta la metodologia dalla condizione | AoN, JSON |
| I10 Cast Out | invariato: AoN non toglie il prerequisito; banco e app accettano la Dedizione Palatine | AoN |
| I11 Scienze Alchemiche | corretto: formula nota e nel libro | JSON, Player Core 2 |

## Comandi eseguiti

In locale un processo del banco per volta, con `maxForks=2`.

- `atteso`, `atteso.schema`, `talenti`, `eccezioni`, `piano`, `regoleClasse`, `mostrato` (`*.test.ts`): verdi. Le prime cinque con `regoleClasse` insieme: 1043 prove su 1043.
- PG provati, uno strato per volta:

| PG | Strati verdi | Strati rossi |
|---|---|---|
| guardian-01 | numeri, scelte, proprieta, scheda, comandi, rimozione, stato, apertura, offerta, copie, oggetti | - |
| swashbuckler-01 | numeri, scelte, proprieta, scheda, comandi, rimozione, stato, apertura, offerta, copie, oggetti | - |
| swashbuckler-03 | numeri, scelte | - |
| gunslinger-05 | numeri, scelte, proprieta, scheda, rimozione, oggetti | - |
| gunslinger-08 | numeri, scelte, proprieta, comandi, rimozione, stato, apertura, copie, oggetti | scheda (difetto 1) |
| investigator-01 | numeri | scelte e rimozione (difetto 4), scheda (difetto 7) |
| investigator-02 | numeri | scelte (difetto 8), scheda (difetto 7) |
| investigator-08 | numeri, scelte, proprieta, scheda, comandi, rimozione, stato, apertura, copie, oggetti | - |
| wizard-01 (controllo sui vecchi) | numeri, scelte, scheda | - |

- `offerta` su gunslinger-08 e investigator-08 dà «expected 0 to be greater than 0»: con un solo PG per parte la fetta del catalogo può restare vuota. Non è un difetto; in CI le parti sono più grandi.
- Gli strati verdi prima delle ultime correzioni non sono stati tutti ripetuti: lo fa il giro in CI.

- `salvataggio` su gunslinger-05, dal worktree: 12 prove su 12. Su gunslinger-08 e investigator-08 11 su 12, perché giravano su una copia senza `.git` e «invalida la parte verde precedente» ne vuole uno.
- `node --test scripts/giro-banco/*.test.mjs scripts/qa/certificazione.test.mjs`: 209 prove su 209.
- Confronto dei due piani: 156 PG su 156 identici.
- `eslint` sui file toccati: pulito.
- test:guardie: non lanciato, il brief lo esclude in locale.
- `npm run check:delegato` senza `--audit` e con `--no-tsc`: verde, con 12 prove pesanti del banco non lanciate (spettano alla CI).

## Checklist

1. Test rosso prima del fix: sì, gli scarti del banco erano rossi; vedi la sezione dedicata.
2. Stringhe in entrambe le lingue: n.a., nessun testo dell'app.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì, le tabelle hanno entrambi e lo schema li confronta con il JSON.
5. Livello: sì, ogni PG passa dal 1° al 20°.
6. Righe inerti nel pannello: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a., nessuna schermata toccata.
9. Doppia applicazione: sì, la precisione di classe e Guardian's Armor si contano una volta sola.
10. Il report dice quello che fa il codice: sì, conteggi riletti dal piano generato.
11. Regola dal manuale: sì, nella tabella della revisione.
12. Giro di critica: sì, i 156 PG rigenerati dopo le ultime correzioni.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: in parte, gli strati interi vanno in CI.
15. Tutte le strade dello stesso dato: sì per i gesti nuovi (sessione, copione del browser, script di QA).
16. Collisioni e doppioni: sì, tolta la voce doppia di Fight or Flight.

Altri lettori controllati: `scripts/giro-banco`, `scripts/qa/certificazione.mjs`, `contratti/scenari.ts`, `contratti/rimozione.ts`.

## Test visti rossi prima del fix

- `numeri.cert`, `scelte.cert`, `scheda.cert`, `rimozione.cert` e `oggetti.cert` su gunslinger-08, `numeri.cert`, `scelte.cert` e `comandi.cert` su investigator-08, `scelte.cert` e `rimozione.cert` su gunslinger-05: rossi per gli errori del banco elencati sopra.
- `eccezioni.test.ts`: rosso con 64 voci contro 62.
- `regoleClasse.test.ts` › «il grado del Tiratore vale per armi da fuoco e balestre»: scritto insieme alla correzione, il rosso visto è quello di `oggetti.cert`.

Nessun CSS toccato.

## Da ricontrollare nel browser

Il gesto `finestra` (menu dell'abilità del Pistolero e «Aggiungi formula» dell'Investigatore) è provato solo nei test, non in un browser vero. PG adatti: gunslinger-05 e investigator-01.

## Non verificato

- `tsc -b`, suite completa e strato `scenari` intero: spettano alla CI.
- I 29 PG nuovi non elencati fra quelli provati, e gli strati non elencati per gli otto provati.
- `costi.json` non ha i tempi dei 37 PG nuovi.
- Il difetto 9 a schermo e la voce P11.

## Decisioni richieste

Nessuna bloccante. Scelte fatte: Spellshot e Palatine Detective valgono come le Dedizioni che sostituiscono; le decisioni prese durante il gioco restano fra gli effetti situazionali.

## Seguiti fuori incarico

`bardic-lore`, `arcane-evolution` e `occult-evolution` hanno ancora `alreadyTrained: "not stated"`: da controllare con la stessa regola di Player Core p. 225.

## Lezione nuova

- Le prove di `scripts/giro-banco/finale.test.mjs` confrontano la punta del ramo: un commit durante la corsa le fa fallire.
- `sequenze.cert.test.ts` gioca solo Ladro e Bardo: «Parte di certificazione vuota» su un'altra classe non è un difetto.
