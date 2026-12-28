# Fix QA n262: finestre di Animista, Magus e Monaco

Branch `claude/fix-qa-n262-finestre` da `origin/lavoro/migliorie-6` (`1453c96aa`). Fonte: `qa-n262.md` (KO «W Animista», fuori lista 1, 3, 4) e richiesta del coordinatore di includere gli altri contrasti trovati misurando.

## Esito
Fatto: i quattro punti del brief e gli altri contrasti di Animista e Monaco, misurati nel browser a 1440 e 375.

## File e comportamento
- `src/styles/animist-modal.css`
  - Una sola regola di base per `.practice-card` / `.practice-icon` / `.practice-name`; la riga con icona e nome vale solo per il riquadro della Panoramica (aspetto invariato). Nella linguetta «Pratica» nome, descrizione e invocazioni stanno in colonna.
  - Contatori delle linguette: pastiglia viola scuro, testo bianco (9,9:1).
  - Linguetta attiva, «Selezionate: N / M», spunta della pratica, «Attivo»: sfumatura un po' meno chiara (da 4,21:1 a oltre 5:1).
  - «Primaria» e «Imposta come Primaria»: testo scuro sull'arancio (da 1,78:1).
  - Riquadri chiari che ereditavano il bianco (icone delle apparizioni e dell'incantesimo del vaso, «Abilità di Conoscenza:», insediamento della Guida Eterna): testo viola scuro.
  - «Nessuna apparizione», «Nessuna abilità di Conoscenza», nome dell'incantesimo del vaso, «Attivo» del famiglio, paragrafo introduttivo e icona della Pratica.
  - «Annulla» nel piede (3,15:1): blu `#1f6fb2`, solo in questa finestra (`.detail-modal:has(.animist-modal-content)`, perché il piede sta fuori dal contenitore).
- `src/styles/magus-modal.css`: «Selezionato» su verde `#2e7d32` (5,13:1).
- `src/styles/monk-modal.css`
  - Distintivo del livello / «Richiede il talento»: fondo `#212121` (16,1:1 coi colori scritti, 5,02:1 a schermo sulla carta sbiadita; il QA misurava 2,7:1 senza l'opacità).
  - Tratti delle armi `#555555` (7,46:1); «Attiva» su `#2e7d32`.
  - Linguette non attive e al passaggio del mouse (3,03:1), contatore del Qi.
  - Riquadro della posizione in «Panoramica»: viola più scuro, «Posizione» su velo scuro, etichette bianche (da 1,43:1).
  - Descrizione e «Disattiva posizione» della carta attiva; suggerimenti dello stato vuoto e delle Tecniche Immortali (da 1,89:1).
- `src/components/desktop/classiCondiviseModali.test.ts`: guardia sulla doppia `.practice-card`, sul distintivo del Monaco (con l'opacità) e righe di contrasto per le regole qui sopra. Tetti: animist 91→85 (le due regole di «Annulla» sono fuori contenitore, richiedono `:has` sul modale), magus 86→85, monk 83→81.
- `src/utils/__fixtures__/qaFixturesC.ts` + `scripts/qa/fixtures/Q262-animista-contrasti-L20.json`: Animista L20 con Famiglio Spirituale, Cedere il Controllo e Guida Eterna per le ricette sotto.

`tactics-panel.css`, Comandante e Guerriero non toccati.

## Sotto 4,5:1 di proposito (stati spenti, non toccati)
- Monaco, carte delle posizioni non disponibili, sbiadite al 50%: descrizione 3,54:1, danno 4,14:1. Il distintivo che dice perché è leggibile.
- Monaco, «Nuovo round» disabilitato (1,74:1, stile globale dei `.btn-secondary:disabled` d'archetipo); Animista, «Salva» disabilitato.
- Magus: `.study-level-badge` ha ancora il grigio vecchio ma non compare mai (tutti gli studi sono di 1° livello).

## Da segnalare (fuori da queste finestre, non toccato)
I CSS d'archetipo caricati con la scheda (psichico, spadaccino, taumaturgo) hanno `.btn-secondary` globali: bianco su azzurro `#3498db` (3,15:1) nel piede degli altri dettagli che hanno un pulsante secondario.

## Comandi eseguiti
- `npx vitest run src/components/desktop/classiCondiviseModali.test.ts` (2 fork): 98 verdi.
- `QA_FIXTURES_WRITE=1` e poi `npx vitest run src/utils/qaFixtures.test.ts`: 2370 verdi, 30 saltati.
- `npx eslint src/components/desktop/classiCondiviseModali.test.ts`: pulito.
- Merge di `origin/lavoro/migliorie-6` (`9e3b48381`, con il fix delle tattiche): un conflitto in `classiCondiviseModali.test.ts`, tenuti i test di entrambi; il file dopo il merge: 100 verdi.
- `npm run test:guardie` sullo stato unito: verde (77 + 12 + 2 file; 4539 + 160 + 7 test, 30 saltati).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE, `tsc -b` 0 errori, eslint pulito.

## Test visti rossi prima del fix
Tutti in `classiCondiviseModali.test.ts`:
- «le carte della Pratica hanno una sola regola di base, non in fila»;
- «il distintivo del livello si legge anche sulla carta sbiadita»;
- le righe di contrasto: 5 al primo giro (compreso il paragrafo introduttivo), 24 al secondo.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regole nei tre `*-modal.css` delle finestre; regole nuove con `:where(.x-modal-content)`; le altre sono cambi di colore su selettori esistenti.
- Dev server su 5173 (spento a fine prova), personaggi di prova caricati e poi rimossi. «Prima» della carta Pratica: ricreato iniettando la regola tolta.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| carta Pratica (la prima) | 418×502 | 418×403 | 311×502 | 311×422 |
| … descrizione dentro la carta | 73×179 | 375×45 | 92×179 | 268×45 |
| … invocazioni | 120×443 | 375×239 | 120×443 | 268×258 |
| tutto il resto | solo colori e opacità | invariato | solo colori e opacità | invariato |

Nessuno scorrimento orizzontale in tutte le linguette delle tre finestre alle due larghezze.

## Da ricontrollare nel browser
La finestra di classe si apre: a 1440 dal nome della classe sotto il nome del personaggio («Meccaniche di classe»); a 375 linguetta «Creazione» → «Privilegi e scelte di classe». Tutte le righe a 1440 e 375, in italiano; fixture in `scripts/qa/fixtures`.

| # | Personaggio | Passi | Atteso |
|---|---|---|---|
| 1 | `Q15-animista-forest-heart-L16` | finestra → «Pratica» | quattro carte; nome, descrizione e invocazioni una sotto l'altra, nulla di sovrapposto; icona viola accanto al nome; paragrafo introduttivo grigio chiaro |
| 2 | idem | guardare le linguette; aprire «Apparizioni» e «Talenti» | contatori bianchi su pastiglia viola scuro; linguetta attiva e «Selezionate: 0 / 4» leggibili |
| 3 | idem | «Panoramica» e «Talenti» senza apparizioni legate | «Nessuna apparizione legata…» e «Nessuna abilità di Conoscenza…» grigio scuro su bianco |
| 4 | idem | chiudere; nel piano «Pratica animistica — Scelta» scegliere «Liturgista»; riaprire → «Panoramica» | carta bianca con icona e nome sulla stessa riga |
| 5 | idem | «Apparizioni»: toccare le prime due carte, poi «Imposta come Primaria» sulla prima | «Selezionate: 2 / 4»; icone viola; «Abilità di Conoscenza:» viola scuro; «Primaria» (prima carta) e «Imposta come Primaria» (seconda) scuri su arancio; «Annulla» bianco su blu pieno |
| 6 | idem | «Salva» (la finestra si chiude), riaprirla → «Panoramica» | carte delle apparizioni con icone visibili; riquadro dell'incantesimo del vaso con icona e nome leggibili |
| 7 | `Q262-animista-contrasti-L20` | «Apparizioni»: toccare le prime due carte, «Salva», riaprire; «Pratica», in fondo: in «Apparizione come Famiglio» scegliere «Artefice nel Caveau»; premere «Inattivo» sotto «Cedere il Controllo» | il tasto diventa «Attivo», bianco su viola; in «Guida Eterna» «Insediamento: Non scelto» viola scuro su bianco |
| 8 | idem | «Panoramica» | riquadro «Famiglio Spirituale»: «Attivo» verde scuro su verde chiaro |
| 9 | `Q22p-magus-laughing-shadow-L5` | finestra → «Studio Ibrido» | «Selezionato» bianco su verde scuro |
| 10 | `Q05-monaco-posizioni-L14` | finestra → linguette, mouse sopra una non attiva; «Panoramica» senza posizione attiva | linguette grigio chiaro (bianche col mouse); icona e testi dello stato vuoto scuri su chiaro |
| 11 | idem | «Posizioni» → «Attiva posizione» sulla prima disponibile | «Attiva» bianco su verde scuro; descrizione e «Disattiva posizione» leggibili sulla carta azzurra; sulle carte sbiadite «Richiede il talento» in pastiglia scura; sulla linguetta «Posizioni» pastiglia blu scuro |
| 12 | idem | «Panoramica» | riquadro viola della posizione: nome, «Posizione», descrizione, «Danno» e valore bianchi leggibili |
| 13 | idem | «Qi»; poi «Abilità», riquadro «Armi monaco» | contatore del Qi bianco su blu scuro; tratti delle armi grigio scuro su carte bianche |

## Altri lettori controllati
Selettori usati fuori dalle tre finestre: nessuno (la guardia «nessun selettore fuori contenitore può colpire elementi disegnati fuori dalla sua finestra» è verde). Dati: nessuno letto o scritto diversamente. Test DOM sulle finestre toccate (`MonkModal.ironblood`, `lotto2jDettaglio`): 22 verdi.

## Checklist («Prima di aprire la PR»)
1. test:guardie: vedi «Comandi eseguiti».
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a., nessun rilevatore toccato.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, misure e ricette a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì; i limiti sono in «Sotto 4,5:1 di proposito» e «Non verificato».
11. Regola dal manuale: n.a., solo aspetto.
12. Advisor: sì.
13. Prove nel browser dichiarate: sì, con i limiti sotto.
14. Test di tutta l'area: sì (vedi «Altri lettori controllati»).
15. Fixture: sì, `Q262` generata dalla specifica, `qaFixtures.test.ts` verde.
16. Lavoro preesistente: nessuna modifica altrui toccata.

## Non verificato
- Suite completa (la fa il coordinatore).
- Ricette: la riga 4 e «Imposta come Primaria» della riga 5 non sono state eseguite passo per passo (stato misurato scrivendolo nei dati di prova). Le righe 7-8 sono state eseguite dalla UI su `Q262`, solo a 1440.

## Advisor
2 consultazioni: la prima su `.practice-card`, tratti del Monaco e distintivo con l'opacità; la seconda ha fatto rimisurare lo stato vuoto del Monaco e aprire `Q262`.
