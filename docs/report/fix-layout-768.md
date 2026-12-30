# BRIEF U: difetti di layout preesistenti a 768 px

## Esito

Fatto. Branch `claude/fix-layout-768`, creato da `origin/claude/fix-soglia-1024` (poi unito su `lavoro/migliorie-6` con la #669).

`layout.mjs --vp 768 --tutte-classi`: da **35 voci fuori baseline** (23 bersagli piccoli, 12 contrasti, 4 alte) a **0**.
Resta solo l'ellissi di `browse-equip`, già in baseline. Dopo il QA finale ho aggiunto allo stesso branch tre difetti del telefono (KO1, FL5, FL9, sotto).

**Cambia anche a 1440 e 1024:** i colori corretti e il «Chiudi» del Fabbro delle Rune (48×20 → 86×44, come le altre finestre di classe). A 375 cambiano solo i colori.

## Aggiunta dal QA finale: tre difetti del telefono (KO1, FL5, FL9)

| Punto | Causa | Correzione (solo sotto i 768 px) |
|---|---|---|
| KO1: «electricit / y» nella finestra dei dadi di Raggio Cromatico | icona e testo affiancati in colonne da 97-100 px, con `overflow-wrap: anywhere` | Danno / Critico / Triplo: icona sopra il testo, parole mai spezzate; se una parola non entra in un terzo di riga («sanguinamento»), il tasto va a capo e si allarga. Le righe di quella finestra sono alte quanto il contenuto, così un tasto a capo non raddoppia le altre. Stessa regola delle parole intere per i tiri dal testo a due colonne (Esercito Empio: a 320 «sanguinamento» si spezzava) (`components.css`) |
| FL5: doppio scorrimento nel pannello degli impulsi | `.impulse-panel` alto 100% con `overflow-y: auto` dentro la pagina | `height: auto; overflow: visible`: scorre solo la pagina (`impulse-panel.css`) |
| FL9: il tipo del persistente solo nel `title` | nelle celle il tipo è un'icona | celle dei Danni (incantesimi di classe, innati, da oggetto): per il solo persistente la parola accanto all'icona («10 [icona] sanguinamento persistente»). Da 768 px la parola è nascosta alla vista e resta per i lettori di schermo (`DamageFormula` con `persistentWords`, `desktop.css`) |

Verifiche nel browser, IT ed EN: Raggio Cromatico a 375, 320, 768 e 1440, con i testi veri e con le parole più lunghe scritte nei tasti («contundente», «sanguinamento persistente», «bludgeoning»); Esercito Empio a 375, 360 e 320 con i testi veri: nessuna parola spezzata, nessuna sporgenza. Impulsi (`G-cineta`): a 375 l'unico scorrimento è `.mobile-sheet-content` e l'ultima riga si raggiunge, anche sopra l'avviso di archiviazione piena (simulato: spazio di 320 px, una volta sola); a 1440 il pannello scorre da solo come prima. Celle (Sangue Fiorente, Infusione di Sangue): parola visibile a 375, invariate a 1440.

**Da sapere (conflitto con una richiesta precedente, QA n271 «Danno / Critico / Triplo in una riga, righe della stessa altezza»):** sotto i 768 px una terna con una parola troppo lunga passa a 2 + 1, e le righe di quella finestra sono alte quanto il contenuto. Coi testi veri di Raggio Cromatico a 375 restano tre per riga. Da 768 in su non cambia nulla.

**Tasti «Danno persistente» dei Colpi** (`PersistentStrikeButtons`, carta dell'arma e finestra dei dadi; aggiunti su richiesta del coordinatore): stesso trattamento. Sotto i 768 il tasto è testo che scorre: come riga flex ogni pezzo diventava una colonna e in italiano «persistente» si spezzava («persisten/te», difetto di prima). Prova con un barbaro Furia di Sangue in Ira, IT ed EN: a 375 e 320 la parola si vede e nessuna parola è spezzata; a 1440 misure identiche a prima. I tasti «Danno ad area» (splash) non sono persistenti e restano con la sola icona.

Il test `PersistentStrikeButtons.icone` («la parola non è nel testo visibile») è stato adeguato: la parola ora sta nel markup, nascosta alla vista da 768 in su, e il test la considera non visibile.

Deciso dal coordinatore: la terna che passa a 2 + 1 sotto i 768 va bene.

## Segnalazione (punto 4 del brief)

- **I 12 contrasti non sono difetti del 768:** si vedono identici a 1440, 1024 e 375 (36 voci nel giro «prima» a quelle larghezze). Sono colori sbagliati, indipendenti dalla larghezza: corretti ovunque (confermato dal coordinatore). Erano fuori baseline anche lì.
- **«Chiudi» del Fabbro delle Rune:** 48×20 anche a 1440 e 1024 (non a 375). Corretto ovunque tranne dove era già giusto.
- **Altri bersagli:** a 1024 e 1440 hanno le stesse misure, ma lì il controllo non li guarda (viewport senza tocco). Le correzioni valgono col dito da 768 px in su, quindi anche su un tablet orizzontale; col mouse non cambia nulla.

## Voce per voce

| Voci | Cos'era | Cosa ho fatto |
|---|---|---|
| 4 alte: Chierico `span.badge` (2,1:1), Druido e Psionico linguetta attiva (2,5:1), Magus `p.empty-state-hint` (2,9:1) | difetti veri | Chierico: testo scuro (`--desktop-bg`) sul distintivo oro, anche in `.domain-badge` (stessa coppia, linguetta Domini). Druido: token nuovo `--desktop-accent-green-strong`. Psionico: `--desktop-accent-blue-strong`. Magus: tolta l'`opacity: .7` |
| Suggerimenti vuoti di Alchimista, Barbaro, Oracolo, Psionico, Stregone | difetti veri, stessa causa del Magus | tolta l'`opacity: .7` dalla regola globale (`desktop.css`) e dalle tre finestre che la ripetevano. Migliora anche ogni altro `.empty-state-hint` (Guerriero, Monaco, pannelli…) |
| Linguetta attiva di Barbaro (3,1:1) e Inventore (3,6:1) | difetti veri | `--color-primary-400` (bordo rosso invariato); `--desktop-accent-orange-strong` |
| Comandante `p.no-tactics` (3,3:1) | difetto vero | `--color-neutral-600` |
| Barra PF 90×6 (7 voci, una per schermata) | difetto vero: si tocca per gestire i PF | area di 24 px col dito; la barra resta di 6 px nello stesso posto |
| `button.invest-toggle-btn` 90×20 (2 voci) | difetto vero | alto 28 px col dito |
| Inventore, riga «Innovazione guasta» 341×20 | difetto vero | riga alta 28 px col dito |
| Fabbro delle Rune «Chiudi» 48×20 | difetto vero: bottone nudo | classe `class-modal-close`, come le altre finestre di classe |
| Punti Eroe 22×22 (12 voci) | **non è un difetto**: l'area di tocco è 28×28 con `::after` (provata con `elementFromPoint` a 768); il controllo misura solo l'elemento | voce in `scripts/qa/layout-whitelist.json`, solo `@768` |

Conto: 23 bersagli = 12 Punti Eroe + 7 barra PF + 2 Investibile + 1 Inventore + 1 Fabbro delle Rune.

## Liste note e temi

- `docs/audit/layout-baseline.json` e `docs/audit/lingua-layout-noti.json`: nessuna delle voci corrette era in elenco, quindi nulla da togliere (le voci `@360` della baseline sono di altri elementi, non toccati). Se un difetto torna, il controllo lo dà come nuovo e i test falliscono.
- Temi: ce n'è uno solo (scuro); nessun `data-theme` né `prefers-color-scheme` in `src`.

## File e comportamento

- CSS: `desktop.css` (blocco tablet in fondo; `.empty-state-hint`), `design-tokens.css` (un token), `alchemist/barbarian/cleric/commander/druid/inventor/psychic/sorcerer-modal.css`.
- `RunesmithModal.tsx`: solo la classe del «Chiudi».
- Test: `src/styles/tabletTouch.css.test.ts` (nuovo, aggiunto a `scripts/test-guardie.mjs`), `classiCondiviseModali.test.ts` (casi di contrasto e guardia sull'opacità).
- `scripts/qa/layout-whitelist.json`, `docs/CSS-MAPPA.md` (regola per il tocco su tablet).

Altri lettori controllati: `.empty-state-hint` (finestre di classe, `FeatsPanel`, `GearPanel`, `ImpulsePanel`, `WeaponsPanel`, `TacticsPanel`: tolta solo l'opacità, la Monaco aveva già `opacity: 1`); `.hp-bar-container` disegnata solo da `SurvivalHeader` (le regole di stampa di `index.css` non sono toccate: le nuove sono `screen`); `.domain-badge` solo nel Chierico; il token nuovo `--desktop-accent-green-strong` lo usa solo la linguetta del Druido.

## Comandi eseguiti (con risultato)

- `layout.mjs --vp 768 --tutte-classi` prima: 35 nuove. Dopo: 0 nuove.
- `layout.mjs --vp desktop,1024,mobile --solo <schermate toccate>` prima: 36 contrasti. Dopo: 0 nuove in 56 schermate; `classe-fighter@375` «non applicabile» in quel giro, passata nel successivo.
- Dopo il passaggio ai token: Druido, Psionico, Inventore, Comandante, Guerriero a 1440/1024/768/375: 0 nuove; Druido rifatto dopo il riavvio del server (serviva ancora i token vecchi): 0 nuove, verde visibile nello scatto.
- `npx vitest run src/components/desktop/classiCondiviseModali.test.ts src/styles`: 25 file, 212 test verdi. Test dei componenti che citano gli elementi toccati (ActiveFeats, ArchetypeModals.it, ClassModalsCr13Texts, GearPanelGranted, finestra del Fabbro delle Rune): 55 verdi; `touchTargets` e `keyboardControls` verdi.
- Scatti a 768 di Chierico, Druido, Psionico, Inventore, Barbaro, Comandante, Magus, Fabbro delle Rune e testata prima/dopo: guardati, puliti.
- Barra PF a 768 col dito, PF 29/58 con 12 temporanei: riempimenti identici a prima a riposo e in hover (stesse coordinate, angoli vivi); un tocco 10 px sopra la barra apre la gestione dei PF.
- `check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (`tsc -b` 0 errori, eslint 0, fixture e test dei file cambiati verdi).
- `npm run test:guardie` (col via del coordinatore, audit compresi) sulla punta `49e290400`: VERDE in 538 s (principale 86 file, 4775 test, 30 saltati; audit 12 file, 160 test; isolati 3 file, 14 test); albero pulito dopo la corsa.

## Checklist

1. Test rosso prima del fix: sì (12 casi).
2. Stringhe in entrambe le lingue: n.a., nessun testo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, 1440 e 375 rilanciati. La scheda del telefono non usa le regole del tablet; quelle del QA finale valgono solo sul telefono.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, controllato col diff.
11. Regola dal manuale: n.a.
12. Advisor: vedi sotto.
13. Estensione ad altri oggetti: `.domain-badge` (stessa coppia bianco/oro, vista solo con domini scelti: coperta dal test, non da scatto) e gli altri `.empty-state-hint` (solo più leggibili).
14. Test di tutta l'area: sì, cercati con grep gli elementi toccati.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

- `src/styles/tabletTouch.css.test.ts` › «%s è alto almeno 24 px» (Investibile, Inventore) e «barra dei PF».
- `src/components/desktop/classiCondiviseModali.test.ts` › linguette attive di Druido, Psionico, Inventore, Barbaro; distintivi del Chierico; `no-tactics`; «nessun CSS sbiadisce il suggerimento degli stati vuoti».
- «ogni finestra di classe dà al «Chiudi» la forma comune»: nato dopo la correzione, mai visto rosso (il difetto era visto da `layout.mjs`).
- QA finale: `src/styles/telefonoDadiImpulsi.css.test.ts` (4 casi, nuovo) e `DamageFormula.dom.test.tsx` › «celle dei danni (it/en)» (2 casi). L'asserzione su `grid-auto-rows: auto` è nata con la sua correzione (difetto visto in uno scatto a 320), mai vista rossa.
- Tasti dei Colpi: `PersistentStrikeButtons.icone.test.tsx` (3 casi) e il caso «scorrono come testo» di `telefonoDadiImpulsi.css.test.ts`.
- Comandi (aggiunta): 83 file di test che citano gli elementi toccati: 2121 verdi, 3 saltati.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Barra PF e «Investibile» in `desktop.css` (governa testata e inventario); riga dell'Inventore e colori di finestra nei rispettivi `*-modal.css`; nessun `!important`, nessuno stile in linea.
- Elementi toccati: testata della scheda, «Investibile», finestre di classe.
- «Prima» = stessa app senza le regole tablet (tolte via CSSOM) e senza la classe nuova sul «Chiudi». I colori non cambiano le misure.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo | 768 prima | 768 dopo |
|---|---|---|---|---|---|---|
| .desktop-topbar | 1440×48 | 1440×48 | assente | assente | 768×108 | 768×108 |
| .survival-hp | 90×30 | 90×30 | assente | assente | 90×30 | 90×30 |
| .survival-hp .hp-bar-container | 90×6 | 90×6 | assente | assente | 90×6 | 90×24 (6 visibili) |
| .survival-hp .hp-bar-fill | 90×6 | 90×6 | assente | assente | 90×6 | 90×6, stessa posizione |
| .invest-toggle-btn | 90×20 | 90×20 | 120×44 | 120×44 | 90×20 | 90×28 |
| .unstable-display label (Inventore) | 341×20 | 341×20 | 294×44 | 294×44 | 341×20 | 426×28 |
| «Chiudi» del Fabbro delle Rune | 48×20 | 86×44 | 351×44 | 351×44 | 48×20 | 86×44 |
| .cleric-tab .badge | 82×19 | 82×19 | 82×19 | 82×19 | 82×19 | 82×19 |

QA finale (768 non rimisurato per le celle e gli impulsi: le regole nuove valgono solo sotto i 768):

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| tasto di una terna (Raggio Cromatico) | 247×50 | 247×50 | 100×66, parola spezzata a 97 | 100×66, intera |
| .impulse-panel (contenuto in riquadro) | 1333 in 382 | 1333 in 382 | 2340 in 656 | 2340 in 2340 |
| .spell-row-damage «10 … sanguinamento» IT | 130×15 | 130×15 | 159×28 | 159×43 |
| .spell-row-damage «10 persistent bleed» EN | 130×15 | 130×15 | 132×28 | 132×28 |
| tasto persistente di un Colpo, carta, IT | 331×24 | 331×24 | 325×58, parole spezzate | 325×82, intere |
| stesso tasto nella finestra dei dadi, IT | 331×24 | 331×24 | 315×44, parole spezzate | 315×44, intere |
| stesso tasto, carta, EN | 214×24 | 214×24 | 325×44 | 325×58 |

## Da ricontrollare nel browser

Servono un tablet o l'emulazione del tocco a 768×1024.

- `A-guerriero-rune-incorporate-L5`, 768 touch, IT: toccare poco sopra la barra verde dei PF. Atteso: si apre la gestione dei PF; la testata è identica a prima.
- Stessa scheda, gestione PF → 29 di danno: barra riempita a metà, spessa 6 px come a 1440, senza sbavature sopra o sotto.
- Stessa scheda, Equipaggiamento: «Investibile» alto 28 px, la riga dell'oggetto non si spezza.
- Finestre di classe (non c'è una fixture per Druido, Psionico, Inventore: il kit cambia classe al Guerriero): `node scripts/qa/scatti.mjs` o `layout.mjs --vp 768 --solo classe-druid,classe-psychic,classe-inventor,classe-cleric` con il dev server in `QA_PORT`. Atteso: 0 voci nuove; negli scatti linguetta attiva verde, blu, arancione scuro con testo bianco; distintivo «(Guarigione)» scuro su oro.

QA finale, 375 (telefono), IT ed EN:

- `TG2-tiri-dal-testo-L14`, Incantesimi → Focalizzazione → azioni di Raggio Cromatico: nessun tasto con una parola a metà.
- `G-cineta-scudi-frantumati-L12`, Attacco: scorrendo la pagina si arriva all'ultimo impulso senza un secondo scorrimento.
- Cineta o Negromante con Sangue Fiorente (`77Zvk75oywQ7MBVV` negli incantesimi di focalizzazione di TG2): la cella Danni dice «10 sanguinamento persistente»; a 1440 «10 [icona] persistente» come prima.

## Non verificato

- Un telefono vero.
- Un tablet vero; Firefox.
- Le linguette interne delle finestre diverse da «Panoramica» (il controllo apre solo quella): possono avere altri contrasti bassi.
- Pagine del GM a 768.
- Suite completa, test isolati, audit, build: del coordinatore.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: dev server già avviato che serve i vecchi `design-tokens.css` inclusi in `index.css` (lezione già scritta sul CSS vecchio di Vite) → riavviare il server dopo aver toccato i token, prima di misurare o fare scatti.
- Candidato strumento: il controllo del contrasto passa anche quando una variabile CSS non esiste (il fondo sparisce e resta quello scuro) → un test che ogni `var(--x)` senza ripiego usata in `src/styles` sia definita (oggi `--desktop-text-primary` e `--desktop-panel-bg` non esistono).
- Candidato strumento: `layout.mjs` guarda i bersagli solo a 768 e 375 → un viewport touch a 1024×768 vedrebbe il tablet orizzontale.

## Advisor

Una consultazione, a lavoro quasi chiuso: ha fatto cambiare la barra dei PF (bordi trasparenti invece del padding, per non
arrotondare i singoli riempimenti; origine dell'hover sulla barra), chiesto la prova con PF temporanei, la riga «Altri
lettori», l'avviso sul «Chiudi» che cambia a 1440 e il test nuovo fra le guardie.

Nell'aggiunta del QA finale: ha visto che la prova in italiano non aveva aperto Esercito Empio; aprendolo col nome esatto è
emerso «sanguinamento» spezzato a 320 nei tasti a due colonne, poi corretto.
