# Lotto audit-B: esiti K16 cambiati (QA n265)

Base `origin/lavoro/migliorie-6` = `61a3a4644`, branch `claude/fix-audit-b`.

## Esito

- **Muscular Exoskeleton #0 e #1: miglioramento dell'audit**, registrato in base. L'app non è cambiata.
- **Debilitating Strike #0: miglioramento**, registrato come `atteso` (l'azione è tra le azioni).
- **Debilitating Strike #1-#16 `niente`: esito corretto** per l'audit (la tabella è scritta a mano in `rogueDebilitations.ts` e non legge le regole), ma controllandola riga per riga è uscito **un difetto vero, preesistente**: con le sole Debilitazioni Metodiche mancava «non può fiancheggiare». Corretto, con test.
- k10Matrix «Guerriero 5…» da solo: **passa in 94 s** (limite 240 s). Nessuna modifica.

## Attribuzione dei commit

| Voce | Commit | Note |
|---|---|---|
| Muscular #0, #1 | `b1b0bee8f` (dopo `83dc09f3f`) | solo harness: `modificationOwner` ora dà al PG di prova l'Innovazione Armatura e il Power Suit, che il predicato `armor-innovation:power-suit` richiede |
| Debilitating #0-#16 | `8c88d0e43` (2026-12-09), **precedente** a `83dc09f3f` | da allora il privilegio «Debilitating Strikes» legge il file «Debilitating Strike», quindi ha un possessore |

La premessa «cambiato dopo `83dc09f3f`» vale solo per Muscular. Debilitating Strike era rimasto fermo in base: il giro senza `AUDIT_FULL` (quello della CI) prova solo un centesimo delle occorrenze `senza-possessore` e `niente`, e `493295674` aveva toccato della base solo una riga delle forme.

## Regole e casi limite

**Muscular Exoskeleton** (description JSON e Guns & Gears): in Sovraccarico +1 di circostanza ad Atletica, +2 se maestro in Artigianato. I due valori sono già provati in `classFeatureStrikes.test.ts`.

**Debilitazioni** (Player Core, talenti da ladro di 10° e 12°; sotto-opzioni della RollOption `debilitation` nel JSON di Debilitating Strike): 2 sempre disponibili e 13 date da 8 talenti. «Non può fiancheggiare» la danno **sia** le Debilitazioni Tattiche (furfante) **sia** le Metodiche (mente criminale); le Metodiche danno in più la voce sulla copertura. L'app la legava alle sole Tattiche.

| Caso | Test (`rogueDebilitationsTable.test.ts`) | Prima del fix |
|---|---|---|
| ogni talento, slug e `_id`: base più le sue, come nel JSON (8 righe) | `it.each` | rossa la riga Metodiche |
| senza talenti | «solo quelle sempre disponibili» | verde |
| spunta sull'arma, IT ed EN | «la spunta sull'arma c'è» | rosso |
| 15°: le due di Metodiche insieme | «al 15°…» | rosso |
| livello abbassato e rialzato, scelta salvata | «livello abbassato…» | rosso |
| Tattiche e Metodiche insieme: una sola voce | «compare una volta sola» | verde |
| Doppia Classe, Ladro seconda | «Ladro come seconda classe» | rosso |

15 casi, 6 rossi al primo lancio: 5 per il difetto e 1 per un conteggio sbagliato nel test (i talenti sono 8, non 7).

Scheda salvata prima del fix: `rogueDebilitations` conserva gli id; la voce nuova si aggiunge alla lista senza toccare le scelte fatte.

## Correttivo dopo la revisione della #783 (bassa preesistente)

**Difetto:** la finestra del Ladro riscriveva `rogueDebilitations` partendo dalle sole debilitazioni attive al livello corrente. Abbassare il livello e toccare una spunta cancellava le scelte dei livelli più alti, contro l'invariante del builder.

**Comportamento ora** (`toggleDebilitation`): si parte da tutto l'elenco salvato e cambia solo la voce cliccata. Chi toglie una spunta lascia un posto vuoto (`''`, tolto se è in coda); la spunta successiva lo riempie. Senza quel posto, con due scelte salvate al 15° e il livello al 14°, la seconda scivolava al primo posto e per prenderne un'altra bisognava cancellarla.

Test a tabella `RogueModal.debilitazioni.dom.test.tsx`, con clic veri nella finestra:

| Caso | Prima del fix |
|---|---|
| 10° abbassato al 9°: spunta un'altra, al 10° torna la sua | rosso |
| 9°: spunta e rispunta | rosso |
| 15°→14°: tolta la prima, nessuna scivola al suo posto | rosso |
| 14°: tolta la prima e scelta un'altra, quella del 15° resta | rosso |
| 14°: scelta quella che era del 15° | verde |
| 15°: il posto liberato si riempie | rosso |
| 15°: tolte tutte e due | verde |
| 10°: tolta la scelta e spuntata quella fatta al 9° | aggiunto dopo la correzione |
| scheda vecchia senza il campo | verde |
| scheda vecchia con la Sanguinante del 12° e il livello a 10 | rosso |
| Doppia Classe, Ladro seconda, con il ritorno dalla vista | rosso |

