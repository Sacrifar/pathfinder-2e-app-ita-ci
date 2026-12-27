# Variabili CSS usate e mai definite

## Esito

Fatto. Branch `claude/fix-css-var-mancanti`, da `origin/lavoro/migliorie-6` dopo la #673.

- **316 usi corretti:** 245 senza ripiego (la dichiarazione era annullata: si vedeva sbagliato) e 71 col ripiego (si vedeva il ripiego).
- Resta un solo nome non scritto nel CSS, `--storage-notice-h` (2 usi con ripiego): lo imposta l'app in esecuzione e un test fissa quella riga.
- **Guardia nuova** `src/styles/variabiliCss.test.ts`, fra le guardie: fallisce se un `var()` senza ripiego, in un CSS o in uno stile in linea, punta a un nome mai definito.

## Cosa si vede di diverso

Prima queste dichiarazioni erano annullate (testo ereditato, fondo trasparente, bordo del colore del testo o assente): correggendole compaiono cose che nell'app non si erano mai viste.

| Nome mancante | Usi | Ora | Effetto |
|---|---|---|---|
| `--desktop-text-primary` | 114 | `--desktop-text` | titoli e valori bianchi invece del colore ereditato |
| `--desktop-panel-bg` | 77 | `--desktop-bg-tertiary` | i riquadri delle finestre di Alchimista, Barbaro, Campione, Chierico, Guerriero, Oracolo, Ladro, Stregone e Mago hanno un fondo (era trasparente) |
| `--desktop-accent-purple` | 32 | **token nuovo** `#9b59b6`; per il testo `--desktop-accent-purple-light` `#c39bd3` | distintivi, linguetta attiva dello Stregone, barre e bordi viola ora si vedono; il tasto «investito» dell'inventario è pieno viola con testo bianco |
| `--desktop-bg-primary` | 6 | `--desktop-bg` | fondo scuro nel contenuto dei contenitori dell'inventario e nella riga dei comandi degli incantesimi (qui identico a prima) |
| `--desktop-accent` | 7 | `--desktop-accent-blue` | titoletti blu (incantesimo di retaggio, segno zodiacale, «tramite Intrattenere»); bordo blu al passaggio sulle carte `.spell-card` e `.feat-card`, anche nelle finestre di classe che le usano (prima bianco) |
| `--desktop-bg-hover` | 3 | `--desktop-card-hover` | nessun effetto visibile misurato (sul bonus d'attacco vince un'altra regola) |
| `--font-mono` | 1 | `--font-family-mono` | il bonus d'attacco delle armi è in carattere a spaziatura fissa (72 → 69 px) |
| `--desktop-accent-yellow` | 1 | `--desktop-accent-gold` | il fulmine di «Agile» è dorato (era bianco) |
| `--desktop-accent-orange-dark`, `--desktop-text-dim`, `--accent-dim`, `--border-color` | 4 | `-orange-strong`, `-text-muted`, `color-mix` di `--accent`, `--border-primary` | passaggio sull'avviso di investitura, ranghi vuoti, runa di proprietà scelta, bordo della scelta della divinità |

Hanno ora un bordo che prima non c'era (3-4 px di spazio in meno dentro il riquadro): `.field-benefit` (Alchimista), `.aura-base` e `.aura-card` (Campione).

**Usi col ripiego.** Dove un token vale quanto il ripiego, o non ce n'è uno adatto (valore scritto), nulla cambia. Cambiano di poco, perché ho preso il token del tema con lo stesso significato:

- testo smorzato `#888` / `#a3a3a3` → `--desktop-text-muted` (`#9a9a9a`);
- oro `#c9a227` / `#d49a37` → `--desktop-accent-gold` (`#D4AF37`);
- rossi di errore `#c0392b`, `#dc2626`, `#e5484d` → `--color-error` (più leggibili);
- avvisi `#d97706`, `#e0a030` → `--color-warning`.

## Una regola che sconfinava: circoscritta

