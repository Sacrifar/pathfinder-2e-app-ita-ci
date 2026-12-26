# Estensione di K14: stati dell'inventario, forme del Mutaforma, scorrimento nel tracker (G1, G8, G12)

## Esito
Fatto. Branch `claude/audit-k14-estensione`, nato da `origin/lavoro/migliorie-6` (526f535df); la base aggiornata (fino a b53ea55d7: #349, #350, #351 e documenti) è poi unita senza conflitti. Il codice dell'app non è cambiato. Gruppi presi da `docs/report/confronto-audit-bug.md` (PR #350).

Le 7 righe assegnate sono coperte. L'unica parte non coperta è un pezzo di A2 (le due copie senza copia fissata). `qa:flussi` ha 3 percorsi nuovi; l'elenco noto passa da 1 a 8 voci (6 in modo normale), **tutte difetti aperti dell'app**: l'Invio nel riquadro PF (già in elenco), QA #310, C11, C10 e **uno nuovo, fuori dalle righe assegnate** (sotto).

## Difetto nuovo, fuori dalle righe assegnate
**Un Beastkin senza la Dedizione del Mutaforma non può avere le «Fauci» della sua forma ibrida** (gravità proposta: **media**). Il pannello situazionale non offre nessuna spunta di forma e fra le armi c'è solo il «Pugno». La regola `Strike` delle Fauci del retaggio chiede `change-shape:hybrid` (`heritages/versatile-heritages/beastkin.json`), che nell'app si accende solo se un'altra regola, di quelle che il pannello raccoglie, nomina la forma: con la Dedizione la spunta compare e le Fauci sono due. La causa nel pannello è **una mia lettura** del comportamento, non l'ho seguita riga per riga nel codice. `description` del retaggio: «A beastkin's hybrid form is their natural shape… You gain the Change Shape ability».
- Controllato che il retaggio sia riconosciuto: con la Dedizione e la forma ibrida accesa le «Fauci» sono due (lupo e Beastkin), con un Umano una.
- La nuova attesa distingue: con `activeToggles: ['change-shape:hybrid']` seminato diventa verde (risolta).

## Numeri e durata
| | Modo normale | Con `AUDIT_FULL=1` |
|---|---|---|
| Percorsi per larghezza | 16 (prima 13) | 17 |
| Attese | 433 (prima 355; nuove 78) | 499 |
| Voci in elenco valutate | 6 | 8 |
| Percorsi nuovi, solo il tempo dei percorsi | **135-138 s**: `inventario-stati` 92-94 s, `mutaforma-tipi` 36-37 s (3 tipi), `gm-scorrimento` 7 s | circa 272 s: in più `inventario-stati` a 375 (93 s) e i nove tipi (80 s invece di 36) |
| Percorsi nuovi, comando intero | **172 s** con la build (193 s con `npm run`, che prima rigenera i dati) | |
| Giro intero, **misurato** sul codice finale | **740 s** con la build (758 s con `npm run`); prima 598-602 s | **882 s** (902 s con `npm run`) |

**La regola «modo normale sotto i 3 minuti».** Per `qa:flussi` intero non può valere: durava già 10 minuti. L'ho applicata ai **percorsi nuovi**. Con i nove tipi in modo normale erano a 174-182 s senza build, sopra il limite: ora in modo normale `mutaforma-tipi` apre **tre tipi** (lupo: solo regole «ibrida o animale», il caso di A22; squalo e ratto: anche regole solo animali) e **tutti e nove con `AUDIT_FULL=1`**. Le attese sono le stesse nei due modi. Il brief chiede i nove tipi: ci sono, nel modo completo (visto verde, 81 s).

## Due modifiche oltre il brief (da guardare per prime)
1. **Il cricchetto di `qa:flussi` ora è esatto** (regola comune: elenchi noti con `!==`). Effetto pratico: **un difetto corretto fa uscire con 1** finché non si lancia `--abbassa` (che in quel caso esce con 0). Chi corregge l'Invio, QA #310, C11 o C10 deve lanciarlo e committare l'elenco (per C10 e il Beastkin, nei due modi).
2. **`obsidian:esporta`**, che non è nell'area del K14 e viene dal lavoro di un'altra sessione: `scripts/obsidian/fonti.mjs` e il suo test `src/audit/obsidianEsporta.audit.test.ts`. Motivo: l'esportazione, entrata nella base dopo l'inizio di questo lavoro, assegna una zona a ogni percorso del K14 e si ferma su un percorso che non conosce. Dopo la revisione di #355 `flows` legge anche i casi per modo e `soloCompleti`, e dà **due righe di numeri**: giro normale (433 attese, 16 percorsi per larghezza) e giro completo con `AUDIT_FULL=1` (499, 17). Le note contano i casi del giro completo, come K9; la riga dice quando il normale ne vede un numero diverso. **Il test sta in `src/` e il coordinatore non l'aveva nominato**: andava cambiato, perché confrontava le righe di prima e sommava `n` come numero. Le zone aggiunte nel primo giro non le ho viste rosse (lo deducevo dal codice); i casi nuovi sì (sotto).

**`AGENTS.md`: non modificato.** Il coordinatore aveva chiesto di aggiornare la riga di `qa:flussi`. `CLAUDE.md` però non fa che importare `AGENTS.md`: è il file di istruzioni del progetto, e una sessione delegata non lo cambia su richiesta di un'altra sessione. **La applica il coordinatore dopo la fusione** (suo messaggio al ricontrollo di #355). Oggi (riga 26):
```
npm run qa:flussi        # 8 full flows in the browser (levels, JSON, inventory, runes, rest, werecreature, GM, strike) vs their known list; ~10 min, alone on the PC
```
Proposta (durate misurate):
```
npm run qa:flussi        # 11 flows in the browser (levels, JSON, inventory and its rare slot states, runes, rest, werecreature and its types, GM and phone scroll, strike) vs their exact known list; ~13 min (AUDIT_FULL=1: ~15 min); after fixing a known defect run it with -- --abbassa (in both modes for per-mode flows); alone on the PC
```

## Righe coperte
| Riga | Difetto | Coperta | Dove | Oggi |
|---|---|---|---|---|
| A2 | B732: scudo o armatura **senza voce** nello slot: «Equipaggia» gratis, «Togli», «Aggiungi gratis» di un oggetto mai posseduto | **sì**, tranne «due copie senza copia fissata» (sotto) | `inventario-stati` | verde |
| A6 | La barriera di Luce Solida torna piena allo scambio con uno scudo vero | **sì** | `inventario-stati`, ultimo passo | verde |
| C11 | «Riponi» senza voce crea la voce senza `instanceId` | **sì** | `inventario-stati`, passo «Riponi» | difetto aperto, in elenco (2 voci) |
| A18 | B739: il menù della forma nelle «Opzioni dei talenti» ripeteva le spunte | **sì** | `mutaforma-tipi`, «una sola scelta, un solo comando» | verde |
| A22 | Con la forma ibrida accesa la spunta «Forma animale» spariva | **sì** (nove tipi con `AUDIT_FULL=1`; in modo normale tre, lupo compreso) | `mutaforma-tipi` | verde |
| C10 | Beastkin con la Dedizione: due forme ibride, una spunta | **sì** | `mutaforma-tipi`, passo Beastkin | difetto aperto, in elenco |
| C23 | QA #310: GM a 375, Esc riporta la pagina in cima | **sì** | `gm-scorrimento` (375) | difetto **riprodotto** (era «non dimostrato»), in elenco |

**Non coperto:** le **due copie senza copia fissata** della riga A2. Nel browser quello stato non si può produrre: al caricamento `migrateCharacter` (`types/character.ts`) fissa la prima copia. Lo prova sulla funzione `ShieldHpOnSlotChange.dom.test.tsx` («due copie senza copia fissata»).

## Come
- **Invariante dell'inventario** (da `fix-qa-e1-8-scudi.md`): l'oggetto che esce dallo slot ha esattamente le sue voci (una, se non ne aveva), con un `instanceId` suo e, per gli scudi, i suoi PF; la barriera non diventa un oggetto. Le voci si contano per `id` dell'oggetto, non per `instanceId`, e l'`instanceId` si controlla a parte (è proprio ciò che C11 non scrive). Ogni scenario riparte da una scheda seminata, legge il salvataggio **senza ricaricare** e si interrompe se la premessa non c'è più.
- **Mutaforma:** il tipo è seminato (`werecreatureArchetype.selectedType`) e si controlla che sopravviva all'apertura. Per ogni tipo: senza forma, animale, spenta, ibrida. «Un solo comando» conta le spunte e le tendine del pannello situazionale che offrono quella forma. La finestra del Mutaforma resta un secondo posto voluto (E1-9) e non conta.
- **C10:** attesa presa dalla `description` della Dedizione e da *Howl of the Wild*, riga «Special»: «These forms are otherwise separate». Quindi per un Beastkin la forma ibrida ha due comandi. Premessa nel percorso: con la forma ibrida accesa le «Fauci» sono due (quelle del lupo e quelle del Beastkin); se il retaggio non fosse riconosciuto sarebbero una e il percorso si interromperebbe. Entrambe nella forma ibrida del Mutaforma sono corrette per la stessa riga «Special»: ciò che manca è la forma ibrida del Beastkin da sola.
- **Scorrimento:** 14 creature con PF; si apre il riquadro di una riga in alto, si scorre da codice finché la barra è fuori schermo (con premesse che interrompono il percorso: barra fuori, riquadro ancora aperto, focus nel campo), poi Esc.

## Percorsi nuovi e perché hanno un nome proprio
`inventario-stati` (in `flussi/inventario.mjs`), `mutaforma-tipi` (in `flussi/mutaforma.mjs`), `gm-scorrimento`. L'elenco noto conta le attese per percorso@larghezza: passi condizionali dentro `inventario`, `mutaforma` o `gm` avrebbero reso rosso il modo normale. I tre percorsi di prima restano com'erano (35, 40 e 38 attese).

## Cricchetto esatto (cambia il comando già unito)
La regola comune delle estensioni chiede elenchi noti confrontati con `!==`. Il cricchetto di `qa:flussi` non lo era: un rilievo risolto o con meno casi compariva nel riassunto ma il giro restava verde. Ora è **rosso** anche in quei casi e con un numero di attese diverso (anche in più); `--abbassa` toglie i risolti ed esce con 0. `QA-PLAYBOOK.md` aggiornato. `qa:lingua-layout` non è toccato.

**Casi per modo** (dopo la revisione di #355). Con il cricchetto esatto, in `mutaforma-tipi` il numero dei casi dipende dal modo (3 o 9 tipi): un `--aggiorna` in un modo rompeva l'altro.
- Nei percorsi marcati `perModo: true` (oggi solo `mutaforma-tipi`) `n` è `{ normale, completa }`, come `KNOWN_CASES` di K9; negli altri resta un numero. Un modo assente vale «atteso zero».
- Confronto, `--aggiorna` e `--abbassa` toccano **solo il modo del giro**; una voce si cancella quando non le resta nessun modo. Il testo `es` del giro normale non sovrascrive quello del completo. Il riassunto dice il modo.
- Un `n` nella forma sbagliata per il percorso ferma il comando (uscita 2). Se il percorso è **diventato** `perModo`, o non lo è più, `--aggiorna` converte da sé le voci (`converti` in `elenco.mjs`): numero `n` → `{normale: n, completa: n}`; il contrario → il numero del modo del giro, o l'unico presente. Senza `--aggiorna` (anche con `--abbassa`) resta l'errore, che dice di lanciare `--aggiorna`. Ciò che non è in nessuna delle due forme non si converte, e il messaggio lo dice.
- Campo nuovo `soloCompleti` (oggi `inventario-stati@375`), derivato dalle definizioni (`vpsCompleti`, ora statiche: `inventario-stati` non legge più l'ambiente); se è superato il giro è rosso.
- Le regole stanno in `scripts/qa/flussi/elenco.mjs` (funzioni pure). Provate senza browser in 10 scenari (script nello scratchpad, non nel repo).
- Le due voci di `mutaforma-tipi` in elenco sono passate a `{1, 1}`.

**Prova nel browser** (rottura di A22, perché quella di A18 avrebbe risolto C10 cancellandone la voce e la nota), solo `mutaforma-tipi`:
| Passo | Esito |
|---|---|
| app rotta: `--aggiorna` normale, poi `--aggiorna` completo | «con la forma ibrida accesa le due spunte restano visibili»: dopo il primo `{"normale":1}`, dopo il secondo **`{"normale":1,"completa":7}`** |
| app rotta: giro normale e giro completo senza opzioni | **uscita 0 tutti e due** |
| app rotta: di nuovo `--aggiorna` normale | `completa: 7` invariato |
| app ripristinata: `--abbassa` normale | restano `{"completa":7}` e `{"completa":1}`; le voci di C10 e del Beastkin intatte |
| giro completo senza opzioni | **uscita 1**, «Risolti (2)» |
| `--abbassa` completo | le due voci spariscono; **l'elenco è identico a quello committato** (`git diff` vuoto) |

## Correzione al report di K14
`audit-k14-flussi.md` diceva che il percorso `inventario` prova le armature: non ha passi sulle armature. Corretto.

## Prove di rosso (modifiche temporanee all'app, poi annullate)
Ogni prova è una build nuova. Una riga vale solo se è rossa la **sua** attesa. Dopo l'ultima `git diff HEAD -- src` è vuoto, e `src/` è uguale al punto di partenza del branch.

| Riga | Rottura | Attese diventate rosse |
|---|---|---|
| A2, «Aggiungi gratis» di un oggetto mai posseduto | `freeCopy` (`DefensePanel.tsx`) restituisce sempre `null` | «scudo mai posseduto: riceve una voce, una sola - ottenuto 0», e lo stesso per l'armatura, a slot pieno e vuoto (8 rilievi con «lo slot punta alla sua voce») |
| A2, «Togli» | i due «Togli» senza `keepEquippedDefenseItem` | «scudo tolto: …ottenuto 0, atteso 1», «armatura tolta: …0», «scudo tolto con la voce: la voce ha i suoi PF» |
| A2, «Scambia» / «Equipaggia» senza voce | `equipShieldFromInventory` ed `equipArmorFromInventory` senza il salvataggio | «scudo uscito con «Scambia»: …0» (voci e PF), «armatura uscita con «Scambia»: …0» |
| A2, uscita con «Aggiungi gratis» | tolti **insieme** i salvataggi di `buyDefenseCopy` e delle due funzioni di equipaggiamento (com'era prima di #331) | «scudo uscito: …0» (voci e PF), «armatura uscita: …0» |
| A6 | i PF non si salvano sulla voce con `temporaryOf` | «i PF della barriera restano sul bracciale - ottenuto 19, atteso 14», «riattivata… non si ripara - 19» |
| A22 | tolto in `collectSituationalEffects` l'elenco di tutte le forme nominate dalla regola | «con la forma ibrida accesa le due spunte restano visibili», n=7 (7 tipi su 9), e per il Beastkin «la spunta «Forma animale» resta visibile - la spunta è sparita» |
| A18 | tolto il salto di `werecreature-dedication` in `listFeatDailyPicks` (torna il menù) | «una sola scelta, un solo comando», n=54 (9 tipi × 3 stati × 2 forme); Beastkin «la forma animale ha un comando solo - ottenuto 2» |
| C11 (difetto aperto) | **al contrario:** `instanceId` aggiunto in `handleStowShield` / `handleStowArmor` | le due voci diventano **risolte** e il giro è rosso: l'attesa distingue |
| C23 (difetto aperto) | **al contrario:** `focus({ preventScroll: true })` in `closeField` | `gm-scorrimento` 3 su 3; la voce è **risolta** e il giro è rosso |
| C10 (difetto aperto) | nessuna correzione vera provata. Col menù di A18 la forma ibrida ha due comandi e l'attesa diventa verde | prova solo che il conteggio vede un secondo comando, **non** che una correzione giusta la renda verde |

**Un dato utile:** con il solo `buyDefenseCopy` rotto il percorso resta **verde**. «Aggiungi gratis» è protetto due volte (anche `equipShieldFromInventory` salva la voce di chi esce): non è un buco del controllo.

Le prove C11, C23 e C10 mostrano anche il cricchetto esatto: 4 rilievi risolti, uscita 1.

## File e comportamento
| File | Cosa cambia |
|---|---|
| `scripts/qa/flussi/inventario.mjs` | nuovo percorso `inventario-stati` (8 passi, 66 attese); il percorso `inventario` resta com'era (35 attese) |
| `scripts/qa/flussi/mutaforma.mjs` | nuovo percorso `mutaforma-tipi` (9 attese) |
| `scripts/qa/flussi/gm-scorrimento.mjs` | nuovo (3 attese, solo 375) |
| `scripts/qa/flussi/indice.mjs`, `scripts/qa/flussi.mjs`, `scripts/qa/flussi/elenco.mjs` | indice; cricchetto esatto con i casi per modo |
| `docs/audit/flussi-noti.json` | 7 voci nuove; gravità nella nota |
| `scripts/obsidian/fonti.mjs`, `src/audit/obsidianEsporta.audit.test.ts` | **fuori dall'area del K14 ma necessari** (vedi «Due modifiche oltre il brief»): zone dei tre percorsi, casi per modo, due righe di numeri |
| `docs/QA-PLAYBOOK.md`, `docs/report/audit-k14-flussi.md` | percorsi nuovi, `AUDIT_FULL=1`, cricchetto; correzione sulle armature |

**Gravità:** quelle delle voci nuove («bassa» per QA #310, C11 e C10, «media» per il Beastkin senza Dedizione) sono **proposte mie** (`obsidian:esporta` le legge dalla nota). C10 e C11 vengono dalla Coda di HANDOFF, che non la indica.

## Comandi eseguiti (con risultato)
| Comando | Risultato |
|---|---|
| `qa:flussi` intero, modo normale (**codice finale**) | uscita 0, 16 percorsi per larghezza, 0 interrotti, 740 s (758 s con `npm run`), elenco identico |
| `AUDIT_FULL=1 qa:flussi` intero (**codice finale**) | uscita 0, 17 percorsi per larghezza, 0 interrotti, 882 s (902 s), elenco identico; dopo i due giri nessun file del comando o dell'elenco è cambiato |
| `vitest run --config vitest.audit.config.ts src/audit/obsidianEsporta.audit.test.ts` | 41 test verdi |
| `check:delegato -- --base origin/lavoro/migliorie-6 --allow "scripts/qa/**,scripts/obsidian/fonti.mjs,src/audit/obsidianEsporta.audit.test.ts,docs/**"` (senza `--audit`) | VERDE: 12 file nell'area, `tsc -b` 0 errori, eslint 0 su 1 file, fixture QA verdi |
| `test:guardie` | **esito: verde**, 261 s (63 + 10 + 1 file; 3694 + 132 + 2 test, 11 saltati) |

**Dopo il ricontrollo di #355** (1 bassa: conversione di `n` con `--aggiorna`; due note: la riga a 375 nell'esportazione e uno spazio in `mutaforma.mjs`):
| Comando | Risultato |
|---|---|
| elenco **finto** (`n` numerico sulle due voci di `mutaforma-tipi`, `{normale, completa}` sulla voce di `gm`), prima della correzione: `--solo mutaforma-tipi,gm --aggiorna` | uscita **2** (riprodotto) |
| lo stesso dopo la correzione | uscita **0**, «convertito… in 3 voci»; `mutaforma-tipi` scritto `{"normale":1,"completa":1}`, `gm` `1`; **l'elenco è identico a quello committato** |
| elenco finto, senza `--aggiorna` e con `--abbassa` | uscita 2, «lancia con --aggiorna»; file non toccato |
| scenari senza browser di `elenco.mjs` (scratchpad) | 13 su 13, compresi i due versi e le forme che non si convertono |
| test dell'esportazione | rosso 1 su 41 prima («375 px · solo nel giro completo»), poi 41 su 41 |
| `check:delegato`, stessa `--allow` | VERDE: 12 file, `tsc -b` 0 errori, eslint 0 |

I due giri interi di `qa:flussi` e `test:guardie` sono **precedenti** a quest'ultima correzione e non li ho rilanciati: tocca solo ciò che succede con un `n` nella forma sbagliata, il testo di una riga dell'esportazione e uno spazio.

La CI non è partita e non l'ho lanciata. I comandi della prima tabella girano sul codice precedente a quest'ultima correzione. Le prove di rosso delle righe (tabella sopra) sono precedenti alla revisione, che non ha toccato le attese dei percorsi; la prova sui casi per modo è successiva.

**Una svista:** in una prova con dati finti ho letto il conto dei processi (2, di un'altra sessione) nella stessa riga del lancio e il percorso ha girato per circa 90 s insieme a quelli.

## Checklist
| # | Riga | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | n.a.: nessuna correzione all'app. Ogni controllo nuovo è stato visto rosso (tabella delle prove), tranne la parte non coperta di A2 |
| 2 | Stringhe in entrambe le lingue | n.a. |
| 3 | Nomi inglesi nell'interfaccia italiana | n.a. |
| 4 | Slug e `_id` | n.a. per l'app; nei percorsi gli oggetti si riconoscono per `_id`, il retaggio Beastkin pure |
| 5 | Livello | n.a. |
| 6 | Righe inerti nel pannello situazionale | n.a.; «un solo comando» controlla proprio i doppioni per la forma |
| 7 | Dati calcolati non salvati nell'inventario | n.a. |
| 8 | Desktop e mobile | sì in parte: `inventario-stati` a 375 solo con `AUDIT_FULL=1` (visto verde); `mutaforma-tipi` solo a 1440; `gm-scorrimento` solo a 375 |
| 9 | Doppia applicazione | n.a. |
| 10 | Il report dice quello che fa il codice | sì: numeri presi dai riassunti dei giri; il giro intero in modo normale è calcolato e lo dico |
| 11 | Regola dal manuale | C10: description della Dedizione del Mutaforma e *Howl of the Wild*, «Special» |
| 12 | Advisor | sì: prima di cominciare e a lavoro committato |
| 13 | Estensione ad altri oggetti | sì per le forme: nove tipi (con `AUDIT_FULL=1`). Inventario: Scudo d'Acciaio e di Legno, Armatura di Cuoio e Borchiato, Brocchiere di Luce Solida base |
| 14 | Test di tutta l'area | n.a. per `src/`; `test:guardie` e il test dell'esportazione verdi |
| 15 | Tutte le strade dello stesso dato | per lo slot: catalogo (gratis, Compra), «Togli», «Riponi», «Scambia», barriera. Non provate: vendita, oggetti concessi, scudi dati a un compagno |
| 16 | Collisioni e doppioni | sì: ogni percorso nuovo ha un nome proprio; solo `flussi-noti.json` tra gli elenchi generati |

## Test visti rossi prima del fix
`src/audit/obsidianEsporta.audit.test.ts`, contro l'esportazione di prima della correzione (4 rossi su 41):
- › K14: unisce larghezze e attese dello stesso passo; la gravità si legge dalla nota (le righe dei numeri);
- › K14: casi diversi fra i due modi: la nota conta il giro completo e la riga dice quelli del normale;
- › K14: una voce registrata solo nel giro normale conta quel numero, con un avviso;
- › K14: senza l'elenco dei percorsi solo completi non si indovina; casi vuoti o con altre chiavi fermano tutto.

Le prove di rosso dei percorsi nel browser sono nelle tabelle sopra.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- GM a 375 con tastiera (o tastiera del telefono con Esc): riquadro PF aperto, scorrere finché la barra esce dallo schermo, Esc: la pagina non dovrebbe tornare in cima. Visto solo in Chromium automatico.
- Beastkin con la Dedizione del Mutaforma: oggi una sola spunta «Forma ibrida».
- Beastkin **senza** Dedizione (Umano, retaggio Beastkin): nel pannello nessuna spunta di forma e fra le armi niente «Fauci».

## Non verificato
- **Due copie senza copia fissata** (parte di A2): non producibili nel browser.
- **Attese mai viste rosse:** «la barriera non diventa un oggetto» (con le rotture provate la barriera non è mai diventata un oggetto) e «Compra» di un'armatura già indossata che aggiunge una copia. Vale anche per le attese di contorno (monete invariate, slot svuotato): le prove riguardano le attese elencate nella tabella.
- **C10:** l'attesa «due comandi» è la mia traduzione di «forme separate»; nessuna correzione vera provata, quindi non so se una correzione ragionevole la renderebbe verde (se userà un comando fatto diversamente da spunta o tendina, il conteggio va adattato). Non controllo quali Colpi e Velocità dà ciascuna delle due forme ibride.
- **A22 e A18** si guardano solo nel pannello situazionale, a 1440. Le loro prove di rosso sono state fatte con i nove tipi (oggi il modo completo). Quella di A22 è ripetuta in modo normale dalla prova sui casi per modo (il lupo: 1 caso); quella di A18 con tre tipi non l'ho rifatta.
- Barriera di Luce Solida: solo la versione base, e non «Togli» / «Riponi» a barriera alzata.
- L'esportazione vera verso il vault (`obsidian:esporta`) non l'ho lanciata: scrive fuori dal repo. La coprono i suoi test.
- `qa:lingua-layout` non rilanciato (non l'ho toccato).

## Candidato hook
- `Edit` con `new_string` vuoto su una riga intera → la riga seguente si attacca alla precedente (successo togliendo l'import temporaneo di una prova di rosso; visto subito con `git diff`). Rimedio: includere la riga vicina in `old_string` e `new_string`. La lezione è già in `docs/lezioni/modificare-file.md`.
