# Audit K10: modificatori × tipi di tiro

## Esito

Tabella di verità misurata sui componenti montati. **2 difetti: K10-01 (media), K10-02 (bassa)**: 4 celle in modalità normale, 6 nel giro completo. Tutte le altre celle tornano con il manuale. Il codice dell'app non è stato toccato. Branch `claude/audit-k10-matrice`, base `origin/lavoro/migliorie-6`.

| | normale | `AUDIT_FULL=1` |
|---|---|---|
| soggetti | 4 | 6 |
| righe (tipi di tiro) × colonne (fonti) | 29 × 22 | 37 × 22 |
| celle misurate | 602 | 764 |
| «applicato» | 169 | 225 |
| — di cui tornano e provano qualcosa | 162 | 215 |
| — di cui tornano a vuoto (vedi sotto) | 3 | 4 |
| — di cui non tornano (K10-01 e K10-02) | 4 | 6 |
| «non applicabile» | 433 | 539 |
| — con la fonte che muove un altro tiro **dello stesso soggetto** | 369 | 438 |
| — senza questa prova | 64 | 101 |
| non misurabili | 0 | 0 |

I numeri sono quelli del giro fatto dopo le correzioni della revisione e dopo l'unione di `origin/lavoro/migliorie-6` (`81f34dd9b`, con #345).

## Quanto vede davvero