11 casi: 10 scritti prima della correzione, 7 rossi. Il solo «parti dall'elenco completo» (senza posto vuoto) ne lasciava rossi 4, tutti al 14°: l'ho provato prima di scegliere.

## File cambiati

- `src/utils/rogueDebilitations.ts`: campo `orFeat` sulla riga `prevent-flanking` (Metodiche).
- `src/utils/rogueDebilitationsTable.test.ts` (nuovo): tabella dell'app contro l'elenco del dato.
- Correttivo: `rogueDebilitations.ts` (`toggleDebilitation`, posto vuoto letto da `getActiveDebilitations`), `RogueModal.tsx` (usa quella funzione), `RogueModal.debilitazioni.dom.test.tsx` (nuovo), commento del campo in `types/character.ts`.
- `src/audit/k16Occorrenze.baseline.json` (a mano, solo queste voci): 17 id di Debilitating Strike tolti da `senza-possessore`; `#0` in `atteso`; i 2 di Muscular in `effetto` e `conSpunte`.
- `src/audit/k16Occorrenze.known.ts`: conteggi conseguenti.

| Conteggio | Prima | Dopo |
|---|---|---|
| `senza-possessore:privilegi-di-classe` | 258 | 241 |
| `opzioni-di-tiro` | 191 | 192 |
| `gradi-di-successo-e-promemoria` | 117 | 132 |
| `modificatori-e-dadi` | 153 | 151 |
| `non-osservabile` | 1051 | 1047 |
| `niente-da-classificare` | 599 | 600 |

## Comandi

Uno alla volta, `--poolOptions.forks.maxForks=2`; per gli audit `AUDIT_FULL=1` e `--config vitest.audit.config.ts`.

| Comando | Risultato |
|---|---|
| `rogueDebilitationsTable.test.ts` prima del fix | 6 rossi, 9 verdi |
| lo stesso più 7 file di test del Ladro e dei testi | 8 file, 171 test verdi |
| `k16OccorrenzeParte2.audit.test.ts` | verde, 304 regole, 401 s |
| `k16OccorrenzeParte4.audit.test.ts` | verde, 356 regole, 362 s |
| `k10Matrix.audit.test.ts -t "Guerriero 5, For 16 / Des 14: Spada lunga"` | verde, 94 s il caso (130 s il comando) |
| `npx tsc -b` | exit 0 |
| `npx eslint` sui 3 file `.ts` cambiati, test compreso | exit 0 |

I rossi dei due K16 prima della modifica sono quelli dell'output del coordinatore; non li ho rilanciati.

Correttivo:

| Comando | Risultato |
|---|---|
| `RogueModal.debilitazioni.dom.test.tsx` prima del fix | 7 rossi, 3 verdi |
| lo stesso con il solo elenco completo (provato e scartato) | 4 rossi, 6 verdi |
| lo stesso più 9 file di test del Ladro e dei testi, sul codice finale (poi aggiunto un caso) | 10 file, 186 test verdi |
| `RogueModal.debilitazioni.dom.test.tsx` con il caso aggiunto | 11 verdi |
| `npx tsc -b` | exit 0 |
| `npx eslint` sui 4 file toccati | exit 0 |

K16 non rilanciato dopo il correttivo: cambia solo la scrittura dal clic e la lettura di `''`, che nessun PG di prova contiene.

## Non verificato

- **Parte 1 del K16** (`k16Occorrenze.audit.test.ts`), che controlla i conteggi della tabella sopra: non era tra i file ammessi in locale. I numeri sono calcolati a mano dai gruppi. È la prima cosa da leggere in CI.
- I due id di Muscular in `conSpunte`: dedotti dal predicato (Sovraccarico), non misurati. Non cambiano l'esito: quell'elenco sceglie solo lo stato da provare per primo.
- `test:guardie`, suite completa, gli altri audit (compresi quelli dei letterali di talento), build.
- Browser.
- k10Matrix: ho cronometrato il solo caso con `-t`; il timeout era avvenuto in un giro del file intero sotto carico.

## Da ricontrollare nel browser

Nessuna fixture pronta: Ladro di 10°, racket «Mente Criminale», talento di classe di 10° «Debilitazioni Metodiche» (EN: Mastermind, Methodical Debilitations). Nessun CSS toccato: basta una larghezza, 375 solo per l'a capo della voce nuova.

