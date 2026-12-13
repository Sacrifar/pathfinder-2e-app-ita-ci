# Avvisi in basso che coprivano i pulsanti (375 e non solo)

Branch `claude/fix-avviso-375`, base `lavoro/migliorie-6` (f89320fa3). Dentro anche la correzione chiesta dal coordinatore all'audit `ruleFields`.

## Criterio

- Un avviso non sta mai sopra un comando fisso (piede di una finestra, barra in basso, barra laterale, pulsante lingua).
- Non si prende mai il tocco di un comando.
- Le righe che scorrono si possono sempre far scorrere via da sotto l'avviso.
- Resta: l'avviso di azione di 3 secondi, sulla scheda **senza** finestre aperte, passa sopra una o due righe che scorrono (il tocco passa sotto).

## Il difetto, misurato prima (fixture Q19b-investigatore-L9, selettore dei talenti)

Tre avvisi, non uno:

| Avviso | Larghezza | Riquadro | Pulsanti coperti (parte coperta) | Quanto dura | Tocco |
| --- | --- | --- | --- | --- | --- |
| «Livello 9: N scelte da fare» | 375×812 | 188×60 in basso al centro | IT: Annulla 22%, Svuota 91%, Seleziona 32%. EN: Cancel 28%, Clear 91%, Select 25% | ~3,0 s dal cambio di livello (il selettore si apre in 0,13-0,43 s) | passa |
| «Livello 9: N scelte da fare» | 1440 | 200×39 | nessuno | 3 s | passa |
| Errore di salvataggio | 375 | 343×318 (EN 279) | tutti e tre 88-91% | resta | **bloccato** |
| Errore di salvataggio | 1440 | 448×232 | solo righe dell'elenco | resta | bloccato |
| Contenuti non caricati / aggiornamento | 375 | 343×94 | tutti e tre 88-91% | resta | **bloccato** |
| Contenuti non caricati / aggiornamento | **1440** | 416×94 | IT: Svuota 56%, Seleziona 67%. EN: Cancel 6%, Clear 67%, Select 67% | resta | **bloccato** |

## Cosa cambia

- **Avviso di azione** (`action-notice.css`): con una finestra aperta sta in alto, stretto abbastanza da lasciare libera la ×.
- **Avvisi fissi** (`bottom-notices.css`, nuovo):
  - le finestre finiscono sopra l'avviso (margine interno dello sfondo, che copre ancora tutto lo schermo);
  - con una finestra aperta l'errore di salvataggio si accorcia e scorre dentro di sé, così alla finestra restano circa 24rem; chiusa la finestra torna intero. Su schermi molto bassi il pannello della finestra scorre tutto, e il piede resta raggiungibile;
  - sul telefono gli avvisi stanno sopra la barra in basso (scheda e GM); sotto 896 px, se ci sono tutti e due, sono impilati;
  - spazio in fondo ai pannelli che scorrono, al menu principale e alle pagine intere;
  - da 768 px il piede della barra laterale (accesso, lingua) sale sopra l'errore di salvataggio;
  - sulla home sotto 1024 px il pulsante lingua entra nel flusso della pagina.
- `noticeClearance.ts` scrive anche l'altezza dell'avviso di aggiornamento (`--pwa-notice-h`).
- `docs/CSS-MAPPA.md`: una riga sulla regola, per chi aggiunge finestre o barre.

## Misure CSS

Letto `docs/CSS-MAPPA.md` prima delle modifiche.

Prima: tabella qui sopra. Dopo: nessun comando coperto. Altezza che resta al selettore dei talenti (IT / EN):

| Avvisi su | 375×812 | 375×667 |
| --- | --- | --- |
| nessuno fisso (azione in alto) | 812 / 812 | 667 / 667 |
| errore di salvataggio | 469 / 509 | 324 / 364 |
| errore ridotto | 742 / 742 | 597 / 597 |
| contenuti non caricati | 694 / 694 | 549 / 549 |
| errore e contenuti | 392 / 407 | 392 / 392 |

A 1440×900 (altezza del pannello): 765 senza avvisi fissi, 624 con l'errore, 810 ridotto, 762 con i contenuti, 624 con tutti e due.

