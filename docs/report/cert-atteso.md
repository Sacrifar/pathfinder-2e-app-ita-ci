# cert-atteso: tabelle attese di Ladro e Bardo (fase 9, pilota)

## Esito

Fatto. Branch `claude/cert-atteso` (da `origin/lavoro/migliorie-6`), PR in bozza verso `lavoro/migliorie-6`.
52 righe attese (20 livelli per classe, 6 racket, 6 muse), più l'archetipo di classe Wellspring Magic per il Bardo; 226 voci
per talento; 14 divergenze tra fonti nel documento (le note minori stanno nelle voci).

## File e comportamento

Formato del JSON descritto in testa a [atteso-ladro-bardo.md](../certificazione/atteso-ladro-bardo.md), con fonti e
divergenze.

- `src/certificazione/atteso/rogue.json`, `bard.json`, `comune.json`: tabelle per livello, situazioni, formule, elenchi.
- `src/certificazione/atteso/talenti/*.json`: con/senza per ogni talento di classe e dedica nel perimetro.
- `src/certificazione/atteso.test.ts` (33 test) e `talenti.test.ts` (8 test): leggono solo `src/data/pf2e` e i JSON attesi,
  non importano nulla dall'app. Vitest carica comunque il setup comune `src/testSetup.ts`, che non ho letto.
- `docs/certificazione/atteso-ladro-bardo.md`, questo report.

Nessun comportamento dell'app cambia.

