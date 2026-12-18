# Lotto 2C «rituali» (causa T07)

## Esito
Fatto il collegamento dei testi italiani dei rituali. Branch `claude/fix-2c-rituali`, base `origin/lavoro/migliorie-6` (8cc4317f0).

Due differenze dal brief:
- **Le descrizioni dell'audit erano già tradotte.** Le 3 descrizioni segnalate sono di Angelic Messenger, Confound the Eye and Confuse the Mind e Create Mycoguardian: mancava solo il collegamento.
- **Mindscape Shift, Open the Wall of Ghosts e Transmigrate: non tradotte.** Nel JSON `system.description.value` è `""`; il testo sta solo in `system.description.gm`, che `pf2e-json-slim` toglie. L'app non mostra nulla nemmeno in inglese: una traduzione avrebbe aggiunto solo in italiano un testo da GM di un'avventura. Proposta: non si fa.

## File e comportamento
- `src/utils/rituals.ts`: `spellToRitual` copia `nameIt` e `descriptionIt`; nuove `localizeRitualCheck` e `localizeRitualCost`.
- `src/components/desktop/RitualsPanel.tsx` (fuori dall'elenco del brief): stampava prove e costo grezzi; ora passa dalle due funzioni, nella carta e nel browser.
- `src/utils/rituals.test.ts`: nuovo.
- `src/audit/testoIt.known.ts`: tolto a mano il blocco RitualsPanel (totali nei commenti non toccati).
- `docs/MAPPA-APP.md`, §2.11: riga sui rituali.
- Per i rituali, termini italiani nuovi: nessuno (abilità da `data/skills.ts`, «Conoscenza (Funghi)» da `loreSubtypeTranslations`, gradi già nell'app, «mo»).

**Aggiunta dopo la revisione** (due cambi approvati dall'utente il 2026-11-29, riferiti dal coordinatore):
- `spells.it.json` e `feats.it.json`: Song of Silver = «Canto d'Argento», Silver's Refrain = «Ritornello d'Argento» (nomi, più il collegamento nella descrizione di un talento). In `translations.ts` non ci sono voci; nessun'altra occorrenza dei vecchi nomi in `src`.
- `testoIt.known.ts`: tolte a mano le righe `inglese|Canto di Silver` e `inglese|Ritornello di Silver`, con la loro intestazione.
- `docs/GLOSSARIO-IT.md`: i due nomi con l'approvazione; nella sezione Abilità, Intimidation = «Intimidire» e Performance = «Intrattenere», come nell'app (nell'app non cambia niente).

Nessuna fotografia riscritta.

Copertura sui 174 rituali (contata con un test sonda, poi tolto):
- nomi: 174 su 174;
- prove primarie in italiano: 150 su 174; secondarie: 111 su 151;
- costi: tradotto solo quello segnalato (Confound the Eye and Confuse the Mind) su 137; gli altri restano in inglese;
- le prove non tradotte restano **intere** in inglese: CD scritte nel testo, «whichever…», «see below», requisiti diversi da «angel», elenchi con «;», e le Conoscenze senza resa in `loreSubtypeTranslations`.

Regole: nessun numero o effetto di gioco cambia, quindi nessuna verifica sui manuali.

Altri lettori controllati: `RitualsPanel` (carta, elenco e dettaglio del browser, ricerca con `searchRituals` che già legge `nameIt`); `printSpellPage.ts` (usa il nome dell'incantesimo; in italiano il costo continua a non stamparsi); cambio lingua: ricarica la pagina, quindi la cache di `getRituals` non resta in inglese.

## Chiavi: prima → dopo
| Chiave in `testoIt.known.ts` (blocco RitualsPanel) | prima | dopo |
|---|---|---|
| `inglese|<nome del rituale>` | 171 | 0 |
| prove e costo (`inglese|…`): Deception… ×#, Fungus Lore ×1 e ×#, Occultism (trained), Religion (… angel), costumes… | 6 | 0 |
| descrizioni (`inglese|With a flash…`, `You transform…`, `You transport…`) | 3 | 0 |
| `glossario|costumes, props, …` | 1 | 0 |
| totale righe del blocco | 181 | 0 |

Le righe «solo se: Rituale…» restano: sono di T05.

## Comandi eseguiti (con risultato)
- `npm run generate:pf2e-data`: ok.
- `testoIt` completo (`AUDIT_FULL=1`, `vitest.audit.config.ts`, 17 min): 11 verdi, 1 saltato, 1 rosso. Nessun difetto nuovo (nemmeno su prove o costi) e nessuna riga nota superata. Il rosso era il conteggio dei casi di due righe note, corretto a mano:
  - `inglese|Wish`: da 2 a 1 (un caso veniva dal pannello dei rituali);
  - `inglese|Canto di Silver`: da 1 a 2 (Song of Silver ora mostra anche nel pannello il nome italiano di `spells.it.json`).
  - Dopo i due numeri il giro completo **non è stato rilanciato**.
- test:guardie: esito verde (63 + 12 + 1 file; 3708 + 159 + 2 test, 11 saltati; circa 4 minuti).
- `check:delegato` (senza `--audit`, `--allow` con i 7 file): VERDE (compresi `tsc -b` a 0 errori, eslint, fixture QA). Il primo giro era rosso solo per la riga di `test:guardie` non ancora nel report.
- `npm run audit:effects`, dopo l'ultima modifica al codice e a `testoIt.known.ts`: verde, 61 file, 685 test, 5 saltati (14 min; `testoIt` qui è nel modo campione).
- Test mirati `rituals`, `classSpells`, `RitualsPanel.it.dom`: verdi.

Dopo i due cambi aggiunti:
- `generate:pf2e-data` e test mirati: 8 file, 84 test, verdi.
- test:guardie: esito verde (63 + 12 + 1 file; 3708 + 159 + 2 test, 11 saltati).
- `testoIt` completo (`AUDIT_FULL=1`): verde, 12 passati, 1 saltato. Copre anche i due conteggi corretti sopra.
- `check:delegato` (senza `--audit`, `--allow` con i 10 file): VERDE (`tsc -b` a 0 errori, eslint).
- `audit:effects` non rilanciato: cambiano solo nomi italiani, righe note di `testoIt` (provate dal giro completo) e documenti.

## Checklist
1. Test rosso prima del fix: sì per `rituals.test.ts`; no per il test di render, nato dopo il codice.
2. Stringhe in entrambe le lingue: sì; in inglese restano i testi dei dati (test).
3. Nomi inglesi nell'interfaccia italiana: no, restano quelli elencati nei «Seguiti».
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: sì, si traduce solo a schermo.
8. Desktop e mobile: stesso componente; da guardare nel browser.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi con test sonda poi tolti.
11. Regola dal manuale: n.a., nessun effetto di gioco.
12. Advisor: sì.
13. Estensione ad altri oggetti: il localizzatore delle prove vale per tutti i rituali ed è solo testo; il test sui nomi li copre tutti.
14. Test di tutta l'area: sì (`classSpells.test.ts` è l'unico altro che legge i rituali con `getRituals`; più `test:guardie`).
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: n.a.; nessuna chiave nuova.

## Test visti rossi prima del fix
- `src/utils/rituals.test.ts` › copies the Italian name and description of the spell
- `src/utils/rituals.test.ts` › translates the checks of the known list
- `src/utils/rituals.test.ts` › keeps the whole English text when a part is unknown, never a mix
- `src/utils/rituals.test.ts` › leaves English untouched

Gli ultimi tre erano rossi perché le funzioni non esistevano. «every ritual of the data has an Italian name» era verde già prima: prova il dato, non la correzione (che è il primo test).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda in italiano, linguetta Rituali, «Sfoglia»: nomi e descrizioni in italiano (1440 e 375).
- Browser, «Confondere l'Occhio e Confondere la Mente»: prove, costo e descrizione in italiano; aggiunto il rituale, uguale nella carta.
- Stesso browser in inglese: testi invariati.

## Non verificato
Prova nel browser. `RitualsPanel.it.dom.test.tsx` prova la carta, non il dettaglio nel browser dei rituali (lo legge `testoIt`). La geometria delle righe con testi più lunghi non è misurata.

## Candidato strumento
`testoIt` apre pochi rituali su 174: l'inglese degli altri non lo vede → un test che passi tutte le prove e i costi dei dati nel localizzatore, con un conteggio a cricchetto.

## Seguiti
Da mettere in coda come lotto a parte (richiesta del coordinatore).

**(a) Descrizioni vuote: 3.** Il testo sta solo in `system.description.gm`, che lo slim toglie: oggi l'app non mostra niente nemmeno in inglese.
- Mindscape Shift;
- Transmigrate;
- Open the Wall of Ghosts.

**(b) Costi rimasti in inglese: 136 su 137** (conteggio per rituale). Testo libero. Due esempi:
- `black onyx, see Creature Creation Rituals table`
- `rare incense worth 300 gp and 1 Mythic Point from the primary caster`

**(c) Prove rimaste intere in inglese: 24 primarie su 174 e 40 secondarie su 151** (conteggio per rituale). CD nel testo, frasi libere, requisiti diversi da «angel», elenchi con «;», Conoscenze senza resa (da proporre come termini).
- Primarie: `Religion (expert; you must be a demon)`; `DC 40 Arcana or Nature (master)`
- Secondarie: `Arcana or Occultism (whichever isn't used for the primary check), Survival`; `Crafting, Pharasma Lore, or Survival`

**Altro (non richiesto):** il browser dei rituali ordina per nome inglese anche in italiano. Non toccato: l'audit apre i primi della lista, e riordinare cambierebbe il campione.

## Decisioni richieste
Nessuna aperta: `RitualsPanel.tsx` fuori elenco è approvato dal coordinatore.

## Advisor
Una consultazione prima del codice: confermato il solo collegamento, localizzatore generale per le prove invece di una tabella di 6 voci, niente traduzione delle 3 descrizioni vuote.
