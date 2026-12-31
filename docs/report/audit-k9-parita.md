# Audit K9: parità tra valore mostrato e valore tirato

## Esito
Fatto. Branch `claude/audit-k9-parita` (base `lavoro/migliorie-6`). Nessun file dell'app modificato: solo `src/audit/k9*` e questo report.
**9 difetti trovati: 0 alte, 5 medie, 4 basse.** L'audit è verde con i difetti in [k9Parity.known.ts](../../src/audit/k9Parity.known.ts) e diventa rosso su una differenza nuova o su una riga nota che non copre più nulla.
Sei bug storici reintrodotti con una modifica temporanea (poi annullata): in tutti e sei l'audit è diventato rosso.

## File e comportamento
| File | Cosa fa |
|---|---|
| `k9ParityLib.ts` | forme canoniche (dadi, piatto, tipi), cricchetto, fixture, montaggio dei pannelli veri |
| `k9Variants.ts` | stati accesi sopra le fixture: tipo di danno personalizzato, opzioni dell'arma, condizioni e buff, rune, presa |
| `k9Strikes.audit.test.ts` | Colpi |
| `k9Spells.audit.test.ts` | incantesimi |
| `k9Impulses.audit.test.ts` | impulsi del Cineticista |
| `k9Shield.audit.test.ts` | scudo |
| `k9Stats.audit.test.ts` | TS, Percezione, abilità, CA, PF, CD di classe, taglia, Velocità, sensi |
| `k9ParityLib.audit.test.ts` | prove dei lettori di testo e del cricchetto |
| `k9Parity.known.ts` | i 9 difetti (una riga ciascuno) e l'elenco delle eccezioni (oggi vuoto) |

I due valori di ogni coppia si leggono dalle uscite più esterne (testo del DOM, dati della finestra dei dadi, formula ed etichetta del tiro, campi di `buildPrintPage*`, testo del blocco statistiche). L'audit non ricalcola. Il grezzo, con i conteggi per coppia, sta in `audit-out/k9-<famiglia>.json`.

## Quanto vede davvero: confronti che discriminano
Non tutti i confronti possono vedere un calcolo sbagliato. Ogni coppia è classificata, accanto alla sua dichiarazione (`PAIRS` di ogni file, con il motivo; i conteggi per classe sono nel grezzo, campo `comparisonsByKind`):

| Classe | Che cosa vede | Coppie | Confronti, normale | Confronti, completa |
|---|---|---|---|---|
| **Discrimina** | almeno un lato ha un calcolo, un assemblaggio, una scelta della fonte o un elenco suoi: un errore in un lato solo è rosso | **25** | **760** | **2.882** |
| Guardia | oggi i due lati usano la stessa funzione: rossa solo se un lato smette di usarla o ne altera il risultato; un errore **dentro** la funzione resta invisibile | 32 | 1.250 | 6.824 |
| Identità | stessa variabile mostrata e passata avanti, o somma che torna per costruzione: non dice niente sul calcolo | 11 | 1.206 | 8.273 |
| Totale | | 68 | 3.216 | 17.979 |

Criterio: deciso leggendo i due punti di chiamata; nel dubbio «guardia». Un test impone che ogni difetto noto stia su una coppia che discrimina.

| Famiglia | Discriminano (confronti normale / completa) | Coppie che discriminano |
|---|---|---|
| Colpi | 282 / 2.226 | 10 su 20: danno e altri tipi (puro e pannelli), tipo di danno, attacchi 2 e 3 (MAP) |
| Incantesimi | 211 / 211 | 5 su 8: CD e attacco striscia ↔ finestra, danno riga ↔ finestra, titoli ↔ tiro con spunte |
| Scudo | 235 / 235 | 4 su 9: le due soglie, bonus di Alzare lo Scudo, catalogo ↔ scheda |
| Taglia, Velocità, sensi | 20 / 180 | 5 su 8: taglia in stampa, Velocità e sensi (testi ed elenchi scritti a parte) |
| Impulsi | 12 / 30 | 1 su 8: titolo d'attacco con spunta |
| Statistiche (TS, Percezione, abilità, CA, PF, CD di classe) | **0 / 0** | **nessuna** su 15: scheda, telefono, stampa e blocco statistiche usano le stesse funzioni |