1. Finestra «Ladro» → scheda «Attacco Furtivo» → «Colpo Debilitante».
   - IT: quattro caselle, «Infiacchito 1», «Penalità di stato di -3 m alle Velocità», «Non può fiancheggiare né contribuire al fiancheggiamento», «Niente bonus CA da Alzare lo Scudo o copertura lieve/standard».
   - EN: «Enfeebled 1», «-10 ft status penalty to Speeds», «Can't flank or contribute to flanking», «No AC bonus from Raise a Shield or lesser/standard cover».
2. Spunta «Non può fiancheggiare…», poi apri il tiro di danno di un'arma: compare la spunta «Colpo Debilitante: Non può fiancheggiare né contribuire al fiancheggiamento» (EN: «Debilitating Strike: Can't flank or contribute to flanking»).
3. Livello 9: la sezione elenca solo le prime due; tornando a 10 la casella è di nuovo spuntata.
4. Con «Non può fiancheggiare…» spuntata al 10°, scendi a 9, spunta «Infiacchito 1», risali a 10: è spuntata solo «Non può fiancheggiare…».
5. Stesso Ladro al 15°. **L'ordine delle spunte conta:** prima togli tutte le caselle spuntate, poi spunta «Infiacchito 1» e per seconda «Penalità di stato di -3 m alle Velocità». Scendi a 14: è spuntata solo «Infiacchito 1», le altre sono spente. Toglila: nessuna casella spuntata, tutte abilitate. Spunta «Niente bonus CA…», risali a 15: sono spuntate «Niente bonus CA…» e «Penalità di stato…».

Ripeti i passi 4 e 5 a 375 e in EN.

Atteso anche questo (non è un difetto): se al 10° togli una spunta senza metterne un'altra e scendi al 9°, la scelta fatta prima al 9° risulta non spuntata; un clic la rimette.

## Visto di passaggio

- L'output del coordinatore ha rossi anche in `backgroundHeritage`, `sceltaTalenti` e `testoIt`: non toccati, non sono di questo lotto.
- La CI lancia il K16 senza `AUDIT_FULL`: una base vecchia sulle occorrenze senza effetto resta invisibile finché qualcuno non fa il giro completo.

## Decisioni

- Base modificata con Edit e non con `AUDIT_UPDATE_BASELINE=1`: quella variabile fa saltare le parti 2, 3 e 4 e riscrive tutta la base dalla parte 1, oltre le voci assegnate.
- `orFeat` (un solo talento alternativo) invece di un elenco: c'è un solo caso, e la forma `{ slug, rawId }` resta quella che gli audit dei talenti leggono.
- Skill `diagnosing-bugs` non usata, né per il lotto né per il correttivo: in entrambi la causa si legge in una riga (la tabella contro JSON e Player Core; la scrittura dalle sole attive); ho fatto comunque il test rosso sul sintomo prima della correzione.
- Posto vuoto (`''` in `rogueDebilitations`) invece del solo elenco completo: con l'elenco piatto non si può cambiare la scelta del 14° senza cancellare quella del 15°, perché la seconda prende il posto della prima e la casella nuova resta spenta finché non la si toglie. Lo mostrano le quattro righe del 14°. `migrateCharacter` scarta solo le voci nulle, quindi `''` si salva e si rilegge.
- Effetto del posto vuoto da conoscere: se al 10° si toglie la spunta e non se ne mette un'altra, scendendo al 9° la scelta fatta lì prima risulta non spuntata. Resta salvata e torna con un clic.
- Copie dei conteggi: l'inventario della copertura non li riporta e l'esportazione Obsidian li legge dal file `.known.ts`. I report storici del K16 restano com'erano.

## Lezione nuova

`docs/lezioni/test-tipi-lint.md`: una base K16 vecchia resta invisibile senza `AUDIT_FULL=1`, e `AUDIT_UPDATE_BASELINE=1` salta le parti 2-4.

## Advisor

Consultato 1 volta prima di decidere (dopo l'orientamento) e 1 prima di consegnare.

La prima ha cambiato: non forzare l'attribuzione «dopo `83dc09f3f`» per Debilitating Strike; confrontare una per una le sotto-opzioni con la tabella dell'app (con il sospetto su «non può fiancheggiare», poi confermato sul manuale); modificare la base a mano e aggiornare anche `k16Occorrenze.known.ts`.

La seconda ha rifatto i conti dei sei numeri (tornano) e ha fatto aggiungere: la ricerca di copie dei conteggi, la nota sui `conSpunte`, quella sulla skill non usata e la lezione.

Correttivo: 2 consulti sul disegno e 1 prima di consegnare. I primi due proponevano l'elenco piatto, con la seconda scelta che scivola al 14°, e il test con clic veri nella finestra invece che su una funzione nuova. La prova dell'elenco piatto ha fatto scegliere il posto vuoto; il terzo consulto ha concordato e ha trovato un ordine di spunte sbagliato nel passo 5 della ricetta, corretto.
