# Lotto L4 del banco di certificazione: schema dell'atteso ed eccezioni

## Esito

Fatto. Branch `claude/cert-l4` (commit del codice `c58af67c2`), PR in bozza
[#798](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/798) verso `lavoro/migliorie-6` (con la #792). Nessun codice
dell'app toccato.

## File e comportamento

| File | Cosa fa |
|---|---|
| `src/certificazione/atteso.schema.ts` | Tipi e validatore delle tabelle di classe, di `comune.json` e delle voci dei talenti (un solo sorgente per tipo e controllo); invarianti interne; riferimenti fra le tabelle; forma e confronto a cricchetto delle eccezioni |
| `src/certificazione/atteso.schema.test.ts` | Tabelle vere senza errori; un guasto per volta con il percorso atteso nell'errore |
| `src/certificazione/eccezioni.json` | Parte vuoto |
| `src/certificazione/eccezioni.test.ts` | Numero di voci fissato (0), nessuna voce per classi certificate, ogni voce con prova positiva esistente; forma e confronto |

Come lo usa il banco (L5-L10):

- `caricaAtteso()` restituisce `{ classi: { rogue, bard }, comune, talenti: Map<slug, voce> }`, tipizzati, o lancia con l'elenco
  completo degli errori. Chiave sconosciuta o mancante = errore.
- `caricaEccezioni()` e `confrontaEccezioni(eccezioni, controllo, classe, rilievi)`: il controllo pretende vuoti sia
  `nonDichiarati` (rosso nuovo) sia `superate` (voce non più vera). Va chiamato con **tutti** i rilievi di quel controllo per
  la classe, non con quelli di una sola parte del job a matrice.

Cosa controlla in più di `atteso.test.ts` e `talenti.test.ts`: chiavi chiuse a ogni livello, vocabolari chiusi, livelli 1-20
in ordine, PF = `hpPerLevel` × livello, gradi, slot e Riserva di Focalizzazione che non scendono, campi da incantatore e
Attacco Furtivo presenti a tutti i livelli o a nessuno, ogni talento citato in una tabella di classe con la sua voce (stesso
`_id` e livello), percorsi delle `interpretations` che portano a qualcosa; dal JSON di classe solo titolo del libro, slug, CD
di classe e presenza degli incantesimi.

## Fonti (per la revisione riga per riga)

L4 **non scrive valori attesi né eccezioni**: `atteso/` è invariata ed `eccezioni.json` è vuoto. Lo schema contiene però
alcuni vincoli che dipendono dalle regole:

| Vincolo in `atteso.schema.ts` | Fonte |
|---|---|
| PF di classe = `hpPerLevel` × livello | `classes/rogue.json`, `bard.json` (`system.hp`); Player Core .txt 2680-2686, 7424-7428 |
| `focusPoints` e `focusPointsAtFirstLevel` al massimo 3 | Player Core .txt 7783 |
| `maxSkillRank` fra 2 e 4 | Player Core .txt 13040-13043 (Ladro), 7939-7943 (Bardo) |
| Gradi di competenza 0-4 | Player Core .txt 30766-30772 |
| Al massimo un talento per tipo e un aumento di abilità per livello | `classes/*.json` (`*FeatLevels`, `skillIncreaseLevels`) |
| Aumenti di caratteristica al massimo 4 per livello | Player Core .txt 12955-12963, 7721-7729 |
| PF per livello di una classe fra 6 e 12; slot per rango al massimo 5 | limiti larghi di sanità, non regole |
| Gradi, slot, trucchetti, Riserva e Attacco Furtivo non scendono salendo di livello | tabelle di avanzamento: Player Core .txt 12890-12941, 7664-7707 |

## Casi

Il lotto non aggiunge regole di gioco: la tabella dei casi è quella dei test (`it.each`).

| Gruppo | Casi |
|---|---|
| Tabelle vere | 3 |
| Guasti alle tabelle di classe, più la radice di tipo sbagliato | 25 |
| Guasti a `comune.json` e alle voci dei talenti | 14 |
| Riferimenti fra le tabelle | 12 |
| Forma di un'eccezione e prova positiva | 11 |
| File delle eccezioni e cricchetto | 7 |

## Test visti rossi prima del fix

- `atteso.schema.test.ts` contro uno stub che non controllava nulla: 49 rossi su 52, di cui 48 casi negativi rossi per il
  motivo giusto. Il quarantanovesimo («caricano senza errori») era rosso solo per uno slug di esempio sbagliato nel test.
  Il caso «versione dello schema» dopo il rosso è passato da 1 a 2 (le tabelle hanno versione 1).
- `eccezioni.test.ts` contro funzioni vuote: 12 rossi su 18.
- Mai visti rossi: i due confronti col JSON di classe, «senza guasti non lancia», i due casi sui percorsi delle
  interpretazioni aggiunti dopo (campo del talento assente, livelli oltre la tabella), e in `eccezioni.test.ts` i tre sul
  file vuoto, «una voce completa passa», «la prova positiva mancante si vede» e «tutto dichiarato e ancora vero».

## Comandi eseguiti

- `npx vitest run src/certificazione/atteso.schema.test.ts src/certificazione/eccezioni.test.ts` (forks 1-3): 72/72.
- `npx tsc -b`: pulito.
- `npx eslint` sui tre file `.ts` del lotto: pulito.
- `npm run test:guardie`: tutto verde in 705 s (95 file principali, 14 di audit, 3 isolati).
- `check:delegato` non lanciato: il brief comune lo vieta sul PC.

## Checklist

1. Test rosso prima del fix: sì per i casi negativi, tranne i due aggiunti dopo; l'elenco dei mai rossi è sopra.
2. Stringhe in entrambe le lingue: n.a., nessun testo a schermo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì, i riferimenti fra tabelle confrontano entrambi.
5. Livello: sì, per le invarianti che vanno per livello.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: n.a.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi presi dall'esecuzione.
11. Regola dal manuale: n.a., nessuna regola nuova.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: i due file del lotto; `atteso.test.ts` e `talenti.test.ts` non cambiano e non importano il modulo nuovo.
15. Tutte le strade dello stesso dato: sì, le tabelle restano lette anche da `atteso.test.ts` e `talenti.test.ts`, invariati.
16. Collisioni e doppioni: sì, voci ripetute (talenti, sottoclassi, eccezioni, abilità) sono errori.

Altri lettori controllati: `atteso/*.json` è letto da `atteso.test.ts` e `talenti.test.ts`; `eccezioni.json` è un dato nuovo.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente: il lotto non tocca l'app.

## Non verificato

- Nessuno strato del banco usa ancora `caricaAtteso` e `confrontaEccezioni`: i tipi possono rivelarsi scomodi in L7 e L8.
- Il testo libero (`situational`, `effects`, `value` non numerici, `filter`, `options`) è controllato solo come non vuoto.
- `rankValues`, formule di `comune.json`: forma, non contenuto.
- Una voce di eccezione risulta superata solo se qualche strato chiama `confrontaEccezioni` per il suo `controllo` e la sua
  classe: una voce sotto un controllo che nessuno chiama resta per sempre. Da chiudere in L11.

## Candidato strumento

`eccezioni.test.ts` è un cricchetto ma non è in `scripts/test-guardie.mjs` (file della riga L5): aggiungerlo lì con il test
del piano.

## Decisioni

- **Punto 2 della riga L4** («contro i JSON delle classi»): il confronto del contenuto c'è già in `atteso.test.ts` (#792), non
  l'ho ripetuto; lo schema aggiunge solo i quattro campi che quello non guarda.
- **Confronto delle eccezioni in `atteso.schema.ts`** (confermato dal coordinatore): la riga L4 non ha un `eccezioni.ts`.
- **Numero di voci uguale, non solo «non superiore»:** chi aggiunge o toglie una voce cambia il numero in `eccezioni.test.ts`.
  Regola del coordinatore: L5 e L9 possono alzarlo solo nella stessa modifica che aggiunge la voce, e ogni voce nuova ha il
  suo test positivo.
- **`controllo` è un elenco chiuso** (le parti del banco del §2.1).

## Visto di passaggio

- La Conoscenza del Bardo è scritta `bardic-lore` in `bard.json` e `lore:bardic` nelle voci dei talenti. Lo schema accetta
  entrambe; L7 deve leggerle come la stessa abilità. `atteso/` è fuori dalla riga L4, non l'ho toccato.

## Advisor

2 consultazioni. Prima del codice: un solo sorgente per tipo e controllo, vocabolari ricavati dai valori veri, nomi dei test
senza `.cert`, niente doppioni di `atteso.test.ts`, e le due domande sul cricchetto mandate al coordinatore. Prima di
consegnare: rilanciare i due file dopo i casi aggiunti, dire quali test non sono mai stati rossi e perché il
quarantanovesimo rosso non contava, dichiarare la guardia mancante e il limite delle eccezioni mai confrontate.