Nel caso più stretto (375×667, tutti e due) si vedono intestazione, ricerca, una riga dell'elenco e il piede: il titolo del selettore va su tre righe.

A 375×667 con l'errore aperto i suoi pulsanti («Esporta», «Riprova a salvare») si raggiungono scorrendo l'avviso, oppure chiudendo la finestra.

Un primo giro lasciava 222 px alla finestra: il piede finiva fuori dal pannello, sotto gli avvisi, e la guardia non se ne accorgeva (contava solo i comandi in primo piano). L'ha mostrato lo scatto; ora la guardia controlla che × e pulsanti del piede si tocchino davvero.

## Audit `ruleFields` (chiesto dal coordinatore)

- `GrantItem.allowDuplicate` **non** è letto in tutti i casi: l'unica riga che lo legge dalla regola è in `parseGrantedItems` (le concessioni lette dai talenti; `featSelection.ts` usa il valore già letto). Privilegi di classe, effetti e le altre fonti che non passano di lì lo ignorano.
- Quindi resta in `UNREAD_FIELDS` e in `KNOWN_CASES` (201), con `featChoiceParsing.ts` dichiarato **lettore parziale** in `PARTIAL_READERS`: il file non vale come prova e un caso nuovo resta rosso. Il motivo della riga è aggiornato.
- Esito: `ruleFields.audit.test.ts` e `ruleFieldsLib.audit.test.ts` con 2 fork, 80 test verdi in 35 s.

### Perché i controlli della #687 non l'hanno visto

- `test:guardie` usa un elenco scritto a mano (`GUARDIE_AUDIT` in `scripts/test-guardie.mjs`) e `src/audit/ruleFields.audit.test.ts` non c'è.
- `check:delegato` lancia solo i test vicini ai file cambiati e scarta i `*.audit.test.ts`. Gli audit girano solo con `--audit`, che i delegati non usano in locale.
- Quindi il primo a lanciarlo è stato il controllo completo sullo stato integrato.
- Proposta (non fatta, decide il coordinatore): aggiungere il file a `GUARDIE_AUDIT` (costa circa mezzo minuto).

## Prove

- `scripts/qa/avvisi.mjs` (nuovo, guardia di layout nel browser, serve il dev server): 320 casi su 320 verdi, IT ed EN, a 375×812, 375×667, 768×1024, 1440×900. In console solo l'errore di salvataggio provocato apposta.
- Sonde una tantum, a 375 e 1440, IT ed EN, con l'errore di salvataggio e con i contenuti non caricati: tocco vero su «Annulla» del selettore (la finestra si chiude) e menu principale scorso in fondo (nessun comando coperto). Fatte prima dell'ultima modifica alla guardia, sullo stesso CSS.
- 12 file di test pertinenti: 229 test verdi. ESLint sui file toccati: nessun errore.

## Guardia collegata a `qa:lingua-layout` (dopo la revisione)

La guardia è ora il passo «avvisi» di `npm run qa:lingua-layout` (da sola: `--solo avvisi`), quindi gira prima di ogni deploy. Un caso coperto è una voce `avviso-copre` confrontata con `docs/audit/lingua-layout-noti.json` (oggi nessuna voce nota: attesi 0); una finestra che non si apre rende rosso il giro. Ho scelto `qa:lingua-layout` e non `qa:flussi` perché è un controllo di layout e lì ci sono già elenco noto e larghezze.

Gira sulla build di produzione e non più sul dev server: la sola build di QA espone in `window.__qaAvvisi` le funzioni che alzano gli avvisi.

**Provata** col via del coordinatore (2026-12-11, base unita): `npm run qa:lingua-layout -- --solo avvisi` esce 0 (VERDE), 320 casi, 8 blocchi analizzati, 0 non aperti, 0 voci. Dura 665 s, di cui 38 di build: **aggiunge circa 10 minuti** al giro intero. Non provati: il giro intero (schermate e avvisi nella stessa corsa) e la guardia in questa forma con il difetto presente (rosso visto solo con la versione sul dev server).

## Test visti rossi prima del fix

