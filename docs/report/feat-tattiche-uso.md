# Uso al tavolo delle tattiche del Comandante (feat-tattiche-uso)

Base: `origin/claude/feat-dedizione-comandante` (PR #766, unita fino a `d5eaf91ed`): **da unire dopo #766**.

## Esito

G1–G4 fatti: le tattiche preparate si usano al tavolo (CD, numeri, conteggio usi, offerte agli alleati, tiri, Conoscenza (Guerra)). **G5** (avviso in sessione per le tattiche che danno una reazione) è la PR successiva sullo stesso ramo base, non è in questa.

## File e comportamento

- **Carta della tattica preparata** (pannello Tattiche, `TacticUseBlock.tsx`, `tacticUse.ts`, `tacticDC.ts`): TS contro la CD di classe (con le penalità delle condizioni), numeri legati al livello, salto di Prendere l'Altura, carta di Cry Havoc!, conteggio per le 14 a uso limitato con «Usa» / «Di nuovo disponibile». Il conteggio avvisa, non blocca. Campo salvato nuovo: `Character.usedTactics` (con sanificazione in `migrateCharacter`).
- **Azzeramento:** riposo lungo (tutte); Rifocalizzare e fine incontro, anche dal tasto «Fine incontro» (quelle «ogni 10 minuti»); tasto sulla carta.
- **Azioni e stampa** (`characterActions.ts`, `printActions.ts`): solo le preparate, con le stesse righe; la Dedizione ora le vede.
- **Offerte agli alleati** (`allyBuffCatalog.ts`, `allyOffers.ts`, `MyAllyOffersSection.tsx`): cinque voci (Alpinistico, Navale, Aspetta..., Più Grandi Sono, Cercare e Distruggere), possesso `ownedBy: { tactic }`: solo se preparata e non fermata dallo stendardo.
- **Tiri** (`tacticRolls.ts`): Balista (attacco con competenza in armi da guerra e 10d12, menu di chi aiuta 1–4), Rivitalizzazione (10d6), Per Talmandor (Conoscenza (Guerra)).
- **Conoscenza (Guerra)** (`SkillActionsModal.tsx`): con Alpinistico, Navale o Ombre preparate, nota col modificatore sotto Scalare, Nuotare, Nascondersi, Muoversi Furtivamente.
- **Stile:** `tactics-panel.css`. **Testi:** `en.ts`, `it.ts`.

## Cosa c'era prima

- Le tattiche stanno nel pannello **Tattiche** (`TacticsPanel`, scheda e layout desktop), nella sezione «Tattiche giornaliere» delle armi (`WeaponsPanel`, serve a prepararle) e nel modale del Comandante.
- Nel pannello **Azioni** e nella **stampa**, per il Comandante di classe compaiono **tutte le 37**, preparate o no e a qualsiasi livello: sono le azioni della cartella di classe (`characterActions.ts`, `getActionsByClass`). La Dedizione lì non ne vede nessuna.
- L'unica con un tiro è **Cry Havoc!** (`CryHavocCard`, sotto la sua riga nelle Azioni).
- `frequency` c'è nel JSON ma non arriva nelle azioni caricate: non esiste un conteggio degli usi.
- Stendardo: `bannerStopsTactic` ferma ad aura spenta le tattiche il cui testo chiede l'aura.
- Offerte agli alleati: una voce `ability` di `allyBuffCatalog` si offre solo se il possesso è un talento o un incantesimo (`ownedBy`); per le tattiche serve il possesso «tattica preparata».

## Regole che contano (Battlecry!, introduzione del Comandante)

- I compagni di squadra sono scelti ai preparativi (2 + Int). **Il comandante conta come proprio compagno di squadra**: può beneficiare delle sue tattiche.
- Ogni personaggio risponde a una sola tattica per round; non si può Preparare (Ready) una tattica.
- **Brandire** chiede lo stendardo in mano (o sull'arma impugnata): è un requisito diverso dall'aura accesa.
- Gli usi limitati restano anche se la tattica viene tolta e ripreparata nello stesso giorno: il conteggio va per tattica e non si azzera cambiando le preparate.

## Inventario (37)

Sono 37: in `actions/class/commander/` c'è anche `shift-immanence.json`, che è un'azione dell'Esemplare (già esclusa dal loader).

Colonne: **Az.** azioni; **R** requisiti (B = brandire, A = aura dello stendardo, secondo il testo); **Uso** (g = 1 al giorno, 10' = 1 ogni 10 minuti).
Resa: **T** testo; **N** numero o CD derivati mostrati sulla carta; **O** offerta agli alleati; **D** tiro del comandante; **C** conteggio usi.

### Base, mobilità

| Tattica | Az. | R | Uso | Al tavolo | Resa |
|---|---|---|---|---|---|
| Coordinare le Manovre (Coordinating Maneuvers) | 1 | B A | | 1 compagno: Passo gratuito; se finisce accanto a un nemico, reazione Riposizionare | T |
| Ritirata Difensiva (Defensive Retreat) | 2 | B A | | tutti in aura: fino a 3 Passi gratuiti allontanandosi dagli ostili | T |
| Radunarsi a Me! (Gather to Me!) | 1 | A | | tutti: reazione Falcata finendo nell'aura o il più vicino possibile | T |
| Addestramento Alpinistico (Mountaineering Training) | 1 | | | tutti: Velocità di scalata 6 m fino alla fine del prossimo turno; se preparata, Conoscenza (Guerra) al posto di Atletica per Scalare | **O**, speciale |
| Addestramento Navale (Naval Training) | 1 | | | come sopra per il nuoto | **O**, speciale |
| Passaggio tra le Linee (Passage of Lines) | 1 | A | | tutti in aura: scambio di posto con un alleato adiacente consenziente | T |
| Schermo Protettivo (Protective Screen) | 1 | B A | | 1 compagno: reazione Falcata verso un altro; il secondo non provoca reazioni lanciando o tirando a distanza | T |
| Ombre al Chiaro di Luna (Shadows in the Moonlight) | 1/2 | A | | tutti in aura: Seguire l'Esperto per Nascondersi/Furtivamente, armatura non rumorosa; a 2 azioni, fino a 2 lo fanno gratis; speciale Conoscenza (Guerra) | T, speciale |

### Base, offensive

| Tattica | Az. | R | Uso | Al tavolo | Resa |
|---|---|---|---|---|---|
| Doppia Squadra (Double Team) | 2 | | | 1 compagno Spinge o Riposiziona gratis; un secondo reagisce con un Colpo in mischia | T |
| Finiscila! (End It!) | 2 | B A | | se superate i nemici e uno è caduto: Passo per tutti; ostili entro 3 m: TS Volontà contro CD di classe o Fuga (fallimento critico anche Spaventato 2) | **N** (CD) |
| Attacco a Tenaglia (Pincer Attack) | 1 | | | tutti: reazione Passo; i nemici adiacenti sono impreparati contro i vostri attacchi in mischia | T |
| Ricaricare! (Reload!) | 1 | | | tutti: reazione per ricaricare | T |
| Scudi Alzati! (Shields Up!) | 1 | A | | tutti in aura: reazione Alzare lo Scudo / parare / trucchetto scudo | T |
| Colpire Forte! (Strike Hard!) | 2 | B A | | 1 compagno: reazione Colpo | T |
| Atterramento Tattico (Tactical Takedown) | 2 | A | | fino a 2: Falcata a metà; se entrambi adiacenti al nemico: TS Riflessi contro CD di classe o prono | **N** (CD) |

### Esperto

| Tattica | Az. | R | Uso | Al tavolo | Resa |
|---|---|---|---|---|---|
| Alley-Oop | 1 | A | | lancio di un consumabile, il compagno lo prende e lo attiva con una reazione | T |
| Blitz del Taglio alla Fibbia (Buckle-Cut Blitz) | 2 | B A | | fino a 2: reazione Falcata; nemici accanto al percorso: TS Riflessi o Goffo 1 (2) | **N** (CD) |
| Carica Demoralizzante (Demoralizing Charge) | 2 | B A | | fino a 2: Falcata e reazione Colpo; a ogni colpo TS Volontà o Spaventato 1 (2); stesso bersaglio: un solo TS con −1/−2/−3 | **N** (CD e penalità) |
| Cercare e Distruggere (Seek and Destroy) | 2 | A | 10' | fino a 2: Cercare gratis, poi reazione; + metà del tuo livello in danni di precisione al prossimo Colpo contro la creatura appena scoperta | C, **O** (precisione) |
| Scivolare e Sfrigolare (Slip and Sizzle) | 2 | A | | un compagno Sgambetta, il secondo lancia un incantesimo offensivo sul caduto (se usa slot o focus: Rallentato 1) | T |
| Incursione Stupefacente (Stupefying Raid) | 2 | A | | fino a 2: reazione Falcata; nemici adiacenti: TS Volontà o Stupefatto 1 (2) | **N** (CD) |
| Prendere l'Altura (Take the High Ground) | 1 | A | | Falcata verso un compagno, poi reazione Balzo 7,5 m in orizzontale e 4,5 m in verticale (12 m e 7,5 m con Conoscenza (Guerra) leggendaria) | **N** (distanze) |
| Aspetta... (Wait For It...) | 1 | A | | fino a 2: mentre Ritardano o hanno Preparato, +1 di circostanza a CA e TS; a uno si può dare una reazione extra di Riflessi Addestrati (non con la Dedizione) | **O** |

### Maestro

| Tattica | Az. | R | Uso | Al tavolo | Resa |
|---|---|---|---|---|---|
| Ghigliottina Sanguinante (Bloody Guillotine) | 2 | A | g | fino a 3 contro un nemico; il primo danno da prono: TS Tempra o morte; testimoni Volontà o Infermo | C, N (CD) |
| Merlatura di Cadaveri (Corpse Crenellation) | 2 | A | 10' | fino a 2: Falcata e Colpo; se il nemico cade, dà copertura minore | C |
| Muro Specchiato (Mirrored Wall) | 2 | A | 10' | tutti alzano lo scudo; un nemico entro 18 m: TS Tempra o Accecato, con penalità fino a −4 per gli scudi in più | C, N (CD) |
| Assalto a Piranha (Piranha Assault) | 1 | A | 10' | per 1 minuto i compagni ignorano resistenza pari al tuo livello contro il bersaglio | C, **N** (livello) |
| Saltare, Cadere e Bloccare (Pop, Drop, and Lock) | 2 | B A | 10' | fino a 3 sullo stesso nemico: Colpo, Sgambettare, Afferrare, uno ciascuno | C |
| Pronti, Mira, Fuoco! (Ready, Aim, Fire!) | 2 | B A | 10' | fino a 3: ricarica gratis e reazione Colpo a distanza | C |
| Carica Ruggente (Roaring Charge) | 2 | A | 10' | tutti in aura: Falcata doppia; creature entro 3 m: TS Volontà o Spaventato 1/2/3 e Fuga | C, N (CD) |
| Più Grandi Sono (The Bigger They Are) | 1 | B A | | 1 compagno Riposiziona, Spinge o Sgambetta; gli adiacenti aiutano: +1 taglia massima e +1 di circostanza per aiutante (max +4) | **O** (bonus scelto) |

### Leggendario

| Tattica | Az. | R | Uso | Al tavolo | Resa |
|---|---|---|---|---|---|
| Dare il Segnale di Strage! (Cry Havoc!) | 3 | B A | g | tutti Falcano; TS Tempra semplice, 2d6 contundenti + 2d6 sonori, +2d6/+2d6 per partecipante | C; D c'è già |
| Salva dell'Esecutore (Executioner's Volley) | 2 | A | g | tutti: reazione Colpo a distanza sullo stesso bersaglio, danni sommati | C |
| Per Talmandor! Per la Libertà! | 1 | B A | g | tutti in aura: controbilanciare un effetto con il modificatore di Conoscenza (Guerra) | C, **D** |
| Balista Istantanea (Insta-Ballista) | 2 | B A | g | Colpo a distanza 60 m, competenza in armi da guerra, bonus di oggetto = aiutanti (max +4), 10d12 perforanti | C, **D** |
| Rivitalizzazione Sanguigna (Sanguine Revitalization) | 2 | A | g | Falcata e Colpo; emorragia 10 (TS Tempra); i compagni entro 6 m recuperano 10d6 PF | C, **D** (cura), N (CD) |
| Carica della Valchiria (Valkyrie's Charge) | 3 | B A | g | ogni compagno in aura recupera 80 PF, chi è privo di sensi si alza; Falcata doppia e Colpo | C, T |

## Criterio

**Un'offerta esiste solo se cambia un numero sulla scheda dell'alleato.** Le tattiche che concedono solo azioni o reazioni non creano offerte (G5 darà loro un avviso). Gli effetti Foundry di Carica Demoralizzante, Muro Specchiato e Rivitalizzazione sono penalità al TS **del nemico**: niente offerta.

## Regole implementate (description dei dati)

- Alpinistico / Navale: «until the end of your next turn, you and each ally gain a climb [swim] Speed of 20 feet»; «you can use Warfare Lore in place of Athletics».
- Aspetta...: «a +1 circumstance bonus to AC and saving throws until the end of your next turn».
- Più Grandi Sono: bonus di circostanza «equal to the number of squadmates that used their reaction to assist (maximum +4)».
- Cercare e Distruggere: «precision damage equal to half your level on their next successful Strike».
- Balista: «using your proficiency bonus with martial weapons», bonus di oggetto pari a chi aiuta «(maximum +4)», «10d12 piercing».
- Rivitalizzazione: «healed for 10d6». Per Talmandor: «Your counteract modifier is your Warfare Lore modifier».
- Prendere l'Altura: «25 feet horizontally or 15 feet vertically», «40 … 25» con Conoscenza (Guerra) leggendaria.
- Ombre: «use Warfare Lore in place of Stealth for checks you attempt to Hide and Sneak».

## Decisioni

1. Si usano nel pannello Tattiche; la carta di Cry Havoc! resta anche nelle Azioni (approvata).
2. Le tattiche con sola reazione vanno in G5, PR successiva (coordinatore).
3. Azioni e stampa mostrano solo le preparate (approvata).
4. Il conteggio avvisa e non blocca (approvata). «Ogni 10 minuti» si azzera con Rifocalizzare, fine incontro e riposo lungo, oltre che dal tasto.
5. «Fino alla fine del tuo prossimo turno» = offerta di 2 round: resta per tutto il turno dopo e cade all'inizio di quello seguente, cioè dopo il giro dei nemici (con 1 round cadrebbe prima del turno utile).
6. Più Grandi Sono e Cercare e Distruggere sono spunte facoltative sul tiro, mai sempre attive. La spunta di Cercare usa il selettore `damage` (serve a mischia e distanza) e può comparire anche su un incantesimo con tiro per colpire.
7. `includesSelf` (la carta del comandante) solo per Alpinistico e Navale, che dicono «all squadmates»; nelle altre i compagni sono scelti.
8. Balista con la progressione automatica: potenza e bonus di chi aiuta sono entrambi di oggetto, vale il più alto.
9. Lo speciale di Conoscenza (Guerra) è una nota col modificatore sotto l'azione (come Tattiche Ingannevoli), non un tiro a parte: si tira dalla riga dell'abilità Conoscenza (Guerra).
10. Lo stendardo spento ferma tasti e offerte d'aura solo con la Dedizione (B761 della #766).

## Comandi eseguiti

- `npx vitest run <file pertinenti> --poolOptions.forks.maxForks=2`: 90 file, 1121 test; 2 rossi per le fixture della Dedizione dopo l'unione di W, corretti e ripassati (`tacticOffers`, `TacticsPanel*`: 4 file, 19 test verdi). Dopo l'ultima unione (`d5eaf91ed`), con anche `src/i18n` e `src/data/i18n`: 140 file, 1764 test, 1 rosso di glossario mio (counteract = «controbilanciare»), corretto e ripassato.
- `npx tsc -b`: pulito. `npm run lint`: 0 errori, 60 avvisi.
- test:guardie, audit, suite completa, build: **non lanciati**, il brief li lascia alla CI. `ruleFields.audit.test.ts` è modificato e non è stato eseguito.

## Checklist

1. Rosso prima: sì, con le note sotto. 2. Due lingue: sì (EN e IT, con test in italiano). 3. Niente inglese in IT, metri: sì nei testi nuovi. 4. Slug e `_id`: n.a. per le tattiche (si salvano gli `_id` delle azioni); la Dedizione è rilevata dalle funzioni della #766. 5. Livello: sì (salto a 14/15). 6. Righe inerti: nessuna riga nel pannello situazionale. 7. Derivati non salvati: sì (si salvano solo `usedTactics`). 8. Desktop e telefono: stesso componente; non visto nel browser. 9. Doppia applicazione: nessun modulo dedicato su queste tattiche. 10. Report e codice: sì. 11. Regole citate: sopra (description; il manuale Battlecry! per l'introduzione). 12. Advisor: sì. 13. Estensione: cinque offerte, lette una a una (sopra). 14. Test dell'area: sì. 15. Lettori: carta, Azioni, stampa, offerta, carta ricevuta, tiro. 16. Chiavi: offerte e tiri con chiavi uniche (test del catalogo).

## Test visti rossi

- `tacticUse.test.ts` (tabella, CD), test di azzeramento e `RestModal.tacticUses`, `TacticsPanel.use`: rossi al primo giro o con la funzione disattivata.
- `tacticOffers.test.ts`: velocità, Più Grandi Sono, Cercare rossi al primo giro; durata, +1 di Aspetta, nomi italiani e ritiro rossi con una mutazione.
- `tacticRolls.test.ts` e `TacticsPanel.rolls`: rossi con tiri, salto o nota disattivati.
- Non visti rossi: il filtro «solo preparate» di Azioni e stampa (scritto dopo il codice; i test preesistenti rotti mostrano il cambio), «Più Grandi Sono e Cercare non cambiano i totali», il DOM del menu «Compagni che aiutano», il test IT dei tasti.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `tactics-panel.css` perché le tattiche sulla scheda sono sue (sezione 2 della mappa).

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.tactic-use`, `.tactic-use-line`, `.tactic-use-frequency` | non c'era | non misurato: nessun browser | non c'era | non misurato: nessun browser |
| `.tactic-use-button`, `.tactic-use-rolls` | non c'era | non misurato: nessun browser | non c'era | non misurato: nessun browser |
| `.tactic-use-assisting select` | non c'era | non misurato: nessun browser | non c'era | non misurato: nessun browser |

## Da ricontrollare nel browser

Fixture: Comandante 17 umano (Int 18, Des 16), scheda → Tattiche. Ogni ricetta a 1440 e 375, in IT ed EN.

1. Prepara Carica Ruggente. Atteso sulla carta: «TS su Volontà contro CD N» (N = CD di classe della scheda), «Una volta ogni 10 minuti», tasto «Usa» alto almeno 44 px. Premi «Usa»: «Usata · …» in rosso e «Di nuovo disponibile»; il dettaglio non si apre. Difesa → «Fine incontro»: torna «Usa».
2. Stessa fixture: nel pannello Azioni e in «Stampa» compare solo Carica Ruggente tra le tattiche.
3. Prepara Balista Istantanea. Atteso: menu «Compagni che aiutano» 1–4, due tasti; con 4 l'attacco sale di 3 rispetto a 1; il tiro compare nella finestra dei dadi e nello storico.
4. Prepara Rivitalizzazione e Per Talmandor: «cura 10d6»; «Controbilanciare (Conoscenza (Guerra)) +M», M = modificatore della riga Conoscenza (Guerra).
5. Prepara Addestramento Alpinistico: Abilità → Atletica → Scalare: nota «Puoi usare Conoscenza (Guerra) (+M) al posto di Atletica…».
6. In sessione con un secondo PG: «Le mie offerte» → Addestramento Alpinistico (fonte «tattica»): l'alleato accetta e ha scalata 6 m; il comandante ha la sua carta. Dopo due inizi di turno del comandante spariscono.
7. Offri Più Grandi Sono con «Compagni che aiutano» 3: sul tiro di Atletica per Spingere dell'alleato c'è la spunta +3; il totale di Atletica non cambia.
8. Comandante di classe, stendardo spento: i tasti restano attivi. Guerriero con Dedizione e due Eccellenze Tattiche, Cercare e Distruggere, stendardo spento: «Usa» disattivato.

## Non verificato

- Niente nel browser: misure, contrasto, impaginazione del tasto lungo «Controbilanciare (Conoscenza (Guerra))» a 375.
- Sincronizzazione vera in sessione (solo funzioni pure).
- Audit degli effetti, test:guardie, suite completa, build.

## Correzioni dopo le revisioni (Claude e Gemini)

Ogni punto è stato visto rosso con un test prima della correzione (8 test rossi): tutti veri.

1. «TS su {TS} contro CD» e «TS base su {TS}» (glossario: «semplice» è la prova semplice).
2. Balista: chi aiuta entra come buff di oggetto, quindi non si somma a un mutageno né alla progressione automatica.
3. Carta di Cry Havoc! nel pannello tattiche: testo e scelta chiari sul fondo scuro (select 44 px).
4. Più Grandi Sono: l'effetto dell'alleato segue il numero di compagni della nuova offerta.
5. Cercare e Distruggere: la spunta dice precisione (`type: 'untyped'` non copre più `damageCategory: 'precision'`).
6. Anche Curare Ferite (10 minuti) azzera le tattiche «ogni 10 minuti»; senza Medicina né Focalizzazione restano «Fine incontro», riposo lungo e il tasto sulla carta.
7. Tre spazi persi.

Da ricontrollare nel browser in più: carta di Cry Havoc! leggibile (IT, 1440 e 375); «Curare Ferite» restituisce Carica Ruggente.

Controlli dopo le correzioni: `tsc -b` pulito; 199 file, 2418 test verdi (tattiche, riposo, offerte, situazionali, danni, `classiCondiviseModali`, `src/styles`, i18n, hooks); lint 0 errori, 60 avvisi preesistenti.

## Visto di passaggio

- Radunarsi a Me! è fermata ad aura spenta (Dedizione) perché il testo nomina l'aura, ma segnala tutti i compagni: criterio della #766, non toccato.
