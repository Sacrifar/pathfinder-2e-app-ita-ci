# Pannello incantesimi: altezza della lista, doppio scorrimento, titolo del rango (QA n272)

## Esito
Corretti i tre punti, branch `claude/fix-pannello-incantesimi-layout` (base 623c75041).

- **R1 (768 px):** nella colonna stretta riepilogo, effetti, linguette e testate lasciavano alla lista 0-50 px. A 768-1023 px, nella linguetta Incantesimi, ora scorre **tutta la colonna** (CA, PF, TS e linguette escono dallo schermo) e la lista è alta quanto il contenuto (`desktop.css`). La tabella larga scorre in orizzontale dentro la lista: a 768 «Lancia» sta a 319-373 px con 260 visibili (contenuto 436), e la barra orizzontale è in fondo alla lista (col tocco si trascina).
- **Doppio scorrimento (375):** pannello e lista hanno l'altezza del contenuto; scorre solo il contenuto della scheda (`mobile-character-sheet.css`). Di conseguenza «Ripristina tutti gli slot», sotto-linguette e CD scorrono via con la lista.
- **R2 (avviso del curriculum, telefono):** il titolo del rango non si restringe e l'avviso va sotto.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole della colonna in `desktop.css`, quelle del telefono in `mobile-character-sheet.css`.
- Misurate con Playwright (kit `scripts/qa`) su dev server mio, porta 5195. «lista a/b» = altezza del contenuto / altezza visibile di `.spells-tab-content`.

| fixture e finestra | prima | dopo |
|---|---|---|
| DC2 768×660 e 768×900 | lista non visibile, contenitore 32-44 px, righe 0/13 | lista 1158/1158, righe 13/13 |
| DC2 768×1024 | lista 14 px | 1158/1158, 13/13 |
| DC2 1024×768 | lista 178 px | invariata |
| DC1 (Chierico) 768×900 | lista 52 px | 1376/1376, 14/14 |
| G-chierico 768×660 | lista 2 px | 1379/1379, 14/14 |
| Q10 768×900 | lista 35 px | 2220/2220, 12/12 |
| G-chierico 1440×900 | lista 628 px | 628 px (invariata) |
| DC2 / Q10 1440×900 | 446 / 482 px | invariate |
| G-chierico 375×812 | contenitore 748/688 e lista 2097/594 (due scorrimenti) | contenitore 2251/688, lista 2097/2097 (uno) |
| G-chierico 375×667 | 603/543 e 2097/449 | 2251/543, lista 2097/2097 |
| Q10 375, avviso | titolo 50 px (QA) | titolo 171×21, avviso 319×48 sotto |

A 768 la colonna non scorre di lato (292/292).

**Avviso del curriculum:** con le fixture non compare; l'ho misurato inserendo nella pagina un elemento con la stessa classe e lo stesso testo.

## File
`src/styles/desktop.css`, `src/styles/mobile-character-sheet.css`, test nuovo `src/styles/spellsPanelScroll.css.test.ts`.

## Comandi eseguiti
- `src/styles/` e `SpellsPanel.secondaryClass`: 85 verdi; `tsc -b` ed eslint puliti.
- test:guardie (base 857962b56 unita): tutto verde.
- check:delegato senza `--audit`: ESITO VERDE.

## Test visti rossi prima del fix
`spellsPanelScroll.css.test.ts`, tutti e 3 i casi.

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe EN/IT: n.a.
3. Nomi inglesi in italiano: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: sì, misure sopra.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a.
12. Advisor: sì.
13. Estensione ad altri oggetti: le regole valgono per ogni sotto-linguetta del pannello incantesimi.
14. Test dell'area: test degli stili e della seconda classe.
15. Altre strade: pannello di prima e seconda classe, misurati entrambi.
16. Collisioni: nessun selettore preesistente ridefinito senza contenitore.

## Trovato e non corretto
- Finestre basse da 1024 px in su e stile di `.curriculum-warning`: il coordinatore li ha assegnati a un'altra sessione.
- A 768 restano scorrimenti laterali interni, uguali prima e dopo: Impulsi 429/260, Equipaggiamento di Q08 296/292, Forma di Q16 295/292.

## Secondo giro: tutte le linguette a 768-1023
La regola della colonna non è più limitata a Incantesimi: tolto `:has(.spells-panel)`. Sopra le misure di Incantesimi restano valide (rimisurate: un solo scorrimento verticale a 768 e 1023).

«visibile/contenuto» dell'area della linguetta, in px; dopo, il contenuto è intero e scorre solo la colonna. «Abilità» è una colonna a parte, non una linguetta: non toccata.

| linguetta | DC2 768×660 prima | DC2 768×900 prima | DC2 1023×768 prima | G-chierico 768×660 prima | G-chierico 768×900 prima | dopo (DC2 768) |
|---|---|---|---|---|---|---|
| Armi | 32/500 | 44/500 | 207/361 | 156/500 | 396/500 | 500/500 |
| Equipaggiamento | 32/1147 | 44/1147 | 207/1039 | 156/1147 | 396/1147 | 1147/1147 |
| Talenti | 32/290 | 44/290 | 207/275 | 156/226 | intero | 290/290 |
| Azioni | 32/3731 | 44/3731 | 207/3483 | 156/3623 | 396/3623 | 3731/3731 |
| Difesa | 32/638 | 44/638 | 207/551 | 156/638 | 396/638 | 638/638 |
| Dettagli | 32/2505 | 44/2505 | 207/2056 | 156/2505 | 396/2505 | 2505/2505 |

- Risorse, Rituali, Note: stesso comportamento. Impulsi, Compagni, Forma, Creazione misurate a 768×900 (Q08, D-strega, Q16, Q17b): contenuto intero, scorre la colonna.
- A 768×660 con DC2 anche la barra delle linguette era schiacciata (16 px su 202): ora è intera.
- Unico altro scorrimento verticale: il campo biografia in Dettagli (c'era già).
- 1440×900: misure identiche prima e dopo in tutte le linguette.
- Il «prima» delle linguette di classe è stato ricostruito annullando la regola con uno stile iniettato.
- Dopo la revisione del primo giro è cambiata anche una riga di Incantesimi: `.main-content-area` non ha più `overflow: visible` (tiene `auto`, senza altezza fissa non scorre in verticale).
- Altri ospiti di `.desktop-content` / `.main-content-area`: solo la scheda (`DesktopCharacterLayout.tsx`). Nessun `position: sticky` dentro le linguette.
- Test aggiornato visto rosso rimettendo il vecchio selettore (1 caso su 3).
- Non verificato: colonna Abilità (non toccata, non misurata); avviso di archiviazione aperto a 768-1023.

## Da ricontrollare nel browser
1. 768×900, DC2 e G-chierico: la colonna destra scorre fino in fondo in Incantesimi, Armi, Equipaggiamento, Talenti e Azioni, con un solo scorrimento.
2. 768: nella sotto-linguetta Focalizzazione, Rituali e Innati le righe si raggiungono.
3. 375, IT ed EN, G-chierico: un solo scorrimento.
4. 375, Mago con tutti gli slot di un rango senza incantesimi del curriculum: avviso sotto il titolo.

## Non verificato
Inglese; sotto-linguette diverse da quella di classe; tablet con tocco reale; suite completa, audit, build. A 768 con l'avviso del curriculum il titolo va su due righe (parole intere), non modificato.