- `src/styles/bottomNotices.test.ts`: i primi 5 test, rossi senza le regole nuove. Il sesto (errore accorciato, piede raggiungibile) è stato aggiunto con la correzione: il suo rosso è nella guardia del browser (finestra a 222 px, piede sotto gli avvisi), non in vitest.
- `src/utils/noticeClearance.dom.test.tsx`: l'attesa su `--pwa-notice-h`.
- Audit `ruleFields`: 2 test rossi visti dal coordinatore sullo stato integrato (non li ho rilanciati prima della correzione).

I vitest controllano solo il testo del CSS (jsdom non fa il layout): la prova vera è la guardia nel browser.

## Checklist

1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: n.a. (nessuna nuova).
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: sì, 375×812, 375×667, 768×1024, 1440×900, IT ed EN.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a. (solo aspetto).
12. Advisor: consultato prima della chiusura; ha chiesto di guardare lo scatto del caso più stretto, che ha mostrato il piede coperto (corretto).

Col via del coordinatore, sulla base unita (`4a7592481`):

- `check:delegato --base origin/lavoro/migliorie-6`: **verde** (area, residui, misure CSS, sezioni di consegna, `tsc -b` 0 errori, eslint, fixture QA, test dei file cambiati). Due avvisi sugli stili: in `bottom-notices.css` le soglie 895.98 e 1023.98 px non sono quelle standard.
- test:guardie: esito **verde**, senza `--skip-audit`: principale 91 file (5134 test, 30 saltati), audit 12 file (160), isolati 3 file (14), circa 8 minuti e mezzo.
- `ruleFields.audit.test.ts` (non è nell'elenco di `test:guardie`), sullo stesso stato: 25 verdi su 25.

## Limiti

- La guardia apre quattro finestre, tutte `.modal-overlay`. Le finestre interne (Poliedrico Esoterico, testo completo del riassunto GM) stanno dentro una `.modal-overlay` e ne seguono la regola.
- La finestra del codice QR (`.share-qr-overlay`) riceve il margine per gli avvisi fissi ma non sposta in alto l'avviso di azione: ha il solo «Chiudi» al centro e mentre è aperta non si compiono azioni.
- Sulle pagine intere lo spazio in fondo arriva dopo la misura dell'avviso: la guardia aspetta e scorre due volte.

## Non verificato

- I fogli dal basso del GM («+ Creatura», «⋯»): esistono solo dentro una sessione GM, che le sonde non creano.
- Telefono in orizzontale (schermo molto basso): la finestra deve scorrere tutta; non provato.
- Larghezze a ridosso delle soglie 896 e 1024 px.
- La barra laterale ristretta (`--rail`) con l'errore di salvataggio, guardata solo dalla guardia.
- Il pannello dell'iniziativa di sessione (da 768 px) con un avviso fisso.
- La finestra dei dadi con un avviso fisso.
- L'avviso «aggiornamento disponibile» vero: provato quello dei contenuti non caricati, che usa lo stesso riquadro.
- Telefoni veri: solo Chrome con le dimensioni emulate.
- Rimasto di proposito: lo spazio `--action-notice-clearance` in fondo ai dettagli sul telefono, ora forse superfluo.

## Da ricontrollare nel browser

1. 375×812, IT. Scheda di un Investigatore al livello 8, portarla al 9 e aprire subito un posto talento dalla linguetta Creazione. Atteso: «Livello 9: N scelte da fare» in alto; Annulla, Svuota, Seleziona e × liberi e toccabili.
2. 375×812, EN. Come sopra: Cancel, Clear, Select e × liberi.
3. 375×812, linguetta Difesa, «Riposo e recupero degli slot» mentre c'è l'avviso: la × della finestra è libera.
4. 1440×900. Con «Contenuti non caricati» in basso a destra aprire il selettore dei talenti: la finestra finisce sopra l'avviso; Svuota e Seleziona liberi.
5. 375×667. Errore di salvataggio (memoria del browser piena) più selettore: il piede sta sopra l'avviso e dietro la finestra la scheda non è toccabile.
6. 375, scheda senza finestre con un avviso fisso: la barra in basso è libera e scorrendo in fondo l'ultima riga di ogni linguetta esce da sotto l'avviso.
7. 375 e 768, home con l'errore di salvataggio: scorrendo in fondo il pulsante lingua è libero.
8. 1440, Sfoglia e Pannello GM con l'errore di salvataggio: «Accedi con Google» e il cambio lingua in fondo alla barra laterale sono liberi.