- **`puro:attacco carta↔tiro` è una guardia** (scelta fra le due proposte dalla revisione): entrambi i lati chiamano `getStrikeAttackBonus`. Un secondo calcolo puro dell'attacco non esiste e l'audit non ricalcola; anche titolo della finestra e primo attacco partono dalla stessa funzione. L'unico calcolo d'attacco scritto due volte è la penalità per attacchi multipli, quindi discriminano solo gli attacchi 2 e 3 sui pannelli.
- **Le scomposizioni delle abilità:** quella della stampa torna per costruzione (in `calculateSkills` `other = buffTotal − item` e il totale somma gli stessi addendi): 6.584 confronti del giro completo non possono fallire. Quella del telefono è tenuta come guardia, perché una voce non scritta a schermo si vedrebbe.
- Le guardie non sono inutili: B150, B305 e B737 sono diventati rossi **su coppie di guardia** (un lettore che si stacca dalla funzione comune). B735, B037 e B061 su coppie che discriminano.

## Cricchetto sul numero di casi
`KNOWN_CASES` (in `k9Parity.known.ts`) dà a ogni riga nota, e all'eccezione `K9-E1`, il numero esatto di casi, **uno per modalità**. Un numero diverso è rosso (`!==`, come in `compagni.audit.test.ts`): di più = difetto nuovo che il riconoscitore ha assorbito; di meno = corretto in parte.

| | K9-01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | E1 |
|---|---|---|---|---|---|---|---|---|---|---|
| Normale | 2 | 2 | 6 | 3 | 2 | 12 | 1 | 17 | 8 | 16 |
| Completa | 22 | 2 | 6 | 16 | 2 | 30 | 1 | 17 | 20 | 52 |

Prove di rosso: (1) un test fisso usa il riconoscitore vero di K9-04: N casi verde, N+1 rosso senza differenze non classificate, N−1 rosso; (2) una volta sola, con il layout vero, aggiunto `Q41` (halfling) al campione: **«K9-04: 4 casi, in KNOWN_CASES 3»**, unico test rosso del file (le differenze non classificate restavano verdi); modifica annullata.
Nel giro completo i numeri di K9-01, K9-09 e K9-E1 (e di K9-04 nel layout completo) possono cambiare aggiungendo una fixture o una scheda al campione largo: si guarda il caso nuovo e si aggiorna il numero. Il campione normale è scritto per nome.

## Stato che cambia da un ricalcolo all'altro (`dateAdded`)
K9 non confronta due stati di una scheda: ogni coppia legge due uscite dallo **stesso** oggetto. Il campo `dateAdded` del libro degli incantesimi è scritto dal ricalcolo di un Mago con una scuola arcana. Un test (`k9ParityLib`) ricalcola tutte le schede dei Maghi in due momenti diversi: il libro cambia in tutte, e stampa, Colpi e blocco statistiche (quello che K9 legge) sono identici.

## Due modalità
| | Normale (predefinita, in `audit:effects`) | Completa (`AUDIT_FULL=1`) |
|---|---|---|
| Confronti | 3.216 | 17.979 |
| Test | 43 | 43 |
| Durata dei sei file, 2 fork | **121 s** (CPU al 72%, 2 altri processi di test); **168 s** con la CPU al 100% (4 altri processi) | circa 7-8 minuti a PC poco carico; i soli Colpi 485 s a PC carico |
| Coppie dichiarate | tutte | tutte |
| Righe note con almeno un'occorrenza | 9 su 9 | 9 su 9 |

