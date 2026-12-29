# F6 · Analisi «cheat sheet del GM» e «capacità a ricarica dei mostri»

Richiesta utente (2026-11-15): «nel cheat sheet ci sono sicuramente altre info utili che possono essere messe, vedo che manca ad esempio grapple ecc.; poi ci sono creature che hanno attacchi speciali o abilità che si rigenerano in alcuni casi (tiro di dado o altro): guarda se vengono gestite».
Solo analisi: nessun file di codice toccato. Numeri ricavati da script Node sui JSON in `src/data/pf2e` (stessi pack del Bestiario: tutti tranne quelli esclusi da `scripts/generate-creature-index.mjs`), 6.121 file creatura (`type: npc`).

## 0. Sintesi

1. **Cheat sheet**: oggi ha 8 tabelle numeriche (CD per livello, CD semplici e aggiustamenti, XP, caduta, danni ambientali, porte/muri, Forzare, Guadagnare reddito) e 6 blocchi di regole brevi (copertura, terreno, morente, incoscienza, individuare le creature, prova semplice con tiro). **Nessuna azione di combattimento** (Afferrare, Spingere, Sgambettare, Disarmare, Fuggire, Riposizionarsi, Fintare, Demoralizzare, Aiutare…), **nessuna penalità per attacchi multipli, nessun fiancheggiamento, nessun danno persistente/prova di recupero, nessuna condizione**: una nota in fondo rimanda al browser dei contenuti (`gmCheat.ui.browseNote`). Le descrizioni complete e tradotte di tutte le azioni e condizioni esistono già e sono raggiungibili anche dalla ricerca rapida del pannello GM (categorie `actions` e `conditions`).
2. **Ricariche**: il formato «non può usare X di nuovo per 1d4 round» riguarda circa **1.250 creature su 6.121 (20%)**; altre ~1.200 hanno una Frequenza (una volta al giorno / all'ora / al minuto / a round). **Nel GM non c'è nulla che le gestisca**: nessun segno «usata», nessun contatore, nessun decremento a inizio turno. Il testo dell'azione è copiato così com'è (il dado «1d4» diventa un link che tira ma non ricorda niente).
3. **Scoperta collegata** (tocca anche la precisazione dell'utente su Grab/Knockdown/Constrict): nelle creature le abilità universali sono **solo un nome** (`@Localize[PF2E.NPC.Abilities.Glossary.Grab]` → «Grab»; gli effetti d'attacco `attackEffects` → «plus grab»). Il testo che dice cosa fa «Grab» non è nel repo: 3.719 creature (61%) usano almeno un'abilità del glossario, 2.373 (39%) un effetto d'attacco. Va scritto da noi (una volta sola) e usato sia nel cheat sheet sia nello statblock.
3b. **Effetti dei Colpi (punto 3, §4b)**: 1.251 creature (20%) hanno Grab/Knockdown/Push/Pull sul Colpo, altre migliaia hanno Constrict, Swallow Whole, Engulf, Trample, Rend come azioni. Lo statblock mostra solo il nome inglese in minuscolo («… plus grab»): nessuna regola, nessuna azione richiesta, nessuna CD di Fuga (= 10 + Atletica, presente nel 95% dei casi), nessuna condizione proposta. Nel tracker le condizioni si applicano solo alle righe-mostro, **non ai PG** (che sono il bersaglio tipico). Proposta: riquadro «Effetti» espandibile sotto il Colpo + tiro di Atletica + «Applica…» (lotti L17-7…L17-10).
4. **Proposta**: 6 lotti piccoli (§5): L17-1…L17-3 cheat sheet (dati curati → UI → glossario mostri), L17-4…L17-6 ricariche (parser puro → stato GM-only + decremento a inizio turno → UI). Nessuna regola Firestore nuova.
5. **Decisioni da riportare** (§6): tempo di decremento a inizio turno del mostro; stato visibile solo al GM; niente ricariche in sessione senza GM; termini «Ricarica / In ricarica / Pronta»; schede d'azione scritte da noi (parafrasi brevi) con rimando al testo completo già tradotto.

---

## 1. Stato attuale del cheat sheet

File: [src/data/gmCheatSheet.ts](../../src/data/gmCheatSheet.ts) (tabelle e funzioni pure, già testate), [src/components/desktop/GMCheatSheet.tsx](../../src/components/desktop/GMCheatSheet.tsx) (modale: indice laterale o pillole sotto 993 px, ricerca per parole, tabelle con scorrimento interno, `FlatCheckRoller` che tira un d20 segreto), stili `gm-cheat-sheet.css`, testi `gmCheat.*` in `en.ts`/`it.ts`. Le sezioni sono dichiarate in `CHEAT_SECTIONS` (id, tipo `table`/`rules`, `titleKey`, `searchKeys`); la parità EN/IT dei testi è garantita da `GM_CHEAT_I18N_KEYS` + test.

| Sezione | Contenuto |
|---|---|
| CD per livello | CD 0-25 e CD per rango dell'incantesimo |
| CD semplici e aggiustamenti | per competenza, facile…incredibilmente difficile, rarità |
| Punti esperienza | per differenza di livello (−4…+4), pericoli, traguardi |
| Caduta | danni, superficie morbida, massimo, caduta su una creatura |
| Danni ambientali | minore…massiccio (dadi) |
| Porte, muri, saracinesche | CD scalare, durezza, PF, soglia di rottura |
| Forzare | CD di Atletica |
| Guadagnare reddito | per livello del compito e competenza |
| Regole brevi | Copertura, Terreno, Morte e morente, Incoscienza, Individuare le creature, Prova semplice (+ tiro d20) |

Il limite è voluto e dichiarato nel file dati («le condizioni e le azioni di abilità NON sono ricopiate qui») ma l'uso al tavolo lo smentisce: durante un combattimento il GM cerca soprattutto «cosa succede se il mostro Afferra / se il PG Sgambetta», non la CD di una porta.

## 2. Cosa manca (confronto con le regole di combattimento)

Colonna «Dove è già» = dove il GM può già arrivare oggi senza cheat sheet. Nomi italiani = quelli dell'app (`actionNameTranslations`, `conditionNameTranslations`, `docs/GLOSSARIO-IT.md`): **Sgambettare** (Trip), non «Sbilanciare»; **fiancheggiare/fiancheggiamento** (flanking), non «accerchiamento».

### 2.1 Azioni (id Foundry nei pack `actions/basic` e `actions/skill`; tutte hanno già la descrizione italiana in `actions.it.json`)

| Gruppo | Azioni da aggiungere | Dove è già |
|---|---|---|
| Manovre di Atletica | Afferrare (Grapple), Spingere (Shove), Sgambettare (Trip), Disarmare (Disarm), Riposizionarsi (Reposition), Fuggire (Escape, basic) | Ricerca rapida `actions`; sulla scheda del PG le azioni di abilità |
| Inganno / Intimidire | Fintare (Feint), Demoralizzare (Demoralize), Creare un Diversivo (Create a Diversion) | idem |
| Supporto e difesa | Aiutare (Aid), Alzare uno Scudo (Raise a Shield), Mettersi al Riparo (Take Cover), Cercare (Seek), Intuire le Intenzioni (Sense Motive), Indicare (Point Out) | idem |
| Tempo e posizione | Preparare (Ready), Ritardare (Delay), Gettarsi a Terra / Alzarsi (Drop Prone / Stand), Passo (Step), Rotolare Attraverso (Tumble Through), Aggrapparsi a un Bordo / Fermare una Caduta | idem |
| Furtività | Nascondersi (Hide), Muoversi Furtivamente (Sneak) | La sezione «Individuare le creature» dice solo come si colpisce un nascosto |
| Movimento di abilità | Scalare, Nuotare, Mantenere l'Equilibrio, Salto in alto/in lungo (CD tipiche) | idem |
| Cure | Prestare Primo Soccorso, Curare Ferite (CD 15/20/30/40 e dadi) | idem |

### 2.2 Regole comuni

| Regola | Stato | Nota |
|---|---|---|
| CD per livello e difficoltà | **c'è** | |
| Copertura | **c'è** | |
| Bersagli nascosti/non individuati, Occultato | **c'è** | |
| Cadute, morente/ferito/condannato, danno massiccio | **c'è** | |
| Prova di recupero da morente | **c'è** (`recoveryCheckDc`) | |
| **Penalità per attacchi multipli (MAP)** | manca | −5/−10; agile −4/−8; vale per ogni azione con il tratto attacco (Colpire, Afferrare, Spingere…), da confermare sul manuale (§2.4) |
| **Gradi di successo** (±10 dalla CD, 20/1 naturale sposta di un grado) | manca | base di tutto il resto |
| **Fiancheggiamento** | manca | impreparato (−2 CA) per chi è fiancheggiato; servono due nemici/alleati sul lato opposto e portata |
| **Danni persistenti e prova di recupero** | manca | prova semplice CD 15 a fine turno (CD 10 con aiuto o cura adatta) |
| **Tiro salvezza base** | manca | critico = 0, successo = ½, fallimento = pieno, fallimento critico = ×2 |
| **Reazioni / Colpo Reattivo** | manca | 1 reazione per round, si ripristina a inizio turno |
| **Accerchiamento / spazi** | dubbio | il PF2e Remaster non ha accerchiamento: è il fiancheggiamento (decisione terminologica in §6) |
| **Tiri secondari** | da chiarire | nel brief dell'utente non è definito: ipotizzo «prove segrete e tiri salvezza base»; se intendeva altro, chiedere |
| Condizioni frequenti | manca | vedi sotto |

### 2.3 Condizioni
Tutte le 43 condizioni hanno nome e descrizione italiana (`conditionNameTranslations`, `conditions.it.json`) e il GM le assegna già ai combattenti (`CombatantConditions`). Nel cheat sheet manca una **scheda riassuntiva** delle più usate: Impreparato, Spaventato, Afferrato, Trattenuto, Immobilizzato, Prono, Accecato, Abbagliato, Assordato, Stordito, Rallentato, Paralizzato, Nauseato, Maldestro/Infiacchito/Stupefatto, In fuga, Occultato/Nascosto/Non individuato, Invisibile, Danni persistenti. Una riga ciascuna (cosa cambia, come finisce).

### 2.4 Punti da verificare sul manuale prima di scrivere i testi
I manuali .txt sono a due colonne e il grep non restituisce i riquadri di regole interi: il delegato di L17-1 deve **leggere** (non solo grepare) Player Core (azioni di base, combattimento, condizioni) e GM Core (pag. 53 CD), e annotare pagina e termini nel proprio report. Casi dubbi: la MAP vale per le azioni con tratto attacco (nei dati: Afferrare, Spingere, Sgambettare, Disarmare, Riposizionarsi, Fuggire, Forzare hanno `attack`; Fintare e Demoralizzare no); chi ha il tratto `attack` si legge in `system.traits` dei JSON delle azioni.

## 3. Come mostrarlo senza sovraccaricare

Principi: **riassunto in una riga + testo completo a un clic**, nessuna tabella larga su mobile, ricerca che trova anche per nome inglese («grapple» → Afferrare).

1. **Raggruppare l'indice** (oggi 14 voci piatte, con le nuove sarebbero ~22): tre blocchi — «In combattimento» (nuovi: Gradi di successo e MAP, Azioni di combattimento, Condizioni frequenti, Danni persistenti e fiancheggiamento, + Copertura e Prova semplice spostate qui), «Mostri» (Abilità dei mostri, Ricariche: §4/§5), «Numeri e viaggio» (le 8 tabelle attuali, Terreno, Morente, Incoscienza). Combattimento per primo: è ciò che serve a metà partita.
2. **Schede d'azione compatte** (un `<details>` per azione, chiuso): intestazione con nome IT, costo (icona azione), tratto principale; corpo di 3-4 righe — *Prova* (contro cosa), *Successo critico / Successo / Fallimento / Fallimento critico*, *Note*. Su desktop due colonne, su mobile una. Un pulsante «Testo completo» apre il dettaglio già tradotto con `BrowseItemDetailBody` (lo stesso componente della ricerca rapida) in una sovrapposizione, senza lasciare il cheat sheet.
3. **Testi delle schede scritti da noi**, parafrasi brevi (non copia del manuale) in `en.ts`/`it.ts` con chiavi `gmCheat.combat.*`; i dati strutturati (id Foundry, costo, statistica bersaglio) in `src/data/gmCheatCombat.ts`. Un test verifica che ogni id esista in `getActions()` e che le chiavi EN/IT coincidano.
4. **Ricerca**: `searchKeys` di ogni scheda comprende nome IT, nome EN (`actionNameTranslations` al contrario) e le parole chiave della scheda; la funzione `filterCheatSections` resta invariata.
5. **Condizioni**: elenco di pulsanti-pillola (nome IT), uno riga di effetto sotto ciascuna, clic = descrizione completa (stesso componente). Niente nuovo testo lungo.
6. **Cosa NON mettere**: azioni di classe (≈25 file in `actions/class`), azioni di esplorazione/riposo (già in ricerca rapida), tutte le CD di abilità (un rimando alla tabella «CD per livello» basta).

## 4. Capacità a ricarica dei mostri

### 4.1 Cosa dice il bestiario (censimento sui 6.121 file creatura)

Creature che hanno almeno un'azione/attacco con il formato indicato (una creatura può comparire in più righe):

| Formato | Creature | Esempio reale | Come si presenta nei dati |
|---|---|---|---|
| **A. «non può usare X di nuovo per 1d4 round»** con tiro cliccabile | 1.012 | Draghi «Breath Weapon» (164 volte), Devastating Blast, Poison Breath, Hellfire Breath… | `[[/gmr 1d4 #Recharge Breath Weapon]]{1d4 rounds}`. Formule: 1d4 (1.021 volte), 1d6 (36), 1d10 e 1d4+1 (1 ciascuna) |
| **B. come A, dado scritto senza link** | 53 | Tenome «Burst of Speed», Scamp «Acid Breath» | `can't use … again for 1d4 rounds` (dopo la pulizia del testo A e B sono identici) |
| **C. stesso schema, durata fissa o condizione** | 112 | «can't Rage again for 1 minute», «again for 2 rounds», «again until it has used Inflate Bellows» | durata numerica ≈ 30 su «1 minute», alcune «1 day»/«2 rounds»; le condizioni («until…») non sono numeri |
| **D. ricarica condizionata** | 158 | Talento «Draconic Momentum»: «recharges its Breath Weapon whenever it scores a critical hit»; Bone Croupier «Change of Luck»: tira 2d6 a inizio turno, ricarica con 7 o 11 | testo libero; un caso con tiro ripetuto a ogni turno |
| **E. Frequenza dichiarata** (`system.frequency`, ripetuta anche nel testo come «Frequency once per…») | ≈1.220 | «once per day» (≈570 creature), «once per round» (≈496), «once per hour» (128), «once per N minutes» (≈110 voci), «three times per day», «once per turn», «once per week/month/year/century» | per unità: round 487, giorno 606, turno 52, ora 128, minuto 64, 10 minuti 50, mese 7, settimana 3, anno 14 voci |
| **F. «solo una volta per round»** nel testo | 57 | Will-o'-wisp «Feed on Fear» | già coperta da E nella maggior parte dei casi |
| G. Prove semplici di ricarica | 0 | — | non esistono nel bestiario |

Totale «ricarica a dado o durata» (A+B+C+D+altri tiri a durata): **≈1.250 creature (20%)**. Con le Frequenze (E): **≈2.190 creature, circa un terzo del bestiario**. La formula quasi universale è «1d4 round» (regola di Monster Core per le armi a soffio e per quasi tutte le abilità potenti); il resto sono eccezioni testuali.

Nota: 1d4 compare anche come durata di condizioni (stordito per 1d4 round, 2d4 ore di Fatigue…): **non** sono ricariche e il parser non deve confonderle (il filtro è «non può usare … di nuovo per»).

### 4.2 Cosa fa oggi l'app

- [foundryCreatureToGMMonster.ts](../../src/utils/foundryCreatureToGMMonster.ts) (`convertAction`, righe ~160-170): l'azione diventa `{ name, cost, text }`; il testo è la descrizione pulita (`cleanCreatureText`) con davanti i tratti. Il link `[[/gmr 1d4 …]]{1d4 rounds}` è ridotto a «1d4 rounds». `system.frequency` viene **scartato come campo** (resta solo la riga «Frequency once per day…» nel testo, in 1.394 voci su 1.418).
- [GMMonsterStatBlock.tsx](../../src/components/desktop/GMMonsterStatBlock.tsx) (~righe 630-655): `splitTextWithDice(action.text)` trasforma ogni dado in un pulsante `gm-dice-link` che **tira e basta** (`roll(key, dice, label)`, segreto/pubblico secondo l'interruttore). Il risultato resta solo come numero accanto al dado e nel registro dei tiri; non è collegato a nessuna azione né a un combattente.
- Tracker/sessione: `InitiativeEntry` ([gmSessionLogic.ts](../../src/services/gmSessionLogic.ts)) ha `conditions`, `healthBand`, e (GM-only) `hp`, `ac`, `note`; **nessun campo per stati per-azione**. `nextTurn`/`prevTurn` calcolano solo `currentTurn` e `round`; il passaggio di turno è un `changeSession({ currentTurn, round })` in `SheetInitiativePanel.handleAdvanceTurn` / `GMSessionManager` (`onTurn`). **Nulla viene scalato a inizio turno** (nemmeno le durate delle condizioni).
- Conclusione: le capacità a ricarica **non sono gestite**: il GM deve ricordare a mente (o sulla nota di 200 caratteri del combattente) che il drago ha soffiato al round 2 e quando torna.

### 4.3 Perché questa architettura regge

- Lo stato per combattente GM-only ha già la strada pronta: `splitMonsterStats`/`mergeMonsterStats` ([gmRollSecrets.ts](../../src/services/gmRollSecrets.ts)) separano `hp/ac/note` dal documento pubblico e li scrivono in `gmState/monsterStats` (`{ stats: { [idCombattente]: {…} } }`). La regola di `firestore.rules` (~riga 107) accetta **qualunque mappa** come `stats`: aggiungere un campo `cooldowns` non richiede nessuna regola nuova.
- Il `GMMonsterStatBlock` conosce già `combatantId` (la riga della tabella a cui è collegato): senza combattente selezionato (anteprima dall'archivio) il pulsante «Usa» non deve comparire.
- In una sessione **gmless** (i membri aggiungono i mostri) non c'è area privata (`firestore.rules`: «not even the members of a gmless session»): lì lo stato non si può salvare in modo riservato → niente pulsante (decisione D3).

## 4b. Effetti aggiunti ai Colpi dei mostri (Grab, Knockdown, Push, Constrict, Swallow Whole…) — punto 3

Aggiunta dell'utente: «ci sono anche casi di attacco con grapple, ad esempio, che non sono sempre chiare».

### 4b.1 Come sono nei dati (6.121 file creatura)

| Dove | Cosa | Creature |
|---|---|---|
| Campo `attackEffects` del Colpo | `grab` 836, `improved-grab` 205, `knockdown` 168, `improved-knockdown` 40, `push` 57, `improved-push` 29, `pull` 7 (più centinaia di effetti propri della creatura: veleni, malattie, `web-trap`, `wicked-bite`…, 807 slug distinti) | **1.251** hanno almeno un Grab/Knockdown/Push/Pull sul Colpo |
| Azioni a parte (a volte come reazione/azione del glossario) | Grab 750, Constrict 198 (+ Greater Constrict 45), Improved Grab 188, Swallow Whole 165, Knockdown 159, Trample 119, Rend 76, Engulf 28, Push 27, Improved Knockdown 35, Improved Push 12, Pull 5 | decine di migliaia di righe in totale; testo `@Localize…Glossary.<Termine>` = **solo il nome** |
| Abilità di una creatura che dipende da «afferrato» | es. Coccodrillo «Death Roll» (Requisito: il coccodrillo ha una creatura Afferrata) | testo libero con link alla condizione |

Per il GM serve poi la **CD di Fuga**: è la CD di Atletica della creatura che afferra (10 + modificatore di Atletica; è la regola dell'azione Fuggire nei dati). L'Atletica sta in `system.skills.athletics.base`: **1.187 delle 1.251** creature con effetto hanno Atletica (95%); 64 no (es. Bida, Lie-Master, Squirrelwind).

### 4b.2 Cosa mostra oggi lo statblock

- **Colpo** ([GMMonsterStatBlock.tsx](../../src/components/desktop/GMMonsterStatBlock.tsx) ~righe 500-600): il danno è una stringa (`attack.damage`, costruita in `damageText` di [foundryCreatureToGMMonster.ts](../../src/utils/foundryCreatureToGMMonster.ts) ~righe 131-141) con gli effetti accodati come parole minuscole: **«1d10+4 piercing plus grab»**, **«2d8+9 bludgeoning plus improved grab»**. Solo il nome inglese, nessun tooltip, nessun link, nessuna spiegazione. I dadi si lanciano da pulsanti (attacco, danno, critico, persistente); l'effetto no.
- **Azione «Grab»/«Knockdown»/«Constrict»/«Swallow Whole»…** (blocco azioni, ~righe 630-655): il testo è la parola stessa (`Grab`, `Improved Knockdown`) col costo; «Constrict» mostra danno e CD ma non dice **chi** colpisce (le creature afferrate o trattenute) né che il tiro salvezza è base.
- **Cosa il GM non può capire dal pannello**: quante azioni costa (1 azione, o gratuita con «Improved»), che dopo il Colpo va un tiro di **Atletica contro la CD di Tempra** del bersaglio, che non conta per la penalità per attacchi multipli, la **condizione risultante** (Afferrato su successo, Trattenuto su successo critico, fino a fine del *suo prossimo* turno), la **CD di Fuga**, e che Knockdown = Sgambettare, Push = Spingere, Pull = Riposizionarsi.
- Il testo di «Grab»/«Improved Grab» ecc. non è nel repo (le stringhe `PF2E.NPC.Abilities.Glossary.*` del sistema non sono importate): va scritto da noi, come per il glossario del §3 (L17-3).

### 4b.3 Come si applica una condizione nel tracker oggi

- `updateSessionMonsterConditions(code, id, op)` ([gmSession.ts](../../src/services/gmSession.ts) ~riga 440) aggiunge/toglie una condizione a una **riga della tabella che è un mostro** (`session.monsters[].conditions`, pubblica). Il selettore è il `ConditionBrowser` completo (lento per una condizione sola) dal chip «+» della riga.
- **I personaggi giocatori non hanno condizioni nel tracker**: `CombatantConditions` si mostra solo con `e.isMonster` (`SessionPanel.tsx` ~riga 458; `MobileInitiativePanel.tsx` ~riga 75). Ma il bersaglio di un Grab è quasi sempre un PG. Oggi il GM può solo dirlo a voce (o far applicare la condizione al giocatore dalla sua scheda).
- **Nessuna scadenza**: le condizioni restano finché le tolgono a mano (non c'è decremento a inizio turno, né durata). «Fino alla fine del prossimo turno del mostro» è una promemoria nel testo.
- Il collegamento statblock→riga esiste già (`combatantId`, riga scelta nello statblock), ma non c'è un «bersaglio».

### 4b.4 Regole di riferimento (Monster Core, Ability Glossary pp. 358-360; sintesi nostra)

- **Grab** (1 azione): requisito: ultima azione = Colpo riuscito che elenca Grab, oppure il mostro ha già una creatura afferrata/trattenuta. Il mostro tenta di **Afferrare** il bersaglio con la parte del corpo usata; il tentativo **non conta** nella penalità per attacchi multipli. Può anche **rinnovare** la presa fino alla fine del proprio prossimo turno.
- **Knockdown** → Sgambettare; **Push** → Spingere (la distanza elencata sostituisce quella standard); **Pull** → Riposizionarsi; stessa regola (azione, requisito, non conta per la MAP).
- **Improved Grab / Knockdown / Push**: l'effetto è **azione gratuita** innescata dal Colpo che lo elenca; rinnovare una presa già in corso richiede comunque un'azione.
- **Constrict** (1 azione): il danno elencato a ogni creatura afferrata o trattenuta; **tiro salvezza base di Tempra** alla CD indicata. **Greater Constrict**: chi fallisce perde i sensi (e se riesce è immune 1 minuto).
- **Engulf** (2 azioni): Passo fino al doppio della Velocità, tiro di Riflessi alla CD indicata; chi fallisce è afferrato, rallentato 1, subisce danni a ogni turno; Fuga con la CD indicata. **Swallow Whole** (1 azione, attacco): prova di Atletica contro CD di Riflessi; la creatura inghiottita è afferrata, rallentata 1 e inizia a soffocare; esce con Fuga. **Trample** (3 azioni): Passo e Riflessi base. **Rend**: dopo due Colpi riusciti dello stesso tipo, danni del Colpo di nuovo in automatico.
- Condizioni risultanti dall'azione Afferrare (testo italiano in `actions.it.json`): successo critico = **Trattenuto**, successo = **Afferrato**, fino a fine del turno successivo del mostro salvo che si muova o il bersaglio Fugga. Sgambettare: **Prono** (successo critico: anche 1d6 contundenti). Spingere: spostamento (5 ft, 10 su critico).
- **Da confermare nel manuale al momento dell'implementazione** (lotto C1): pagina e testo esatto di Swallow Whole su un bersaglio più piccolo, danni di Constrict, effetto di Rend su critico.

### 4b.5 Proposta: «riquadro Effetti» sotto il Colpo (e sotto le azioni del glossario)

1. **Riga di chip** subito sotto il Colpo: un chip per ogni effetto riconosciuto (`Afferrare`, `Afferrare migliorato`, `Sgambettare`, `Spingere`). Il nome è quello dell'app (Afferrare/Sgambettare/Spingere/Riposizionarsi), l'etichetta inglese resta tra parentesi: «Afferrare (Grab)». Un chip apre un **riquadro espandibile** (stesso componente a fisarmonica dei lotti L16-4; chiuso di default, nessun ingombro in più sui mostri senza effetti).
2. **Corpo del riquadro** (3-5 righe, parafrasi nostra): *Quando*: dopo un Colpo riuscito (azione gratuita se «Improved»); *Come*: prova di Atletica contro la CD di Tempra del bersaglio, senza penalità per attacchi multipli; *Risultato*: Afferrato (successo) / Trattenuto (successo critico) fino a fine del tuo prossimo turno; *Fuga*: **CD n** (10 + Atletica, calcolata dai dati del mostro; se manca Atletica compare «CD di Fuga: non indicata»); *Altro*: «Muoversi o essere Fuggito lo termina». Un link «Testo completo» apre l'azione Afferrare già tradotta (`BrowseItemDetailBody`).
3. **Pulsante «Tira Atletica»** nel riquadro: stesso `roll()` delle abilità (segreto/pubblico secondo l'interruttore, penalità condizioni incluse), con un campo «CD di Tempra del bersaglio» (numero libero; il GM non conosce le statistiche dei PG nel pannello) che, dopo i dadi 3D, scrive l'esito («Successo: Afferrato») usando `degreeOfSuccess` (L17-1). Per Knockdown/Push/Pull lo stesso schema, con la CD giusta (verificato nei dati delle azioni): Sgambettare = Atletica contro CD di **Riflessi**; Spingere e Riposizionarsi = Atletica contro CD di **Tempra**.
4. **Pulsante «Applica…»** sotto l'esito: apre un piccolo menu con le **righe della tabella** (mostri) e aggiunge la condizione proposta (Afferrato / Trattenuto / Prono, con la nota «implica Impreparato», già gestita da `CombatantConditions`). Il menu è una scorciatoia: non sostituisce il `ConditionBrowser`.
5. **PG come bersaglio**: due strade. (a) *Subito, senza modello nuovo*: il pulsante copia/mostra la frase «Aldo è Afferrato fino alla fine del prossimo turno del drago» da leggere ai giocatori; (b) *lotto separato (decisione D12)*: condizioni anche sulle righe dei PG nel tracker, **gestite dal GM e solo informative** (chip visibili a tutti; non toccano la scheda del giocatore), in un campo `playerConditions` del documento di sessione (nessuna regola Firestore nuova per il GM; nelle sessioni gmless no).
6. **Azioni Constrict / Engulf / Swallow Whole / Trample / Rend**: nello stesso riquadro, sotto il testo dell'azione: chi è colpito, tiro salvezza base (Tempra/Riflessi) alla CD già nel testo, condizioni risultanti. «Constrict» ha un pulsante danno (il link dadi esiste già).
7. **Scadenza**: per ora promemoria testuale («fino alla fine del tuo prossimo turno») + pulsante «Rimuovi»; con lo stato per combattente di L17-5 si potrà far scadere la condizione dal tick di turno (seguito, non nel primo giro).

## 5. Lotti proposti (piccoli: ≤ 3 punti, un'area di file, prova attesa per la logica)

Convenzione: ogni lotto = 1 riserva sonnet effort high, branch dedicato, `npm run check:delegato`. I lotti 1-3 (cheat sheet) e 4-6 (ricariche) sono due catene indipendenti; all'interno di ciascuna l'ordine è obbligato. Le due catene toccano file diversi, salvo `en.ts`/`it.ts` (solo inserimenti: conflitti a carico del coordinatore). I lotti 5 e 6 toccano `GMSessionManager.tsx`, `SessionPanel.tsx`, `GMMonsterStatBlock.tsx`: **partono dopo la chiusura di L16-5/6/8/9/10** (stessi file).

### Catena A · Cheat sheet

**L17-1 · Dati e logica: combattimento (nessuna UI)** — file: `src/data/gmCheatCombat.ts` (+ `.test.ts`), chiavi in `src/i18n/en.ts` e `it.ts` (`gmCheat.combat.*`).
1. Funzioni pure `multipleAttackPenalty(attackNumber, agile)` e `degreeOfSuccess({ total, dc, natural })`, `persistentRecoveryDc({ assisted })`, `basicSaveMultiplier(degree)`. *Prove*: `multipleAttackPenalty(1,false)=0`, `(2,false)=−5`, `(3,false)=−10`, `(2,true)=−4`, `(3,true)=−8`, `(4,true)=−8`; `degreeOfSuccess({ total: 30, dc: 20, natural: 12 })='criticalSuccess'`; `({ total: 18, dc: 20, natural: 20 })='success'` (20 naturale alza di un grado: da fallimento a successo); `({ total: 31, dc: 20, natural: 1 })='success'` (1 naturale abbassa di un grado); `persistentRecoveryDc({assisted:false})=15`, `true→10`; `basicSaveMultiplier('criticalSuccess')=0`, `'success'=0.5`, `'failure'=1`, `'criticalFailure'=2`.
2. Elenco curato delle schede d'azione (≈24: §2.1) con `{ id Foundry, slug EN, costo, statistica bersaglio: 'fortitudeDc'|'reflexDc'|'willDc'|'perceptionDc'|'ac'|'fixed', chiavi dei 4 gradi }` e dei blocchi regola (MAP, gradi, fiancheggiare, persistenti, tiro salvezza base, reazioni). *Prova*: test che ogni id esiste in `getActions()` (nome EN coerente), che ogni chiave `gmCheat.combat.*` esiste in EN e IT e che nessun testo italiano contiene «ft» o «Sbilanciare»/«accerchiamento».
   Il delegato legge Player Core e annota pagine (§2.4). Testi: parafrasi brevi, non copie.

**L17-2 · UI cheat sheet: gruppi, schede, condizioni** — file: `GMCheatSheet.tsx`, `gmCheatSheet.ts` (solo `CHEAT_SECTIONS`, gruppi, ricerca), `gm-cheat-sheet.css`, test del componente.
1. Indice raggruppato (In combattimento / Mostri / Numeri e viaggio), schede d'azione in `<details>`, sezione «Condizioni frequenti» con pillole e riga di effetto; ricerca anche per nome inglese e per parole chiave. *Prova*: `filterCheatSections('grapple', …)` restituisce la sezione delle manovre; cercando «afferrare» idem; con ricerca vuota l'ordine è quello dei gruppi.
2. Pulsante «Testo completo» → `BrowseItemDetailBody` (azioni e condizioni) in sovrapposizione, Esc chiude solo questa. Verifiche: a 390 px nessuno scorrimento orizzontale (la regola dei lotti L16).

**L17-3 · Glossario delle abilità dei mostri** — file: `src/data/monsterAbilityGlossary.ts` (+ test), sezione in `GMCheatSheet.tsx`, ritocco minimo in `GMMonsterStatBlock.tsx` (spiegazione degli effetti d'attacco).
1. Testi brevi bilingui per le abilità del pack `bestiary-ability-glossary-srd` (55 voci), in ordine di frequenza reale: NegativeHealing/Void Healing 756 creature, Grab 744, ConstantSpells 553, AttackOfOpportunity/ReactiveStrike 456+270, Telepathy 405, ChangeShape 322, FrightfulPresence 299, Tremorsense 266, Constrict 200, ImprovedGrab 187, Regeneration 175, GreaterDarkvision 170, SwallowWhole 166, Knockdown 159, FastHealing 157, ShieldBlock 135, Trample 125, TroopDefenses 124, Lifesense 123… *Prova*: ogni slug del pack ha una voce (o è in una lista di esclusi dichiarata); ogni chiave `@Localize…Glossary.<Termine>` trovata nei 6.121 file è risolta (test su un campione fisso di 10 creature; script di copertura nel report).
2. Nello statblock: i nomi di abilità e gli effetti d'attacco che corrispondono a una voce del glossario (`grab`, `improved-grab`, `knockdown`, `push`, `constrict`…) mostrano la spiegazione al clic/tocco (descrizione IT breve, fallback EN). *Prova*: `explainAttackEffect('improved-grab')` restituisce la chiave del testo; sconosciuti = `undefined` (nessun errore, nessun testo vuoto). Risolve la precisazione dell'utente («effetti dei Colpi Grab/Knockdown/Constrict poco chiari nello statblock»).

### Catena B · Ricariche

**L17-4 · Parser delle ricariche (pura)** — file: `src/utils/monsterRecharge.ts` + `.test.ts`. Nessuna UI, nessun altro file.
1. `parseRecharge(text): RechargeSpec | null` sul testo già pulito dell'azione (EN; per i mostri creati a mano anche l'italiano «non può usare … di nuovo per 1d4 round»). Tipi: `{ kind: 'dice', formula: '1d4'|'1d6'|…, unit: 'round' }`, `{ kind: 'fixed', amount, unit: 'round'|'minute'|'hour'|'day' }`, `{ kind: 'conditional' }` (ricarica su evento: «recharges … whenever…»), `{ kind: 'frequency', max, per: 'turn'|'round'|'minute'|'hour'|'day'|'week'|'month'|'year'|'century', every }` (deviazione accettata dal coordinatore: «once every 10 minutes» = `max 1, per 'minute', every 10`, non `per: '10minutes'`; `every` vale 1 di norma). Un'azione può avere ricarica **e** frequenza. *Prove*, dai testi reali: «The dragon can't use Breath Weapon again for 1d4 rounds» → `dice 1d4 round`; «cannot use Burst of Speed again for 1d6 rounds» → `dice 1d6`; «can't Rage again for 1 minute» → `fixed 1 minute`; «can't use its focused Breath Weapon again for 2 rounds» → `fixed 2 round`; «Frequency once per day Effect…» → `frequency 1/day`; «Frequency three times per day» → `3/day`; «Frequency once every 10 minutes» → `1/10minutes`; «recharges its Breath Weapon whenever it scores a critical hit» → `conditional`; «stunned for 1d4 rounds» e «Slowed 1 for 1d4 rounds» → `null` (durata di un effetto, non ricarica); «can't use X again until it has used Inflate Bellows» → `null` (condizione non numerica: resta testo).
2. `rechargeRoundsFromRoll(spec, total)`: round da attendere (dado = tiro; `fixed minute` = 10 round; ora/giorno → `null`, solo spunta manuale). *Prova*: `dice` con tiro 3 → 3; `fixed 1 minute` → 10; `fixed 1 hour` → `null`.
3. Rapporto a campione: conteggio di azioni riconosciute sui 6.121 file nel report (atteso ≈1.250 creature con ricarica, ≈1.220 con frequenza; nessun falso positivo sui campioni del punto 1).

**L17-5 · Stato GM-only e decremento a inizio turno (logica + servizio)** — file: `src/services/gmCombatantStats.ts`, `src/services/gmRollSecrets.ts` (split/merge), `src/services/gmSessionLogic.ts` (tipo `InitiativeEntry`, funzione di tick), `src/components/desktop/SheetInitiativePanel.tsx` e `GMSessionManager.tsx` (solo il punto dove si cambia turno), test dei servizi. **Dopo L16-5/6.**
1. Campo `cooldowns?: Record<string, { left: number; ready?: boolean; tickedRound?: number; used?: number }>` in `CombatantStats` (chiave = nome dell'azione; GM-only: `splitMonsterStats` lo sposta in `gmState/monsterStats`, `mergeMonsterStats` lo rimette). Sanitizzazione (interi ≥ 0, chiavi massimo 40). *Prove*: split/merge round-trip; un campo inatteso viene scartato; il documento pubblico non contiene `cooldowns`.
2. `tickCooldowns(entry, round)` idempotente: quando il turno passa alla riga del mostro (round R), per ogni contatore con `tickedRound < R`: `left−1`, `tickedRound=R`; se `left` arriva a 0 → `ready=true`. Usata in `handleAdvanceTurn`/`onTurn` nello stesso `changeSession` (un solo salvataggio). *Prove*: usata al round 2 con tiro 3 (`left=3, tickedRound=2`); turno del mostro al round 3 → `left=2`; round 4 → 1; round 5 → 0 e `ready`; tornare indietro al turno del round 4 e avanzare di nuovo non decrementa due volte; l'azione `ready` non scende sotto 0; un contatore messo al round 2 non scala nello stesso round 2.
3. Funzioni `useCooldown`, `markReady`, `resetCooldown` pure (immutabili). *Prova*: `useCooldown(entry,'Breath Weapon', 3, round 2)` non altera le altre azioni.

**L17-6 · UI: «Usa», contatore, avviso** — file: `GMMonsterStatBlock.tsx`, `CombatantConditions.tsx` o la riga del tracker (chip), `gm-session.css` / `gm-monsters.css`, chiavi `gm.recharge.*`. **Dopo L17-4/5 e L16.**
1. Sulle azioni con ricarica a dado: pulsante «Usa» (solo se lo statblock è legato a un combattente della tabella e la sessione ha un GM) che tira la formula con `roll()` esistente (segreto/pubblico come l'interruttore) e scrive il risultato come contatore; la riga mostra «In ricarica: n round» con − / + per correggere; quando `ready`, chip verde «Pronta». Azioni a `fixed`: stesso pulsante senza tiro. Ricarica condizionata: pulsante «Ricarica ora».
2. Chip nel tracker accanto alle condizioni («Soffio 2», «Soffio ✓»): clic = apre lo statblock del mostro; all'inizio del suo turno l'avviso «Soffio ora disponibile» (stesso stile dei messaggi di turno esistenti).
3. Frequenza a giorno/ora/minuto/N volte: casella «usata» (o contatore n/N) per azione, con «Azzera usi» per creatura; **le frequenze per round/turno non hanno contatore** (si ripristinano da sole, sono un promemoria nel testo). *Verifiche browser (QA, lista chiusa)*: drago con Soffio al round 1, tiro 2 → pronta all'inizio del suo turno al round 3; due draghi della stessa creatura hanno contatori indipendenti; mobile 375 senza sbordare.

### Catena C · Effetti dei Colpi (Grab, Knockdown, Push, Constrict…) — dipende da L17-1 e L17-3

**L17-7 · Dati e logica degli effetti sui Colpi (nessuna UI)** — file: `src/data/monsterStrikeEffects.ts` (+ `.test.ts`), chiavi `gm.strikeEffect.*` in `en.ts`/`it.ts`. Usa i testi del glossario di L17-3 (nessun testo duplicato).
1. `parseStrikeEffects(damage: string): StrikeEffect[]` sulla stringa del danno già convertita. *Prove*: «1d10+4 piercing plus grab» → `[grab]`; «2d8+9 bludgeoning plus improved grab, improved knockdown» → `[improved-grab, improved-knockdown]`; «1d6+2 slashing» → `[]`; «2d6 piercing plus ghoul fever» → `[]` (effetto proprio della creatura, non un'azione del glossario); «1d8 plus Pull 10 ft.» → `[pull]` con distanza 10; maiuscole e trattini ininfluenti.
2. `escapeDcFromSkills(skills: string): number | null` = 10 + Atletica (anche «Atletica» in italiano per i mostri creati a mano). *Prove*: «Acrobatics +8, Athletics +14» → 24; «Stealth +7» → `null`; «Athletics +0» → 10; «Atletica +11» → 21.
3. Tabella `STRIKE_EFFECT_RULES[slug]`: azione corrispondente (Afferrare/Sgambettare/Spingere/Riposizionarsi), `improved` (azione gratuita), statistica del bersaglio (Tempra/Riflessi/Tempra), e `outcomeConditions(effect, degree)`: grab → successo `grabbed`, successo critico `restrained`; knockdown → `prone` (successo e successo critico); push/pull → nessuna condizione (solo spostamento). *Prove*: `outcomeConditions('grab','success')=['grabbed']`, `('grab','criticalSuccess')=['restrained']`, `('grab','failure')=[]`, `('knockdown','success')=['prone']`, `('push','success')=[]`. Il delegato conferma sul Monster Core (§4b.4) i punti segnalati.

**L17-8 · UI: riquadro «Effetti» nello statblock** — file: `GMMonsterStatBlock.tsx` (blocco Colpi e blocco azioni), `gm-monsters.css`, test del componente. **Dopo L16-8/L17-3.**
1. Chip e riquadro espandibile sotto ogni Colpo che ha effetti riconosciuti (testo breve del glossario, CD di Fuga calcolata, link «Testo completo» → azione Afferrare/Sgambettare/Spingere); stesso riquadro sotto le azioni Grab, Improved Grab, Knockdown, Push, Constrict, Greater Constrict, Engulf, Swallow Whole, Trample, Rend. *Prova*: un mostro con «plus grab» mostra il chip «Afferrare (Grab)»; senza Atletica compare «CD di Fuga: non indicata»; il riquadro è chiuso all'apertura e non allunga lo statblock.
2. Pulsante «Tira Atletica» + campo «CD del bersaglio» + esito a parole (riusa `roll()` e `degreeOfSuccess`; segreto/pubblico secondo l'interruttore, penalità di condizioni incluse). *Prova*: totale 22 contro CD 18 → «Successo: Afferrato»; totale 30 contro CD 18 → «Successo critico: Trattenuto»; il tiro non applica la penalità per attacchi multipli.

**L17-9 · «Applica…» alle righe del tracker (mostri)** — file: `GMMonsterStatBlock.tsx` o un componente nuovo `StrikeEffectApply.tsx`, `GMSessionManager.tsx` (passare le righe della tabella e `onConditions` allo statblock; già esistono in `SessionPanel`), test. **Dopo L17-8 e L16-6.**
1. Menu «Applica a…» con le righe-mostro della tabella; applica la condizione proposta con `updateSessionMonsterConditions` (già serializzato e idempotente). *Prove*: «Applica Afferrato» a una riga aggiunge `{ id: 'grabbed' }` una volta sola (secondo clic = nessun duplicato); riga rimossa nel frattempo = nessuna scrittura; senza sessione GM il pulsante non c'è.
2. Per un PG (bersaglio più frequente): finché non c'è D12, il pulsante mostra e copia la frase promemoria («Il bersaglio è Afferrato fino alla fine del prossimo turno di <mostro>»).

**L17-10 · Condizioni sulle righe dei PG (solo dopo la decisione D12)** — file: `gmSession.ts`, `gmCombatantConditions.ts`, `SessionPanel.tsx`, `MobileInitiativePanel.tsx`, test dei servizi. Campo `playerConditions: Record<uid, CombatantCondition[]>` nel documento di sessione (pubblico, scrive solo il GM: nessuna regola nuova; in sessioni gmless assente). *Prove*: round-trip `sanitize`; un uid non più nei membri viene ignorato; le condizioni dei PG non compaiono in `gmState`.

Stima: catena A ≈ 3 deleghe sonnet; catena B ≈ 3; catena C ≈ 3-4. Ordine consigliato: L17-4 e L17-1 subito (file nuovi, nessuna collisione con L16), poi L17-3 e L17-7 (dati), poi L17-2; L17-5/6 e L17-8/9 dopo la chiusura di L16 (stessi file: `GMMonsterStatBlock.tsx`, `GMSessionManager.tsx`, `SessionPanel.tsx`). L17-8 e L17-6 toccano entrambi lo statblock: mai in parallelo.

## 6. Decisioni che raccomando (da riportare all'utente a fine tornata)

| # | Decisione | Raccomando | Motivo |
|---|---|---|---|
| D1 | Quando scala la ricarica | **All'inizio del turno del mostro**: usata al round R con tiro n → di nuovo disponibile all'inizio del suo turno del round R+n; «1 round» = al turno successivo | È l'uso corrente nei moduli ufficiali («can't use again for 1d4 rounds»); si ricontrolla al tavolo con ±1 |
| D2 | Chi vede il contatore | **Solo il GM** (`gmState/monsterStats`) | Rivelare «il drago soffia al round 3» sposta il gioco; nessuna regola Firestore nuova |
| D3 | Sessione senza GM | **Nessun pulsante «Usa»** (solo tiro libero con i link esistenti) | Non c'è area privata; non c'è un posto dove tenere lo stato in segreto |
| D4 | Tiro della ricarica | Con i dadi 3D e `roll()` come il resto dello statblock, **registrato nel registro dei tiri secondo l'interruttore segreto/pubblico**; il contatore si imposta da solo ma resta modificabile | Coerenza con L5/L16-8 |
| D5 | Termini italiani | «**Ricarica**» (n.; già usato per spellstrike: `magus.rechargeSpellstrike`), «**In ricarica**», «**Pronta/Pronto**» (genere dell'abilità), «**Usa**», «**Frequenza**» (già nel glossario), «1 volta al giorno / all'ora / al minuto» | Coerenti con `GLOSSARIO-IT.md` e con le stringhe esistenti; nessun nuovo termine di regole |
| D6 | Nomi di azione | Restano quelli dell'app: **Sgambettare, Fuggire, Preparare, Ritardare, Fiancheggiare**; non introdurre «Sbilanciare» né «accerchiamento» | Già in `actionNameTranslations` e nei testi tradotti (fiancheggiato/fiancheggiamento ≈ 80 occorrenze) |
| D7 | Schede d'azione | Testi **nostri, brevi**, + rimando al testo completo già tradotto; niente copia del manuale | Regola AGENTS.md sui manuali; il testo lungo c'è già nei dati |
| D8 | Ricariche condizionate (D del §4.1) | Solo pulsante «Ricarica ora» manuale, nessuna regola automatica (es. «critico con un Colpire») | Evento da riconoscere al tavolo; coerente con «effetti situazionali: attivabili, mai sempre attivi» |
| D9 | Frequenza per round/turno | Nessun contatore | Si ripristina da sola; solo rumore nel tracker |
| D11 | Effetti dei Colpi nello statblock | Riquadro espandibile sotto il Colpo (chiuso di default) con regola breve, CD di Fuga = CD di Atletica del mostro (10 + Atletica), proposta di condizione; testi nostri, non copia. **ANNULLATA la correzione che segue (2026-11-15, più tardi)**: il testo «automatically Grabs» viene dal Book of the Dead (pre-Remaster). Nel Remaster (Monster Core righe 29563-29566, uguale in NPC Core, Howl of the Wild, Rage of Elements) il mostro **tenta di Afferrare** con la parte del corpo usata (Atletica contro CD di Tempra, gradi della manovra Afferrare, non subisce né conta per la penalità per attacchi multipli); è automatico solo il **rinnovo** di una presa già in corso. Knockdown = Sgambettare, Push = Spingere, Pull = Riposizionarsi con la stessa formula; Improved = azione gratuita; Swallow Whole = Atletica contro Riflessi e conta come attacco. Vale quindi il §4b originale (con «Tira Atletica»). Testo annullato, tenuto per storia: ~~CORREZIONE (utente, 2026-11-15)~~: **Grab e Improved Grab NON hanno tiro**: con il requisito soddisfatto (ultima azione = Colpo riuscito che elenca Grab, o creatura già afferrata da lui) il mostro afferra **in automatico** fino alla fine del suo prossimo turno; la parte del corpo usata non può Colpire altre creature finché dura; usare di nuovo Grab prolunga la presa su tutti; il bersaglio si libera con Fuggire (Acrobazia o Atletica contro la CD di Atletica del mostro); la presa finisce se il mostro si allontana. Caso tipico (utente): il Colpo scritto «… plus grab» → dopo il Colpo riuscito il mostro spende 1 azione (Grab) e afferra in automatico; «plus improved grab» → stessa cosa con azione gratuita. Il riquadro sotto il Colpo dice «Grab: 1 azione (gratuita se Improved), nessun tiro, Afferrato fino alla fine del prossimo turno del mostro, CD di Fuga N». Quindi per Grab: niente «Tira Atletica», solo «Applica Afferrato» + CD di Fuga. Il «Successo critico → Trattenuto» del §4b vale per la manovra Afferrare dei PG, NON per Grab. Push (e, da verificare, Knockdown/Pull) invece «tenta di» Spingere/Sgambettare: lì resta il tiro di Atletica; L17-7 verifica ogni voce sul Monster Core pp. 358-360 (tiro sì/no, conta o no per la penalità per attacchi multipli) e corregge §4b righe 138, 162 e L17-8 punto 2 di conseguenza | Richiesta utente («non sono sempre chiare»); non ingombra i mostri senza effetti |
| D12 | Condizioni sui PG nel tracker | **Sì, solo informative e gestite dal GM** (chip visibili a tutti, non toccano la scheda del giocatore), in lotto separato L17-10; nel frattempo promemoria testuale | Il bersaglio di un Grab è quasi sempre un PG; la scheda del PG resta del giocatore |
| D13 | Scadenza di Afferrato/Trattenuto | Nessuna automatica nel primo giro; promemoria «fino alla fine del tuo prossimo turno» + «Rimuovi» | Il tick di turno esiste solo dopo L17-5; poi si può collegare |
| D14 | Nomi | Chip «Afferrare (Grab)», «Sgambettare (Knockdown)», «Spingere (Push)», «Riposizionarsi (Pull)»; «Afferrato», «Trattenuto», «Prono» come nelle condizioni dell'app | `actionNameTranslations`, `conditionNameTranslations` |
| D10 | «Tiri secondari» | **Voce tolta** (decisione coordinatore 2026-11-15): era una formulazione del brief del coordinatore, non dell'utente; le prove semplici restano nella tabella esistente | — |

Decisioni D1-D9 accettate dal coordinatore (2026-11-15); da riportare all'utente a fine tornata.

## 7. Limiti e cose non verificate

- I numeri vengono dalle regex dei punti elencati: possibili falsi negativi sui testi con formulazioni rare; il parser di L17-4 deve rifare il conteggio e confrontarlo.
- Il testo di Player Core/GM Core per MAP, fiancheggiamento, persistenti e azioni non è stato letto per intero in questa analisi (i .txt sono a due colonne e il grep spezza le frasi): i valori sopra (−5/−10, agile −4/−8, CD 15/10 persistenti, fiancheggiamento = impreparato) sono quelli standard del Remaster; **L17-1 deve confermarli sul manuale e citare la pagina**.
- Il comportamento a inizio turno in `GMSessionManager` (pulsante «turno» di una riga qualsiasi, torna indietro) va riletto dal delegato di L17-5 prima di scegliere dove agganciare `tickCooldowns`.
- Nessun test del browser: non è stato aperto nulla.
- Gli script di censimento sono nello scratchpad della sessione (non nel repo); se servono rilanciabili, aggiungere `scripts/audit/…` in un lotto a parte.