**Indipendenza:** non ho letto codice dell'app. Ho letto `vitest.config.ts` e `tsconfig.json` (configurazione), i documenti
`OBIETTIVI.md`, `DELEGA.md`, `LEZIONI-AGENTI.md` e `certificazione/progetto-banco.md` del branch `claude/cert-banco`
(autorizzato dal coordinatore; cita nomi interni dell'app); `vitest.config.ts` nomina nei commenti alcuni file di test e il
caricamento dei dati.

**Fonti fuori elenco:** per trovare i numeri delle pagine AoN ho usato la ricerca web; tra i risultati sono passati un forum
Paizo e una copia di terzi dei talenti. Nessun valore è preso da lì: i tre punti sono stati letti sulle pagine AoN.

## Comandi eseguiti

- `npm ci`, `npm run generate:pf2e-data`: ok.
- `npx vitest run src/certificazione` (maxForks=2): 41/41.
- `npx tsc -b`: pulito. `npx eslint src/certificazione`: pulito.
- `check:delegato`: `--base origin/lavoro/migliorie-6 --allow "src/certificazione/**,docs/certificazione/**,docs/report/cert-atteso.md"`: VERDE.
- `npm run test:guardie`: tutto verde (750 s, compresa la corsa dei test isolati). Non rilanciato dopo le correzioni della
  revisione, che toccano solo `src/certificazione` e i documenti.

## Checklist

1. Test rosso prima del fix: n.a., nessun fix; rosso provato con tre valori alterati (sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo a schermo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì, ogni riferimento ha entrambi e il test controlla che la coppia esista.
5. Livello: sì, ogni valore è tabulato da 1 a 20.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: n.a.
9. Doppia applicazione: n.a.
10. Il report dice quello che c'è: sì, conteggi presi dai file consegnati.
11. Regola dal manuale: sì, file e righe nel documento (parafrasi, nessun testo copiato).
12. Advisor: sì, 3 consultazioni prima della consegna.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i due file di `src/certificazione`.
15. Tutte le strade dello stesso dato: n.a., dato nuovo senza lettori.
16. Collisioni e doppioni: n.a.

Altri lettori controllati: nessuno, dato nuovo.

## Test visti rossi prima del fix

Tre valori alterati apposta e poi ripristinati:

- `atteso.test.ts › atteso rogue contro i dati Foundry › gradi di competenza cumulati` (Percezione del Ladro al 5°).
- `atteso.test.ts › atteso bard: incantesimi e focus › slot per rango…` e `› repertorio, rango dei trucchetti…` (uno slot del 5° rango al 9°).
- `atteso.test.ts › atteso bard: incantesimi e focus › riserva di focus al 1° livello…` (focus del Maestro).
- `talenti.test.ts › atteso per talento › una voce, e una sola…` (tre talenti di danza scritti sia tra i file del Ladro sia
  tra quelli del Bardo; corretti tenendo una copia).

Dopo la revisione: 5 mutazioni rimesse insieme (ognuna tocca il dato di un solo test), 5 test rossi e 36 verdi, poi
ripristinate. Gli altri test non sono mai stati visti rossi.

## Revisione della PR (coordinatore)

| Rilievo | Vero? | Fatto |
|---|---|---|
| M1 Poison Weapon contro AoN | Vero (AoN Feats 4933: «your level») | delta, `divergence` e D12 su AoN e JSON |
| M2a overlay armatura media del Ruffian | Vero | test `rankOverlay` contro le regole di `ruffian.json` e `avenger.json`; mutazione rossa |
| M2b `additionalBeforeInt` dell'Avenger | Vero | test sulle abilità contro il testo di `avenger.json`; mutazione rossa |
| M2c `focusPoints` al 5° | Vero | il test controlla tutti i 20 livelli; mutazione rossa |
| M2d bonus di competenza in `comune.json` | Vero | test su cinque valori noti; mutazione rossa |
| M2e `expectedPrerequisites` svuotato | Vero | elenco chiuso dei buchi noti nel test; mutazione rossa |
| B1 uncommon e rare nei conteggi | Vero | `interpretations` e documento, con i comuni (91, 83) e un test |
| B2 trucchetti contati due volte | Vero, anche Oracle e Psychic | una sola voce `cantrips` nelle 4 dediche, con test |
| B3 situazioni mancanti | Vero | tre righe in `situations` (Ruffian, Avenger, Hunt Prey) |
| B4 CD di classe del Bardo | Vero | `interpretations` e documento |

## Da ricontrollare nel browser

Niente.

## Non verificato

- Contenuto delle 226 voci per talento: scritto da quattro subagenti (stessa regola: niente codice dell'app) dalla
  description del JSON; ho controllato a campione una quindicina di voci. Il test ne controlla copertura e forma, non il
  contenuto. L'atteso è quindi indipendente dall'app ma, per la maggior parte delle voci, non dai dati.
- Voci senza il manuale in .txt (APG, Core Rulebook, Adventure Path): solo dati Foundry.
- Slot del Bardo su AoN: confermata la struttura, non cella per cella (fonti: .txt p.97 e journal Foundry).
- Heartless Debilitations su AoN: la pagina dei talenti non era leggibile; vale il .txt di High Seas e il JSON.
- Eldritch Trickster: manca il .txt dell'Advanced Player's Guide; solo AoN e JSON.
- Wellspring Magic: letto dal JSON (non dal .txt di Secrets of Magic né da AoN); cosa succede allo slot di 10° non è chiaro.
- I campi elencati in «Cosa il test non copre» del documento.

## Decisioni richieste

- Talenti di classe disponibili: l'app deve offrire anche i legacy? Le tabelle riportano entrambi i conteggi.

## Possibili buchi dell'app o dei dati (da verificare col banco)

Trovati confrontando le fonti, senza guardare il codice: Nimble Strike senza il prerequisito Nimble Roll (D7), Multifarious
Muse limitato a 3 prese e a qualsiasi talento di 1° (D11), Scout's Warning con Stealth nell'innesco (D10), Bloody Debilitation
senza «persistente» (D9), +1 dell'Avenger Dedication solo sugli effetti divini (D13).

## Advisor

3 consultazioni. I subagenti dei talenti non hanno avuto una loro seconda lettura (quello di Bardo 10-20 e dediche ha
trovato l'advisor bloccato per limite di richieste).

1. Prima di fissare il formato: blocchi `gains` e `state` separati, grado derivato dal JSON nel test, `choices` con elenchi
   espliciti, verifiche da chiudere (Avenger, focus, Eldritch Trickster).
2. Prima di consegnare: scan degli archetipi di classe senza tratto (trovato Wellspring Magic per il Bardo), talenti legati
   a racket, muse e Avenger, chiave `interpretations`, report di consegna.
3. Dopo i talenti: incrocio delle voci «nessuna differenza» con le regole dei dati (nessun errore), lista dei tipi ammessi in
   `added`, verifica su AoN di Scout's Warning, Silence the Profane e Witch Dedication (tutte confermate), note sulle fonti e
   sul nome dei file.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: il test nuovo non è in `scripts/test-guardie.mjs` → aggiungerlo se deve girare a ogni PR (fuori area,
  non toccato).
- Trappola per chi scrive atteso: il livello di un privilegio è `items[].level` della classe, non `system.level` del file
  (Bardo: Fortitude Expertise 3 contro 9, Perception Mastery 7 contro 11, Weapon Specialization 7 contro 13).