Giro completo in Git Bash:
```bash
AUDIT_FULL=1 npx vitest run --config vitest.audit.config.ts src/audit/k9
```
In PowerShell (la variabile resta nella finestra finché non la togli con `Remove-Item Env:AUDIT_FULL`):
```powershell
$env:AUDIT_FULL='1'; npx vitest run --config vitest.audit.config.ts src/audit/k9
```
La modalità è scritta nel grezzo (`audit-out/k9-*.json`, campo `mode`; `subjectsByPair` dice su quali schede è stata confrontata ogni coppia).

**Garanzie, in entrambe le modalità** (sono test): ogni coppia dichiarata di ogni famiglia ha almeno un confronto e non esistono coppie non dichiarate; gli strati puri hanno una scheda per ognuna delle 29 classi; il campione è scritto per nome (una fixture nuova non lo cambia).

**Righe note.** Anche la modalità normale diventa rossa se una riga non copre più niente. Una riga o un'eccezione che il campione non può vedere va marcata `fullOnly: '<motivo>'`: solo quella viene saltata nel controllo «superata». Oggi **nessuna** è marcata (un test lo controlla).

Copertura per famiglia (confronti nella normale / nella completa):

| Famiglia | Normale | Completa | Confronti N / C |
|---|---|---|---|
| Colpi, puro | 29 schede (una per classe) × base, tipo personalizzato, rune | 193 schede × fino a 6 stati | vedi riga sotto |
| Colpi, pannelli | Q01 (base + tipo personalizzato, condizioni, rune), Q19a (base, fino a 3 spunte per Colpo), Q17c (base); Pugno e Colpo di Scudo non aperti | 10 schede × base + 3 varianti, fino a 6 spunte | 584 / 4.485 (puro + pannelli) |
| Statistiche e fisico, puro | 29 schede × 2 stati | 193 × 2 | 1.656 / 11.714 (statistiche) |
| Statistiche e fisico, layout | Q22b goblin (base + condizioni), Q22h minotauro, Q09 automa | 18 schede × 2 stati | 86 / 638 (fisico) |
| Impulsi | `E-cineta-weapon-infusion-L5`, `taren-L8` | 5 Cineticisti | 168 / 420 |
| Incantesimi | uguale alla completa | 13 fixture + 5 casi in memoria | 306 / 306 |
| Scudo | uguale alla completa | tutte | 416 / 416 |

**Quello che la modalità normale non vede e la completa sì:** le varianti «opzioni dell'arma» e «presa» (in normale non girano affatto) e, nello strato puro, «condizioni e buff» dei Colpi (resta sui pannelli di Q01); le armi e le classi fuori campione nei pannelli veri dei Colpi e nel layout; tre Cineticisti. Una differenza nuova che appare solo lì si vede solo con `AUDIT_FULL=1`: conviene lanciarlo dopo un lotto che tocca Colpi, stampa o scheda mobile.

**Una scheda per classe** (strati puri di Colpi e di stampa ↔ blocco statistiche):
| Classe | Scheda | Classe | Scheda |
|---|---|---|---|
| Fighter | A-guerriero-rune-incorporate-L5 | Druid* | Q16-druido-forme-ordini-L12 |
| Wizard | B-mago-custom-pack | Alchemist | Q17a-alchimista-bombe-L12 |
| Ranger | Q18-ranger-gittata-L8 | Inventor | Q17c-inventore-L20 |
| Summoner* | D-evocatore-eidolon-L5 | Swashbuckler | Q19a-spadaccino-panache-L16 |
| Witch* | D-strega-famiglio-L5 | Investigator | Q19b-investigatore-L9 |
| Kineticist* | E-cineta-senza-weapon-infusion-L5 | Exemplar* | Q20-esemplare-ikon-L10 |
| Bard* | G-bardo-composizioni-L5 | Commander* | Q21a-comandante-L5 |
| Champion | Q07-campione-zelo-L16 | Thaumaturge* | Q21b-taumaturgo-L17 |
| Cleric* | G-chierico-L5 | Oracle* | Q21c-oracolo-potere-dotato-L6 |
| Necromancer* | G-necromante-aura-ectoplasmatica-L18 | Psychic* | Q21d-psichico-L14 |
| Barbarian | Q04-barbaro-guardia-ulfen-L18 | Magus | Q22p-magus-laughing-shadow-L5 |
| Monk | Q05-monaco-posizioni-L14 | Runesmith | Q48-runista-ankylostar-L7 |
| Rogue | Q06-ladro-presa-L16 | Guardian* | QLV-01-guardiano-L4 |
| Sorcerer* | Q11-stregone-magia-sangue-L20 | Gunslinger | QLV-06-pistolero-L8 |
| Animist* | Q15-animista-forest-heart-L16 | | |