`.ability-value { color: var(--desktop-accent) }`, scritta per il segno zodiacale, non era circoscritta: riattivata, tingeva di blu i **punteggi di caratteristica in testata**. Ora il colore vale solo in `:where(.zodiac-sign-card) .ability-value` (testata ricontrollata: bianca).

Per cercare altri casi ho ripassato le 239 regole della base che usavano un nome mancante senza ripiego: le altre hanno almeno una classe di un solo componente (o classi che nessun componente disegna), salvo quelle comuni volute (righe degli incantesimi, bonus d'attacco, rune di proprietà) e `.spell-card` / `.feat-card` della tabella.

## Come ho scelto il fondo dei riquadri

`--desktop-bg-tertiary` è il fondo che usano le altre finestre (Esemplare, Riposo, Animista, Comandante…). Controllate le regole `:hover` e `.selected` degli stessi elementi: usano tinte diverse, nessuna diventa uguale al riposo.

## Comandi eseguiti (con risultato)

- Browser (Playwright, 1440 e 375, italiano): ogni linguetta delle 9 finestre di classe e le schede Incantesimi, Equipaggiamento, Armi, Difesa, Talenti, prima e dopo: 88 schermate, 4273 testi misurati. **Nessun contrasto basso nuovo** e nessuno sparito.
- Nomi irrisolti nei fogli caricati: prima 16, dopo 6, tutti definiti sul proprio contenitore (`--threat-*`, `--gm-*`, `--mobile-prof-color`, `--ally-color`).
- Finestra dell'Alchimista con un campo di ricerca scelto: rifatta dopo la correzione (12 schermate).
- `npx vitest run` sui test degli stili e dei componenti toccati: 114 file, 1162 test verdi.
- `check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (`tsc -b` 0 errori, eslint 0, fixture e 17 file di test verdi; gli avvisi sugli `style={{` sono righe già in linea, cambiato solo il colore).
- `test:guardie` (senza `--skip-audit`) su `af59ce259`: tutto verde in 471 s.
- Dopo la revisione (F1 e contrasti, sotto): browser a 1440 e 375, ogni testo corretto misurato con opacità compresa, tutti ≥ 4,5:1; test degli stili e `check:delegato` rifatti. Le guardie complete non sono state rilanciate (indicazione del coordinatore).

## Contrasti corretti dopo la revisione (F1 e difetti di prima)

| Testo | Prima | Dopo | Come |
|---|---|---|---|
| «Rara» nella scelta delle lingue (F1) | ≈3,7 | 7,42 | `--desktop-accent-purple-light` |
| `.elixir-level` (Alchimista) | 2,78 | 5,09 | fondo `--desktop-accent-green-strong` |
| `.stat-value` rosso (Barbaro) | 2,49 | 5,08 | `--color-primary-400` |
| «Nuovo turno» e «+1» spenti (Guerriero) | ≤ 2,64 | 4,99 (accesi 14,05) | colori propri per i due stati, senza l'opacità a metà |
| `.spell-level-badge` (Stregone) | 2,75 | 4,97 | fondo `--desktop-accent-blue-strong` |
| `.feat-badge.missing` (Stregone) | 2,48 | 5,03 | `--color-primary-400` |
| `.feat-status-badge` «No» (Oracolo) | 4,35 | 6,01 | `--color-primary-400` |
| `.thesis-feat-badge` (Mago) | 2,75 | 4,97 | fondo `--desktop-accent-blue-strong` |
| «+ Aggiungi formula» | 3,68 | 4,97 | fondo `--desktop-accent-blue-strong` |

Cambia l'aspetto del tasto spento nel Guerriero: testo grigio pieno invece che sbiadito.

## Checklist

1. Test rosso prima del fix: sì per le variabili (la guardia elencava quelle mancanti sulla base). Le nove correzioni di contrasto non hanno un test automatico: sono solo misurate nel browser.
2. Stringhe in entrambe le lingue: n.a., nessun testo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: controllato col diff.
11. Regola dal manuale: n.a.
12. Advisor: due consultazioni. Prima delle modifiche: stato «prima» fotografato, token viola separato per il testo, stili in linea nella guardia. Prima della PR: ricerca delle regole che sconfinano, da cui `.ability-value`.
13. Estensione ad altri oggetti: scansione di tutto `src`, non solo dei due nomi citati.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: CSS e stili in linea nei `.tsx`.
16. Collisioni e doppioni: i due token nuovi non esistevano.

## Test visti rossi prima del fix

- `src/styles/variabiliCss.test.ts` › «ogni var() senza ripiego punta a una variabile definita».

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Aggiunta una riga sui nomi dei token.
- Nessun `!important`. Due selettori nuovi, per le correzioni di contrasto: `:where(.fighter-modal-content) .feature-card button:not([class])` e lo stesso con `:disabled`; il resto cambia solo colori.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .spell-row | 932×42 | 932×42 | 351×70 | 351×70 |
| .spell-actions-row | 932×58, trasparente | 932×58, `#0d0d0d` | 351×69 | 351×69 |
| .container-contents | trasparente | `#0d0d0d` | trasparente | `#0d0d0d` |
| .attack-bonus-value | 72×21 | 69×21 | 72×21 | 69×21 |
| .attack-btn | 34×28 | 34×28 | 44×44 | 44×44 |
| .feats-panel .feat-item | 900×37 | 900×37 | 351×44 | 351×44 |

## Da ricontrollare nel browser

Non aperti in questo giro (la guardia e la scansione coprono i nomi, non l'aspetto):

- Rune di proprietà: la runa scelta ha un fondo rosso scuro.
- Scelta della divinità: il menu dei gruppi ha il bordo.
- Segno zodiacale e incantesimo di retaggio: bordo blu al passaggio, titoletti blu.
- Conoscenze Profonde e Poliedrico Esoterico: l'elenco degli incantesimi ha fondo scuro.
- Incantesimo potenziato: distintivo viola con testo bianco.
- Posizioni del Guerriero con talenti di posizione: le carte hanno il fondo; al passaggio la tinta blu resta.
- Mago con scuola o tesi scelta, Oracolo con un mistero (rivelazione sbloccata, tacca della maledizione attiva): non aperti nel browser. Nel CSS ognuno di questi stati ha un bordo colorato (oro, arancio, rosso) oltre alla tinta, che ora sta sul fondo della finestra ed è più scura del grigio a riposo: guardare che la scelta si riconosca.
- Colori cambiati di poco (usi col ripiego), non aperti: Pacchetto personalizzato, messaggi dell'avatar, errori dei pannelli di Psiche, avviso del compagno senza definizione, iniziativa «tocca a me» sul telefono.

## Non verificato

- Un telefono o un tablet veri; Firefox; inglese (nessun testo cambia).
- La guardia controlla che il nome sia definito, non che lo sia in un contenitore che copre l'uso.
- Suite completa, test isolati, audit, build: del coordinatore.
- I rossi `--color-error` introdotti da questa PR, quando stanno su `#252525`, non sono misurati: dal calcolo a mano possono restare appena sotto 4,5:1 (meglio dei colori di prima).

## Difetti visti e non toccati (di prima)

Contrasti bassi che non erano nell'elenco, non corretti:

- Visto a schermo: il filtro attivo «Tutti» della scelta delle lingue (bianco su blu chiaro).
- Dalla sola lettura del CSS, non visti a schermo (stati che le schede di prova non hanno, o regole forse superate da quelle comuni): testo bianco su blu, verde o arancio in `.alchemist-tab .active-badge`, `.quantity-btn`, `.poison-level`, `.mutagen-status` e `.feat-badge` (Alchimista); `.champion-tab .badge`, `.cause-alignment`, `.reaction-badge` (Campione); `.fighter-tab .badge`, `.stance-badge`, `.group-badge` (Guerriero); `.oracle-tab .badge`, `.mystery-source` (Oracolo); le due `.feat-badge` del Mago.
- Fuori dalle nove finestre la stessa scansione conta altre 52 regole in altri fogli di stile.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: il confronto «prima/dopo» dei contrasti su ogni linguetta delle finestre di classe (`layout.mjs` apre solo «Panoramica»).
