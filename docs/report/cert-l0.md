# cert-l0: misura del banco di certificazione

## Esito

Fatto. Il banco sta nei tempi: **21-27 s a personaggio** senza scheda montata, circa **15 s** in più per montarla a ogni livello in due lingue e due larghezze (stima dai due livelli misurati). La stima di progetto (da 15 s a 2 minuti per la sola costruzione) era larga: la costruzione misurata è 7-9 s.

Ramo `claude/cert-l0` (PR 793), partito da `claude/cert-banco`; la PR 788 è già unita nella base, quindi il diff è solo di questo lotto.

## File cambiati e comportamento

| File | Cosa fa |
|---|---|
| `vitest.cert.config.ts` (nuovo) | Config del banco: solo `src/certificazione/**/*.cert.test.ts(x)`, tempi lunghi |
| `vitest.config.ts` | La suite normale esclude `*.cert.test.*` |
| `package.json` | `test:cert`, con `pretest:cert` che genera i dati di gioco |
| `src/certificazione/misura/costruzione.ts` (nuovo) | Costruisce un Ladro e un Bardo dal 1° al 20° riempiendo ogni posto talento e ogni scelta, con le stesse funzioni di salvataggio dell'app; cronometro |
| `src/certificazione/misura.cert.test.ts` (nuovo) | Proprietà, situazioni, stampa e piano IT/EN. Le proprietà che non tornano si elencano, non fanno fallire |
| `src/certificazione/misuraScheda.cert.test.ts` (nuovo) | Scheda montata in happy-dom al 1° e al 20°, IT/EN, 1440 e 375 |

Nessun file dell'app è toccato.

## Numeri misurati

PC del coordinatore (12 core), un solo processo. Gli intervalli coprono tre giri con la stessa costruzione (negli ultimi due le proprietà raccolgono anche il dettaglio delle differenze).

| | Ladro | Bardo |
|---|---|---|
| Talenti / azioni / byte del salvataggio | 46 / 92 / 10.709 | 44 / 87 / 13.146 |
| Costruzione | 7,1-8,9 s | 7,3-8,3 s |
| Proprietà (§2.5) | 9,0-12,2 s | 9,6-11,2 s |
| Situazioni (43 condizioni; interruttori) | 2,5-2,8 s (3) | 2,2-2,3 s (0) |
| Stampa, piano e numeri a ogni livello, IT/EN | 2,7-3,0 s | 3,4-4,1 s |
| **Totale** | **21-27 s** | **23-26 s** |

| Operazione | Mediana | Massimo |
|---|---|---|
| Salvataggio (riconcilia, ricalcola, slot, scrittura JSON) | 20-24 ms | 44 ms |
| Elenco dei talenti offerti per un posto | 2-18 ms secondo il tipo | 33 ms |
| Applicare un talento | 14-19 ms | 49 ms |
| Caselle di scelta del piano | 6-8 ms | 172 ms |
| Piano (`buildLevelSections`) | 34-44 ms | 111 ms |
| Una situazione (condizione o interruttore, con lettura) | 50-64 ms | 99 ms |
| Stampa (5 pagine, una lingua) | 14-16 ms | 249 ms |

| Scheda montata (happy-dom) | Desktop | Telefono |
|---|---|---|
| 1° livello | 118 ms (2 misure) | 72 ms |
| 20° livello | 384 ms (massimo 507) | 195 ms |
| Primo montaggio del processo (una volta sola) | 5,7 s | |

Un file di test con i due personaggi dura 61-72 s in tutto (44-53 s di test, il resto avvio).

## Proposte

**Scheda montata:** a **ogni** livello, IT/EN, 1440 e 375, sulla vista che si apre. Costa circa 15 s a personaggio (80 montaggi, interpolando fra 1° e 20°), quindi non serve nessuna eccezione in `eccezioni.json`. Le altre linguette e finestre non sono state aperte: L9 le misura al primo commit.

**Parti in CI:** **6 parti**, col numero in una sola variabile.

- Per 41-47 personaggi (27-31 Ladri col caso «già addestrata», 14-16 Bardi): 37-42 s l'uno, cioè 25-33 minuti di CPU qui.
- Il runner della CI è circa 1,6 volte più lento (`levelRoundTrip`, 134 test: 7,2 s in CI, 4,6 s qui; un solo file, commit diversi): 40-53 minuti, cioè 7-9 minuti a parte più installazione e dati.
- I controlli di L5-L9 non esistono ancora (differenza con/senza, ogni opzione, giro dei comandi): se raddoppiano o triplicano il costo si resta sotto i 25 minuti a parte; oltre, 12 parti.
- vitest divide il lavoro per **file**: per usare più di un core in una parte servono più file di test, non uno solo (L6 o L11).