\* La scheda non ha un'arma impugnata (15 classi): nei Colpi si confrontano solo Pugno, Colpo di Scudo e i Colpi concessi, e le varianti dell'arma saltano. Non ho inventato armi. La garanzia per classe vale per gli strati puri, non per i pannelli montati.

**Prove di rosso in modalità normale:** B735 (2 differenze), B737 (62) e B305 (30), rifatte dopo il taglio perché toccano le famiglie ridotte. B150, B037 e B061 stanno in scudo e incantesimi, identici nelle due modalità.

## Cosa controlla e su quali dati nel giro completo (17.979 confronti)
| Famiglia | Dati | Coppie | Confronti |
|---|---|---|---|
| Colpi, strato puro | 193 personaggi (197 file di fixture QA, 4 non sono un personaggio salvato: elencati nel grezzo di `stats`) × fino a 6 stati (le varianti senza un'arma adatta saltano) | carta ↔ costruttore del tiro (attacco, danno, parti di altro tipo) ↔ stampa | 3.592 |
| Colpi, pannelli veri | 10 fixture × base + 3 varianti; 98 carte lette, 63 finestre aperte | carta ↔ etichetta ↔ titoli della finestra ↔ tiro (attacco 1/2/3, danno, critico, tipo) ↔ stampa; spunte vere delle armi, una per volta | 893 |
| Incantesimi | 13 fixture (con condizioni e buff) + 5 casi in memoria | CD e attacco: strisce ↔ finestra ↔ tiro; danno: riga ↔ finestra ↔ tiro; spunte vere della finestra; strisce ↔ stampa | 306 |
| Impulsi | 5 Cineticisti × a riposo, buff, condizioni; anche in mischia | intestazione ↔ card ↔ finestra ↔ tiro; tipo nel titolo; titolo ↔ tiro con spunta | 420 |
| Scudo | scudi delle fixture + 8 in memoria; alzato, alla soglia, al riparo; catalogo intero | Difesa ↔ «Opzioni scudo» ↔ stampa ↔ calcolo della CA; riga di catalogo ↔ scheda | 416 |
| Statistiche | stampa ↔ blocco statistiche su tutte le fixture; layout vero desktop e mobile su 18 × 2 stati | scheda ↔ tiro ↔ stampa ↔ blocco statistiche ↔ mobile; scomposizione delle abilità | 11.714 |
| Taglia, Velocità, sensi | come sopra | desktop ↔ mobile (intestazione e scheda Info) ↔ stampa ↔ blocco statistiche | 638 |

La maggior parte di questi confronti è **guardia o identità** (vedi «Quanto vede davvero»): leggere dal DOM non basta a rendere una coppia discriminante. Anche dove i Colpi hanno due assemblatori (carta e costruttore del tiro), la fonte dei numeri è comune (`getStrikeDamageSources`): un errore lì dentro non si vede.

## Difetti trovati
| ID | Gravità | Difetto | Occorrenze |
|---|---|---|---|
| K9-01 | media | Runa elementale accesa: la carta dice «+1d6 fuoco», ma il titolo del pulsante e l'etichetta del tiro (registro e sessione) non lo nominano: i 1d6 passano per danno tagliente ecc. Il tipo arriva solo al colore dei dadi 3D (`elementalTypes`) | 22 |
| K9-09 | media | Stesso sintomo, altro percorso: i dadi dei privilegi di classe (Inventore, Offensive Boost +1d6 fuoco) entrano nel tiro senza tipo (`weaponStrikeView.ts`, `classStrike.dice.map(() => undefined)`) | 20 |
| K9-02 | media | Il distintivo «+N CA» dello scudo alzato in Difesa dice +1 con Elegant Buckler (CA +2) e +2 al riparo con lo scudo torre (CA +4) | 2 |
| K9-04 | media | La stampa scrive «Medio» per chi non ha scelto la taglia: folletto, goblin, halfling, minotauro… (`printSheet.ts`: `ancestrySize ?? 'medium'`) | 16 |
| K9-08 | media | Incantesimi: il titolo dei pulsanti del danno ignora le spunte armate (Potenza Stregonesca, Magia del Sangue: titolo «2d8», tiro «2d8+4»). Con i dadi veri si legge la formula senza i bonus | 17 |
| K9-07 | bassa | Incantesimi: il titolo del pulsante d'attacco ignora le spunte (Inno Coraggioso: 1d20+34, tiro +35) | 1 |
| K9-06 | bassa | Impulsi: stesso difetto sul titolo d'attacco. Trovato con una spunta **di prova**: l'unica fonte vera di bonus vista nel codice è l'Inno, che richiede la classe Bardo, quindi oggi il caso è quasi teorico | 30 |
| K9-03 | bassa | Materiale del Custom Pack con Soglia di Rottura propria: la usa solo Difesa; stampa e CA usano metà dei PF | 6 |
| K9-05 | bassa | Sottoscheda «Innati», righe «Concessi da oggetti»: la finestra usa CD e attacco della classe (29), a schermo c'è solo la CD degli innati (24). **Non verificato sulle regole** quale CD spetti all'oggetto: il difetto segnalato è che il numero tirato non è scritto | 2 |

Con le caselle vere, nei **Colpi** il titolo mostra le spunte che il tiro applica (21 + 21 confronti), e lo stesso fa il titolo del **danno degli impulsi** (75). Sono coppie di **guardia**: dicono che il titolo usa la stessa funzione del tiro, non che il bonus sia calcolato bene.

**Eccezione (una sola, in `K9_EXCEPTIONS`, 52 occorrenze):** nello strato puro i dadi delle rune elementali accese non risultano tipizzati, perché il loro tipo non viaggia in `diceGroupTypes` ma in `elementalTypes`, che `WeaponsPanel` aggiunge fuori dal costruttore. Sui pannelli veri la mancanza nel titolo e nell'etichetta resta K9-01.

## Bug storici del registro
**Provati** (reintrodotti con una modifica temporanea, poi annullata; l'audit è diventato rosso):
| ID | Modifica di prova | Rosso |
|---|---|---|
| B735 | `damageBreakdown.ts` legge `weapon.damageType` | 24 differenze «tipo di danno carta ↔ finestra / tiro» (carta slashing, tiro piercing) |
| B150 (e B148) | `DefensePanel.tsx` usa lo scudo senza rune | 61 differenze; sulla fixture A: Durezza 5 invece di 8, PF «84/20», soglia 10 invece di 42, come nel registro |
| B305 | `impulseDamageTitle.ts` senza il suffisso delle spunte | 75 «danno titolo ↔ tiro» |
| B037 | `buildSpellRollData.ts` ignora le statistiche dell'innato | 4 «CD / attacco striscia ↔ finestra» (38 contro 44) |
| B061 | `SpellsPanel.tsx` mostra il danno senza la Psiche scatenata | 1 «danno riga ↔ finestra» (8d6 contro 8d6+14), sulla riga innata |
| B737 | `statBlock.ts` scrive CA 10 | 386 «stampa ↔ blocco statistiche» |

**Per costruzione** (la coppia esiste, non reintrodotti): B004 (solo il tipo nel titolo, non il colore), B008, B048, B126, B152 (solo il numero del bonus, non le etichette). Il caso di B032 (righe «Concessi da oggetti») è quello che l'audit segnala oggi come K9-05. B416 (spunte nel titolo delle armi) è coperto dalle caselle vere.

**Non li avrebbe visti:**
- B035: i tiri a parte degli impulsi (terreno, mantenimento) non sono confrontati.
- B144: la pagina `/browse` non è montata (si confronta solo `getCatalogShieldStats` con la scheda).
- B164: le rune ignorate erano assenti sia a schermo sia nel tiro. La parità non vede due valori sbagliati nello stesso modo.
- B218: etichetta in un modale di classe, non confrontata.
- B279: promemoria nel registro dei dadi, non è un numero in due posti.

## Percorsi che oggi non si confrontano senza rifattorizzare
1. **Tipo di danno base del tiro dei Colpi**: nasce dentro `WeaponsPanel.handleOpenWeaponDiceBox`. Si confronta solo montando il pannello (10 fixture, non 197). Servirebbe una funzione pura che costruisce `WeaponRollData`.
2. **CD e attacco per riga di incantesimo**: la riga non li scrive. L'abbinamento riga ↔ striscia vale solo a livello di sottoscheda: con più strisce basta che il numero sia in una di esse. Servirebbe una funzione «statistiche di questa riga» condivisa.
3. **Scomposizioni di TS, Percezione e CA** (stampa e mobile): la voce «Altro» è calcolata come resto, quindi la somma torna sempre. Servirebbe una scomposizione calcolata a parte.
4. **Valori con un solo posto**: Colpo lanciato e incrementi di gittata (solo nella finestra).
5. **Senza secondo posto**: il blocco statistiche non ha Colpi, abilità, incantesimi, scudo, sensi; la stampa non ha gli impulsi; l'Equipaggiamento non scrive Durezza e PF dello scudo.
6. **Scomposizione dei Colpi**: il testo del danno sulla carta è scritto a partire dalla scomposizione (`calculateDamageBreakdown`), quindi è la stessa fonte; la si confronta con il costruttore del tiro, che è separato. L'attacco non ha una scomposizione a schermo.
7. **Anteprima di «Opzioni arma»** (`getPreview` in `WeaponsPanel`): è una seconda copia della catena che costruisce il Colpo, scritta dentro il componente. **Non è confrontata**: per farlo senza aprire la finestra su ogni arma servirebbe estrarla in una funzione condivisa con `getEquippedStrikeItems`.

## Altri lettori controllati
Letti dall'audit: `WeaponsPanel` e finestra dei dadi, `strikeData` / `weaponStrikeView` / `damageBreakdown`, `printStrikes`, `printSheet`, `printSpellPage`, `statBlock`, `SpellsPanel` e sottoschede, `ImpulsePanel`, `DefensePanel` e «Opzioni scudo», `DesktopCharacterLayout` (barra in alto, intestazione dei TS, colonna di combattimento), `MobileCharacterSheet`. Nessun codice dell'app modificato.

## Limiti
- Le due fixture con un Custom Pack (`B-mago-custom-pack`, `C-ranger-compagno-custom`) entrano nei confronti puri **senza il pack** caricato.
- DOM solo in italiano (l'inglese solo nello strato puro) e solo su campioni; al massimo 12 righe diverse per sottoscheda di incantesimi.
- Nei Colpi le spunte si provano una per volta (al massimo 6 per Colpo, solo nello stato «base»); negli incantesimi tutte insieme; non nelle righe da oggetto.
- Pulsanti di cura, danno persistente, tiri a parte e potenziamenti scelti a mano non confrontati. Del danno di un incantesimo si confrontano i totali (dadi e piatto) senza il persistente, non i tipi.
- Sei righe «Concessi da oggetti» (Vischio Primevo, senza niente da tirare) restano in `notCompared`.
- Non coperti: compagni, famigli, eidolon, forme di battaglia, mostri del GM, pagine diverse dalla scheda.
- I 5 casi di incantesimi in memoria girano solo a riposo (il ricalcolo toglierebbe l'innato di prova). K9-07 è coperto da **una sola** occorrenza, su uno di questi.
- I riconoscitori di K9-09 e K9-03 sono legati alla fixture o al caso che li mostra: lo stesso difetto su un altro soggetto farà diventare rosso l'audit (voluto: va guardato).
- La scheda mobile monta l'iniziativa di sessione: `useAuth` è sostituito con «nessun utente».

## Durata
Vedi «Due modalità». Tempi dei test per file nella normale, nella corsa a CPU 100%: Colpi 93 s, statistiche 52 s, incantesimi 16 s, scudo 16 s, impulsi 10 s (avvio escluso).
Proposta per `test:guardie`: solo `k9Shield` (circa 9-16 s di test) e `k9ParityLib` (meno di 1 s).

## Comandi eseguiti
- `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run --config vitest.audit.config.ts src/audit/k9 --poolOptions.forks.maxForks=1`: 6 file, 24 test verdi, 417 s (dopo, ritoccato solo `k9Spells` per il caso B061 e rilanciato da solo: 3 test verdi).
- Dopo la correzione di K9-01: `k9Strikes` + `k9ParityLib` rilanciati, 9 test verdi.
- `npx eslint src/audit/k9*.ts`: pulito. `npx tsc -b`: uscita 0, ma **non controlla `src/audit`** (escluso in `tsconfig.json`).
- Tipi dei file K9 con una configurazione temporanea fuori dal repo: **nessun errore in `src/audit/k9*`** (gli 11 errori della corsa stanno in file dell'app e nascono dalla configurazione, senza le dichiarazioni del progetto).

## Verifiche finali
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow "src/audit/k9*,docs/report/audit-k9-parita.md"` (senza `--audit`): **VERDE** (prima dell'ultimo ritocco a `k9ParityLib`).
- **test:guardie**: lanciato a PC libero. Corsa audit (9 file, 78 test) e corsa isolati (2 test) verdi; corsa principale **rossa per 2 test su 3.705, entrambi per `src/audit/k9ParityLib.ts`** (le scansioni `spellDamageLocalizeScan` e `storageWritesScan` leggono anche i file di `src/audit` che non sono test). Corretti nel mio file, senza toccare le liste di eccezioni: `safeSetItem` per la lingua, `damageTypeSlugOfWord` per le parole dei tipi (legato alla traduzione della scheda da un test nuovo). Rilanciati i due file: verdi (33 test). **La corsa intera non è stata ripetuta** (gli altri 61 file erano verdi).
- Dopo la correzione: tutti i file K9 verdi (6 file, **25 test**), con 2 fork in 471 s; conteggi e occorrenze invariati; eslint pulito; nessun errore di tipo in `src/audit/k9*`.
- La convivenza con gli altri audit (sotto, «Non verificato») è stata provata prima di questo ritocco.
- **Dopo la revisione (classi delle coppie e `KNOWN_CASES`):** normale 6 file e 43 test verdi (l'unico rosso, la prova su `dateAdded` che nella prima stesura non faceva cambiare niente, corretto e rilanciato: 12 test di `k9ParityLib` verdi); completa 6 file e 43 test verdi in 349 s, stessi confronti e stessi casi.
- **Dopo la divisione nelle due modalità:** normale, 6 file e 35 test verdi (121 s). Completa: 5 file verdi al primo giro; i Colpi rossi per un mio controllo troppo stretto (pretendeva che ogni variante cambiasse ogni scheda), corretto e rilanciati da soli, verdi. La completa ridà **gli stessi numeri di prima**: 17.979 confronti, stesse occorrenze per ogni riga, 52 eccettuate, 0 non classificate. Le due scansioni delle guardie (33 test), eslint e tipi dei file K9: puliti. `test:guardie` intera non ripetuta.

## Checklist
1. Test rosso prima del fix: n.a. (nessun fix); la sensibilità è provata con i sei bug reintrodotti.
2. Stringhe in due lingue: n.a. (nessuna stringa dell'app).
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: n.a. (nessun rilevatore dell'app).
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, entrambi i layout montati per statistiche, taglia, Velocità e sensi.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi dal grezzo dell'ultimo giro.
11. Regola dal manuale: n.a. per i confronti di parità; per K9-05 non verificata, dichiarato.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: n.a. (nessun codice dell'app toccato); lanciati tutti i file K9.
15. Tutte le strade dello stesso dato: sì, è l'oggetto dell'audit; i percorsi non confrontati sono elencati sopra.
16. Collisioni: il pacchetto personalizzato di prova viene tolto in `afterAll`; vedi «Non verificato» per `isolate: false`.

## Test visti rossi prima del fix
Nessun fix. Rossi visti con il bug reintrodotto: `k9Strikes.audit.test.ts › ogni differenza è in k9Parity.known.ts…` (B735); stesso test di `k9Shield` (B150), `k9Impulses` (B305), `k9Spells` (B037, B061); `k9Stats › statistiche: ogni differenza…` (B737).

## Da ricontrollare nel browser
- Stampa di un goblin: la taglia scritta (K9-04).
- Difesa di uno Spadaccino con Elegant Buckler e scudo alzato: distintivo e CA (K9-02).
- Spada con runa Fiammante accesa: titolo ed etichetta del tiro del danno (K9-01).
- Stregone con Potenza Stregonesca spuntata: titolo del pulsante del danno (K9-08).

## Non verificato
- `npm run audit:effects` completo (vietato dal brief). La convivenza è provata solo in parte: `k9Shield`, `k9Spells` e `k9ParityLib` in **un solo worker** con 17 altri file di `src/audit` (quelli di `test:guardie`, più prerequisiti, scelte nel testo, formule e le loro librerie): 20 file, 227 test verdi, 111 s. `k9Strikes`, `k9Impulses` e `k9Stats` sono girati solo insieme agli altri file K9 (anche `k9Stats` e `k9Impulses` usano `vi.mock` con `isolate: false`).
- Suite completa, `test:isolated`, build, CI, browser.

## Advisor
Quattro consultazioni. La quarta, per le correzioni della revisione: tre classi di coppie invece di due (identità, guardia, discrimina; nel dubbio guardia), il problema esteso ben oltre `puro:attacco` (le scomposizioni delle abilità tornano per costruzione), due numeri per riga in `KNOWN_CASES`, il report che apre con i confronti che discriminano. La terza era per le due modalità: elenco del campione scritto per nome, scudo, incantesimi e impulsi interi, controllo «riga superata» attivo anche in normale con il solo campo `fullOnly`, coppie dichiarate al posto delle soglie numeriche, giro completo da confrontare con i numeri di prima. Per stare sotto i 3 minuti ho poi ridotto anche gli impulsi a due Cineticisti, rifacendo la prova di B305).
1. Prima di scrivere codice: due strati (puro su tutte le fixture, pannelli veri su un campione), varianti di stato sopra le fixture, valori letti dalle uscite esterne senza ricalcolare, le piste della taglia in stampa e della soglia dello scudo.
2. A lavoro committato: `src/audit` è escluso da `tsc` (controllo con configurazione temporanea), K9-01 era in parte un artefatto dello strato puro (`elementalTypes`): spostate 52 occorrenze fra le eccezioni; prova di convivenza con gli altri audit; correzioni a conteggi e limiti di questo report.

## Candidato hook
- `npx tsc -b` per controllare file di `src/audit` → non li controlla (esclusi in `tsconfig.json`): serve una configurazione temporanea con `extends` fuori dal repo.

## Candidato strumento
- Un controllo dei tipi per `src/audit` (oggi nessun comando lo fa).
- Una funzione pura che costruisca `WeaponRollData` fuori dal componente permetterebbe di confrontare il tipo di danno del tiro su tutte le fixture.