- **Celle «applicato».** Il valore atteso è scritto a mano dal manuale; la differenza è letta dal numero tirato (o scritto) prima e dopo.
- **«Applicato» a vuoto.** La colonna «buff di stato +1 sempre attivo e spunta armata di stato +1» deve dare +1 e non +2. Dove la spunta non arriva proprio (attacco con incantesimo e d'impulso, K10-01) la cella dà +1 solo per il buff permanente: il «non si somma» lì **non è provato**. Il test le conta a parte.
- **«Non applicabile» con prova sullo stesso soggetto** (369): la stessa fonte cambia almeno un altro tiro di quel soggetto, quindi la fonte è attiva su quella scheda. Non dimostra che il lettore di quella riga vedrebbe un cambiamento: quello lo dimostra il fatto che ogni riga si muove con almeno una fonte (controllato dal test).
- **La riga della cura (`h.cura`) non si muove con nessuna colonna**, perché nessuna fonte della tabella deve toccarla. Il suo lettore ha una prova a parte, con le formule prese dal testo di Guarigione (1d8; a due azioni +8; ogni rango in più +1d8 e +8 alla versione a due azioni):

  | Guarigione | 1 azione | 2 azioni |
  |---|---|---|
  | preparata al rango 1 | 1d8 | 1d8+8 |
  | preparata al rango 3 | 3d8 | 3d8+24 |

  Le azioni si scelgono dal selettore della riga; la formula è quella tirata col pulsante della cura. Prova che il lettore vede dadi e numeri; non prova che una fonte di bonus alla cura arrivi al tiro. **Non c'è una colonna «buff alla cura»**: il modulo dei buff non ha un selettore della cura (`CUSTOM_BUFF_SELECTORS` e il tipo `BonusSelector` non lo prevedono). I bonus alla cura dell'app sono spunte di singoli oggetti e privilegi, fuori dalla tabella.
- **«Non applicabile» senza prova** (64 / 101): la fonte è sulla scheda dopo il ricalcolo (controllo `present`) e muove tiri di **altri** soggetti, ma nessuno di questo. L'elenco è fissato in `UNPROVEN` (`src/audit/k10Matrix.ts`) e il test fallisce se cambia.

| soggetto | fonti senza prova |
|---|---|
| mago | accecato, affaticato, goffo 2, impreparato, indebolito 2, ingombrato, prosciugato 2, spunta di circostanza, buff ai TS |
| chierico | accecato, affaticato, goffo 2, impreparato, prono, indebolito 2, ingombrato, prosciugato 2, i due buff ai danni e ai TS, i quattro buff ai tiri per colpire (stato, circostanza, oggetto, cumulo), le due spunte |
| cineticista | spunta di circostanza (K10-01: non arriva a nessun tiro d'impulso) |
| ladro (completo) | accecato, prosciugato 2, stupefatto 2 |
| stregone (completo) | come il mago, più il buff ai danni (lo stregone non ha una riga di danno) |

Per mago e chierico quasi tutte le celle senza prova dipendono dal fatto che di loro si leggono solo gli incantesimi: non si monta la scheda intera (costerebbe tempo).

### Non misurabili

Nessuna cella. Il secondo attacco con incantesimo, che prima era in questo elenco, si misura come lo tira il giocatore (due tiri nello stesso turno, il secondo col pulsante del secondo attacco se c'è, se no con lo stesso) ed è il difetto K10-02.

Sono **non applicabili per natura** (`-` nella griglia, non contate): il secondo attacco di danni, CD, abilità, TS, CA e cura, e il malus di armatura per chi non porta armatura (la colonna si prova sul guerriero: 2 celle applicate, 14 non applicabili).

## Cosa c'è nella tabella

- **Righe.** Colpo in mischia, agile e a distanza (attacco e danno); Atletica, Furtività, Arcano; Tempra, Riflessi, Volontà; Percezione; Iniziativa; CA; CD di classe; attacco con incantesimo, danno e CD degli incantesimi; cura; attacco d'impulso a distanza e in mischia con i rispettivi danni; CD degli impulsi; CA, Tempra e Percezione del cineticista. Nel completo: Colpo accurato con Destrezza, Furtività, Riflessi, CA e CD di classe del ladro; attacco e CD dello stregone.
- **Colonne.** Spaventato 2, Infermo 1, Goffo 2, Indebolito 2, Prosciugato 2, Stupefatto 2, Affaticato, Impreparato, Prono, Accecato, Ingombrato; buff di stato ai tiri per colpire, ai TS, di circostanza e d'oggetto ai tiri per colpire, di stato ai danni; due buff di stato insieme; Spaventato insieme a un buff; spunta armata di circostanza; spunta armata di stato con un buff di stato già attivo; secondo attacco; malus di armatura alle prove.
- La regola di ogni colonna, con la pagina del manuale, è nel campo `rule` di `COLUMNS`; ogni riga dice la sua caratteristica. Le pagine sono di Player Core (400, 402, 406, 271, 442-446) e Rage of Elements (15). La griglia è testo riga × colonna, e il test rifiuta celle mancanti, righe sconosciute e valori illeggibili.

## Come misura (percorso vero)

| tiro | componente montato | cosa si legge |
|---|---|---|
| Colpi | `DesktopCharacterLayout`, linguetta Armi, scheda dell'arma, finestra di `GlobalDiceDisplay` | formula tirata dopo il clic (1° o 2° attacco, danno) |
| abilità, TS, Percezione, Iniziativa | `DesktopCharacterLayout` | formula tirata dopo il clic |
| CA, CD di classe | `DesktopCharacterLayout` | numero scritto |
| attacco, danno, cura | `SpellsPanel` + finestra | formula tirata |
| CD degli incantesimi | finestra dell'incantesimo | numero scritto |
| Esplosione Elementale | `ImpulsePanel` + finestra | formula tirata |

- Il dado è fisso a 1. Il lettore del d20 accetta solo la formula intera (`1d20` e numeri): un termine che non capisce ferma l'audit. Per i danni somma i numeri e gli extra tipizzati e controlla che i dadi non cambino.
- Le condizioni si aggiungono con `addConditionToCharacter` (la strada della scheda) e l'identificativo del catalogo.
- L'Ingombrato non si scrive a mano: lo decide il ricalcolo, con uno zaino a cui si dà Ingombro 12.
- Le spunte si armano **cliccando la casella vera**: nella finestra aperta se la offre, altrimenti nel pannello situazionale; per i tiri dalla scheda solo nel pannello. Se nessuno la offre il tiro si legge senza.
- La partenza del guerriero forza a 0 il malus alle prove dell'armatura completa (For richiesta +4, For +3); la colonna toglie la forzatura e misura il malus vero.
- I soggetti sono costruiti in memoria e controllati: punteggi dichiarati, nessun buff né condizione. Dopo l'ultima colonna ogni soggetto torna pulito e si rimisura: le letture devono essere identiche (stesso stato, stessa tabella).
- Si confrontano solo i numeri letti: i campi temporali del personaggio (`dateAdded`) non entrano.

## Difetti

**K10-01 (media): la spunta di un buff condizionale «ai tiri per colpire» non arriva ad attacchi con incantesimo e d'impulso.**

- Come si riproduce: nel modulo del buff personalizzato si crea un buff con selettore `attack` e una condizione. Il pannello situazionale offre la spunta; la finestra dell'incantesimo e quella dell'impulso no. Armata dal pannello, il tiro d'attacco con incantesimo o d'impulso la ignora. Sui Colpi funziona.
- Lo stesso buff **senza** condizione si applica a tutti e tre.
- Regola: PC p. 402, sono tutti tiri per colpire (RoE p. 15 per gli impulsi).
- File: `src/utils/situationalEffects.ts` (`selectorMatches`: `attack` risponde solo a `attack` e `ranged-attack`); offerta delle spunte in `buildSpellRollData.ts` e `buildImpulseRollData.ts`.
- Celle: `w.inc.atk`, `k.dist.atk`, `k.mischia.atk` (+ `s.inc.atk` nel completo) × spunta di circostanza.
- Per la correzione: lo stesso selettore arriva anche da altre fonti di spunte (regole Foundry `attack-roll` mappate su `attack`). Quali di quelle debbano valere per incantesimi e impulsi **non l'ho verificato**: serve guardarle una per una.
- Per l'app stessa `attack` vuol dire tutti i tiri per colpire: nel modulo la voce si chiama «Tiri per colpire» (`buff.selector.attack`), e accanto c'è la voce separata solo per i Colpi (`strike-attack`, `src/utils/customBuff.ts`).
- La riproduzione con il modulo è dedotta dal codice (`customBuff.ts` conserva la condizione scritta nel buff); nell'audit il buff è creato in memoria. Da ricontrollare nel browser.

**K10-02 (bassa): la finestra di un incantesimo d'attacco non ha il secondo e il terzo attacco.**

- Armi e impulsi hanno i pulsanti con la penalità per attacchi multipli; la sezione degli incantesimi ne ha uno solo. Il secondo attacco del turno esce con lo stesso numero del primo.
- Regola: PC p. 402, la penalità vale per ogni prova con il tratto attacco, anche gli attacchi con incantesimo.
- File: `src/components/common/GlobalDiceDisplay.tsx` (sezione degli incantesimi; il commento in `handleSpellAttackRoll` rimanda la penalità).
- Celle: `w.inc.atk` × secondo attacco (mago; attesa −5, osservata 0) e, nel giro completo, `s.inc.atk` (stregone).
- Il **terzo** attacco non ha una colonna: l'audit non lo misura. La sua assenza si vede nel codice della finestra (un solo pulsante).
- **Limite del cricchetto:** l'audit cerca il secondo attacco in un secondo pulsante d'attacco (`.attack-btn`) della finestra dell'incantesimo. Una correzione fatta in altro modo (per esempio un selettore della penalità accanto all'unico pulsante) lascerebbe la cella rossa come difetto ancora presente: in quel caso va aggiornato il lettore in `k10Lib.ts`.
- Osservato dalla revisione di #346.

## Bug storici di K10, uno per riga

«Provato» = reintrodotto nel codice, audit rosso, modifica annullata.

| bug | verdetto |
|---|---|
| B040 Inno armato sul danno persistente | nessuna cella: manca una riga di danno persistente e l'Inno è solo del Bardo |
| B051 Inno sugli impulsi ignora il bonus di stato | nessuna cella per l'Inno. La forma «spunta + buff di stato» è una colonna, ma sugli impulsi è a vuoto per K10-01 |
| B052 doppia spunta TS contro paura | nessuna cella |
| B056 Consume Power solo sull'Esplosione | nessuna cella |
| B060 CD dell'Eidolon e condizioni | nessuna cella (nessun compagno fra le righe) |
| B064 CD del Negromante senza condizioni | nessuna cella |
| B065 `strike-attack-roll` nel pool `attack` | nessuna cella: manca una colonna per i bonus solo ai Colpi (vengono da regole di talenti e oggetti) |
| B243 spunta di Crescita Terribile anche a distanza | nessuna cella (spunta legata a un talento e a un tipo d'arma) |
| B276 Enchanting Shot applicato doppio | nessuna cella |
| B298 bonus `attack` non applicati agli incantesimi | **provato** per `attack` (6 celle rosse, nessun'altra); la metà `strike-attack-roll` non ha colonna |
| B299 Inno su se stesso senza effetto | nessuna cella |
| B300 condizioni non applicate agli impulsi | **provato** per l'attacco d'impulso (10 celle rosse, nessun'altra). Indebolito sul danno in mischia ha la cella (`k.mischia.danno`, non reintrodotto). La modale del Cineticista non si legge |
| B301 condizioni su attacco e CD degli incantesimi | ha le celle (`w.inc.atk`, `w.inc.cd` × condizioni), non reintrodotto; Spellstrike, Eldritch Shot e incantesimi imbevuti no |
| B302 CD di classe nelle modali e nelle azioni | **non coperto**: si legge solo la CD di classe della scheda |
| B729 offerta del Giuramento del Difensore | non ha forma di cella (offerta agli alleati) |
| B734 tipo di danno personalizzato in italiano | non ha forma di cella (riconoscimento di un testo) |

## Prova del rosso

1. **B298**: in `src/utils/spellRollModifiers.ts` tolto `'attack'` da `getSpellAttackBuffBonus` e da `getSpellAttackExistingBonuses`. Rosse 6 celle di `w.inc.atk`: buff di stato (attesa 1, osservata 0), circostanza (2, 0), oggetto (2, 0), cumulo (2, 0), Spaventato + buff (−1, −2), buff + spunta (1, 0).
2. **B300**: in `src/utils/impulseRollModifiers.ts` `getImpulseAttackModifier` senza le penalità delle condizioni. Rosse 10 celle di `k.dist.atk` e `k.mischia.atk`: Spaventato 2, Infermo 1, Prosciugato 2, Prono, Spaventato + buff.

Le due prove sono state fatte sulla prima stesura e **non sono state ripetute** dopo le correzioni successive: lettore (formula intera del d20, malus di armatura, elenco dei non provati), correzioni della revisione (prova della cura, K10-02) e unione della base. Le correzioni dell'audit non toccano i buff né le penalità degli impulsi; l'effetto della base unita sulle prove non è stato riprovato (l'audit senza bug reintrodotto sulla base unita è verde). Dopo ogni prova la modifica è stata annullata: `git status` fuori da `src/audit` era vuoto.

## Cricchetto

- `k10Matrix.known.ts`: una chiave `riga|colonna` per cella, con la differenza osservata. Nessun predicato.
- Test rossi se: compare una cella sbagliata non in lista, una cella in lista torna o sbaglia in altro modo, una chiave non esiste nella griglia, il numero di chiavi o quello delle celle sbagliate osservate è diverso (`!==`) da `KNOWN_CASES` (4 normale, 6 completo).
- Provato prima di K10-02, quando i casi erano 3: aggiunta la chiave inventata `m.ca|prono` → rossi «i difetti noti ci sono ancora» (`aggiornare k10Matrix.known.ts`) e il conteggio (4 invece di 3). Poi tolta.

## Due modalità e durata

- Normale: guerriero, mago, chierico, cineticista. **77 s** (Vitest 75 s) sul PC libero; nei giri precedenti 80-90 s.
- `AUDIT_FULL=1`: aggiunge ladro (attacco con Destrezza) e stregone (incantesimi con Carisma). **81 s** (Vitest 79 s).
- La differenza fra le due è dentro il rumore di misura: il tempo è quasi tutto del guerriero, che monta la scheda intera per 22 colonne. Con il PC occupato aspettarsi di più; il margine sotto i 3 minuti è di circa il doppio.
- Troppo lento per `test:guardie` (soglia proposta: 20 s). Entra in `npm run audit:effects` da solo.
- L'uscita completa è in `audit-out/k10-matrix-<modalità>.json` (una riga per cella, con dove è stata trovata la casella della spunta).

Comando:

```powershell
npx vitest run --config vitest.audit.config.ts src/audit/k10 --poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1
```

## File

- `src/audit/k10Matrix.ts`: righe, colonne con le regole, griglia degli attesi, non misurabili, non provati.
- `src/audit/k10Lib.ts`: soggetti, iniettori delle colonne, montaggio e lettori. Alcuni strumenti di montaggio sono simili a quelli di K9 (ora sulla base, ma scritti prima che ci fosse): **da unificare**.
- `src/audit/k10Matrix.audit.test.ts`: misure e controlli.
- `src/audit/k10Matrix.known.ts`: difetti noti.

## Limiti

- Solo layout desktop. La scheda mobile non è montata.
- Un solo livello (5) e un soggetto per percorso. Nessun talento, oggetto o privilegio che dia modificatori: la tabella prova le fonti generiche, non quelle di singole regole.
- Solo il secondo attacco (non il terzo, anche dove i pulsanti ci sono).
- Non ci sono righe per: attacchi senz'armi, armi da lancio, compagni, danni persistenti, CD nelle modali di classe, prove di abilità con il tratto attacco (Spingere, Sbilanciare).
- Non ci sono colonne per: bonus senza tipo, penalità d'oggetto, bonus solo ai Colpi, Inno Coraggioso, offerte degli alleati.

## Convivenza con gli altri audit

K10 in **un solo worker** (`singleFork`, `isolate: false`) con `ruleCoverage`, `loader.fidelity`, `featSlugOnly`, `featSlugUnknown`, `featSlugConstants`, `featSlugClassFeature`, `classIdText`, `rangeRules`, `featLevelGate`, `class`, `general`, `textchoices`, `prerequisites`: 14 file verdi, 105 s (prima della revisione). L'ordine l'ha deciso Vitest; non ho forzato K10 per primo.

Dopo l'unione della base, K10 in un solo worker **con tutti i file K9 e con testoIt** (`k10Matrix`, `k9Impulses`, `k9ParityLib`, `k9Shield`, `k9Spells`, `k9Stats`, `k9Strikes`, `testoIt`, `testoItLib`), tutti in modalità normale: **9 file verdi, 273 s**.

```powershell
npx vitest run --config vitest.audit.config.ts src/audit/k10 src/audit/k9 src/audit/testoIt --poolOptions.forks.singleFork=true
```

## Verifiche finali

Sul merge `7003d1ee4` (dopo c'è solo questo report), un comando pesante alla volta:

- audit K10: verde nelle due modalità (10 test normale, 12 completo);
- giro unito con K9 e testoIt: verde (vedi sopra);
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "src/audit/k10*,docs/report/audit-k10-matrice.md"` (senza `--audit`): **VERDE** (5 file cambiati, tutti nell'area; `tsc -b` 0 errori; eslint 0 problemi; fixture QA verdi);
- `npm run test:guardie`: verde. Corsa principale 63 file, 3.694 test passati e 11 saltati; corsa audit 10 file, 132 test; isolati 1 file, 2 test. Dentro ci sono anche le scansioni della memoria locale (il `localStorage.clear()` di `k10Lib.ts` non le fa scattare);
- tipi dei file K10 (che `tsc -b` non guarda): con una configurazione temporanea fuori dal repo, 0 errori nei file K10. La stessa configurazione, prima dell'unione, segnalava errori in file dell'app che si porta dietro (dichiarazioni di `@3d-dice/dice-box`, `Object.hasOwn`): non guardati, K10 non li modifica.

## Checklist

1. Test rosso prima del fix: n.a. (nessun fix); la sensibilità è provata con due bug storici reintrodotti.
2. Stringhe in due lingue: n.a. (nessuna stringa dell'app).
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: sì per le condizioni, aggiunte con l'identificativo del catalogo (con lo slug breve Prono, Impreparato e Accecato non facevano niente: era un errore dell'audit, corretto prima di contare i difetti).
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: solo desktop, dichiarato nei limiti.
9. Doppia applicazione: n.a. (nessun fix); le colonne di cumulo la controllano.
10. Il report dice quello che fa il codice: sì, conteggi dall'ultimo giro.
11. Regola dal manuale: sì, pagina per ogni colonna.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: n.a. (nessun codice dell'app toccato); lanciati l'audit nelle due modalità, il giro unito con K9 e testoIt, `check:delegato` e `test:guardie`.
15. Tutte le strade dello stesso dato: solo quelle in «Come misura»; le altre sono nei limiti.
16. Collisioni: l'audit usa il magazzino delle spunte e `localStorage` con `isolate: false`; li pulisce a ogni soggetto. Il segnaposto di `matchMedia` e `IS_REACT_ACT_ENVIRONMENT` restano nel worker (vedi «Convivenza»).

## Test visti rossi prima del fix

Nessun fix. Rossi visti con il bug reintrodotto: `k10Matrix.audit.test.ts › ogni cella torna con la tabella, salvo i difetti noti`, per B298 e per B300. Rossi visti per il cricchetto: «i difetti noti ci sono ancora» e «il numero di celle note è quello dichiarato».

## Da ricontrollare nel browser

- Buff personalizzato «+2 di circostanza ai tiri per colpire» con una condizione: spunta nella finestra di un incantesimo con tiro per colpire e dell'Esplosione Elementale; armarla dal pannello situazionale e tirare (K10-01).
- Finestra di un incantesimo con tiro per colpire: nessun pulsante per il secondo e il terzo attacco, a confronto con quella di un'arma (K10-02).

## Non verificato

- `npm run audit:effects` completo, suite completa, `test:isolated`, build, CI, browser.
- Le prove del rosso (B298, B300) sul codice finale e sulla base unita.
- La scheda mobile.
- Quali spunte con selettore `attack` che vengono da talenti debbano valere per incantesimi e impulsi.

## Advisor

1. Prima di scrivere: attesi letterali dal manuale; misura come differenza; un «non applicabile» conta come provato solo se la stessa fonte muove un altro tiro dello stesso soggetto; soggetti puliti costruiti in memoria; spunte armate dalla casella; chiavi esatte con `KNOWN_CASES`.
2. A lavoro committato, dieci punti, tutti presi: il segno «non misurabile» mescolato con «non applicabile» (da 14/23 a 1/2); lettore del d20 che poteva troncare la formula; non provati solo stampati (ora fissati dal test, divisi per soggetto, con la cura dichiarata a parte); guardie e convivenza; prova del cricchetto; malus di armatura misurato su quello vero invece che sulla forzatura; commento sull'Ingombrato; un verdetto per ogni bug storico; durata.
3. Dopo la revisione di #346, a lavoro pubblicato: nessun blocco; chieste le precisazioni sulle prove del rosso non ripetute, il limite del cricchetto di K10-02 e le lezioni.

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — condizioni nei test: identificativo del catalogo con `addConditionToCharacter`, non il nome breve. (L'attesa dei pannelli caricati a richiesta era già coperta dalla lezione «Audit che montano ed esplorano».)

## Revisione di #346

0 alte, 0 medie, 2 basse; griglia confermata sui manuali e K10-01 confermato (riferito dal coordinatore). Fatto:

1. prova del lettore della cura (due ranghi, una e due azioni); nessuna colonna «buff alla cura», perché il modulo non ha il selettore;
2. unita la base con #345; giro di K10 con K9 e testoIt in un solo worker: verde (vedi «Convivenza»);
3. dall'osservazione del revisore, K10-02.

## Candidato strumento

- Un controllo dei tipi per `src/audit` (`tsc -b` non lo guarda): qui fatto con una configurazione temporanea fuori dal repo.
- Una funzione comune di montaggio per gli audit che leggono i pannelli (K9 e K10 ne hanno due copie).