## Proprietà che non tornano

Nessuna è dimostrata un difetto dell'app. Sono osservazioni per L8, non regole di confronto già decise.

| Proprietà | Cosa differisce | Lettura |
|---|---|---|
| Salva e ricarica | `feats`: `_id` diventato slug; `spellcasting`: liste vuote aggiunte | Normalizzazione dell'apertura: confrontare dopo una prima apertura da entrambe le parti (§2.7 lo dice già; la mia misura non lo fa) |
| Ordine permutato | `feats` (stessa lunghezza): nelle voci guardate `planChoiceId` finisce con la posizione in `feats` (`…:7:14` contro `…:7:15`) | Atteso dall'ordine diverso; non ho controllato tutte le voci |
| Ordine permutato (Ladro) | `manualSkillTraining`, `skills`: Natura resta non addestrata, quindi Sicurezza su Natura non si applica | La toglie la scelta «addestramento di classe, posto 6 = Intimidire» al 1° livello: il posto è indicato per numero e in quell'ordine contiene Natura. **Probabile** effetto del mio copione; la finestra dell'app non è verificata |
| Togli e rimetti Competenza nelle Armature | `armorProficiencies`: 4 voci contro 4, nessuna di una sola parte | Cambia l'ordine |
| Togli e rimetti Arcane Tattoos | `spellcasting.innateSpells`: 2 contro 2, nessuno di una sola parte | Cambia l'ordine |

Tornano senza differenze: su e giù 20→1→20 (anche la pagina 1 a ogni livello), salti 20→7→14→20, seconda apertura, seconda migrazione; «prima il 20, poi le scelte» differisce solo per la data di creazione (ora esclusa).

## Comandi eseguiti

| Comando | Risultato |
|---|---|
| `npm ci --no-audit --no-fund` | ok |
| `npm run generate:pf2e-data` | ok (serve in un worktree nuovo) |
| `npm run test:cert -- misura.cert --poolOptions.forks.maxForks=2` | 8 test verdi |
| `npx vitest run --config vitest.cert.config.ts src/certificazione/misuraScheda --poolOptions.forks.maxForks=2` | 2 test verdi |
| `npx vitest run src/certificazione` (suite normale) | «No test files found»: i file del banco sono esclusi |
| `npx tsc -b` | pulito |
| `npx eslint src/certificazione vitest.cert.config.ts` | pulito |

## Cosa NON è verificato

- La CI: nessun tempo del banco misurato sul runner.
- `npm run lint` per intero, suite completa, `test:guardie`, `check:delegato`, build.
- Un solo personaggio per classe, coi talenti presi in ordine di nome: talenti più pesanti (compagni, dedizioni lunghe) possono costare di più.
- L'elenco dei talenti offerti è una mia copia del criterio di `FeatBrowser` (categoria, tratto, livello, prerequisiti) finché L3 non lo estrae. Gli incantesimi del Bardo si aggiungono direttamente al repertorio.
- Scheda montata solo al 1° e al 20°, senza impaginazione (happy-dom).
- Situazioni: il Bardo di prova non ha interruttori (0 composizioni), quindi il suo costo può essere sottostimato; nessun controllo verifica che ogni condizione impostata abbia davvero effetto.

## Da ricontrollare nel browser

Niente: nessuna modifica all'app.

## Visto di passaggio

- `src/audit` è escluso da `tsconfig.json` e ha errori di tipo (`testoItHarness.ts`, `testoItLib.ts`): importarne un aiuto da `src/certificazione` rompe `tsc -b`. L9 deve spostare gli aiuti di montaggio o riscriverli (qui ho riscritto il montaggio).

## Decisioni

- Ramo nuovo impilato su `claude/cert-banco`, non su `lavoro/migliorie-6`: il progetto e le sue correzioni servono a questo lotto.
- `pretest:cert` aggiunto: senza i dati generati il banco non parte.

## Lezione nuova

In un worktree nuovo `npx vitest run …` salta `pretest`: senza `npm run generate:pf2e-data` fallisce con «Failed to load url …/pf2e-data.generated.js».
