# sf2-werecreature-stato: stato Werecreature derivato al volo + doppioni Panache

## Esito
Fatto. Branch `lavoro/sf2-werecreature-stato` (da `lavoro/seguiti-finali-2` al commit `8623ec3c2`), un commit per punto, nessun push.

## Punto 1: stato Werecreature derivato (`src/utils/werecreatureArchetype.ts`)
- `getWerecreatureArchetype` è ora **pura e sempre derivata**: dallo stato salvato (`character.werecreatureArchetype`) prende solo ciò che è una scelta (`selectedType`, `currentForm` con default `humanoid`, `forcedTransformation` con default `false`, `lastUpdated`); i **flag dei talenti** e la **debolezza all'argento** si calcolano ogni volta dai talenti effettivi (attivi e al livello del PG; slug e `_id`) e dal livello. Restituisce sempre un oggetto nuovo, non lo stato salvato, e non mette più `new Date()` nella lettura.
- Quindi le schede vecchie con flag congelati (stato salvato alla scelta del tipo, talenti salvati per `_id`, talento preso dopo, livello cambiato) si correggono da sole; nessun passo del ricalcolo aggiorna lo stato.
- Il riepilogo del modale (`getArchetypeSummary`) e `getSilverWeakness` leggono da lì. `WerecreatureArchetypeModal` non è stato modificato: usa `getArchetypeSummary` per l'elenco dei talenti e la debolezza, e i `has*` diretti per le sezioni dei singoli talenti; entrambi i percorsi ora derivano dalle stesse funzioni, quindi concordano.
- **Regola della debolezza (description JSON)**: Werecreature Dedication: «You gain the Toughness feat but also a weakness to silver equal to half your level»; Beastkin Resilience: «You no longer gain silver weakness from Werecreature Dedication». Quindi `floor(livello / 2)` solo con la Dedizione **effettiva** e senza Beastkin Resilience, altrimenti 0. **Cambio di comportamento voluto dalla regola**: prima senza Dedizione (o con la Dedizione inattiva, slot archetipo con Archetipo Gratuito spento) la funzione dava comunque metà livello; ora 0. Il vecchio test `none.silverWeakness` (5) è aggiornato a 0 con il commento della regola.
- `changeShape` e `setArchetypeType` **non mutano più** il personaggio: prima modificavano l'oggetto restituito da `getWerecreatureArchetype`, che con uno stato salvato era `character.werecreatureArchetype` stesso (violazione dell'immutabilità). Ora scrivono `{ ...getWerecreatureArchetype(character), currentForm | selectedType, lastUpdated }`.
- **Tolte** `initializeWerecreatureArchetype` e `updateWerecreatureArchetypeState` (nessun chiamante fuori dal file; il test lo verifica).
- `featPlanChoices.ts`: la scelta del tipo continua a salvare `{ ...getWerecreatureArchetype(character), selectedType }`; aggiunto un commento: i flag e la debolezza salvati sono solo cache, mai riletti.
- **Tipo `Character` non cambiato** (chiesto di domandare prima): `werecreatureArchetype.feats` e `.silverWeakness` restano campi obbligatori, quindi in scrittura si salvano i valori derivati del momento (cache ignorata in lettura). Per salvare **solo** la scelta alla lettera servirebbe renderli opzionali in `src/types/character.ts` (domanda per il coordinatore, vedi sotto).
- Test (`src/utils/werecreatureArchetype.state.test.ts`, nuovo, 8 test, scritti prima del codice, **8 rossi su 8** sul codice precedente, verdi dopo): stato salvato con flag falsi + talenti per `_id` (e per slug) → flag veri; il riepilogo del modale e `getSilverWeakness` leggono i derivati; debolezza **5 al L10, 6 al L12, 1 al L2** con lo stesso stato salvato, **0** con Beastkin Resilience aggiunto dopo la scelta del tipo (slug e `_id`); senza Dedizione effettiva (assente, o in slot archetipo con Archetipo Gratuito spento) nessuna debolezza e nessun flag, con Archetipo Gratuito acceso sì; si conserva solo la scelta (tipo, forma, trasformazione forzata, data); la lettura non modifica il personaggio; `changeShape`/`setArchetypeType` non modificano l'ingresso né lo stato dell'argomento; le due funzioni tolte non esistono più.

## Punto 2: Panache (`src/utils/swashbucklerPanache.ts`)
- I 10 `has*` (Flashy Dodge, Extravagant Parry, Stunning/Bleeding/Dual Finisher, Vivacious Bravado, Cheat Death, Panache Paragon, Illimitable Finisher, Precise Finisher) sono ora `export { … } from './swashbucklerSimpleFeats'`: **nessun secondo elenco di slug**, API del modulo invariata. Nessuna funzione interna del Panache li usava (nessun binding locale necessario). `importCycles.test.ts` verde subito dopo l'inoltro (`swashbucklerSimpleFeats.ts` non importa il Panache).
- Test (`panacheWerecreature.featId.test.ts`, aggiornato): la tabella nome → slug dei 10 si ricava ora dal sorgente di `swashbucklerSimpleFeats.ts` (e si chiamano attraverso il modulo del Panache: prova slug/`_id` invariata); il test di concordanza è sostituito da «sono la STESSA funzione» per i 10 nomi esplicitati (`expect(PANACHE_NAMES).toHaveLength(10)`, `panache[name] === swashbucklerFeats[name]`) e verifica che il sorgente del Panache non contenga più `hasEffectiveFeat(` / `getEffectiveFeats(` / `characterHasEffectiveFeatId`. Rosso prima (1 test: l'identità), verde dopo.
- Il commento del vecchio test sulla Werecreature («restituisce lo stato SALVATO… non lo ricalcola mai») è riscritto: era diventato falso.

## Comandi eseguiti (un comando alla volta, `--poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`)
- `npm install`, `npm run generate:pf2e-data` nel worktree dedicato (creato dal coordinatore). Cartella orfana del vecchio worktree `sf2-slug-panache` (non più registrato in git, nessun processo) rimossa.
- Punto 1: test nuovo 8/8 rossi, poi `werecreature*`, `panacheWerecreature*`, `featPlanChoices*`, `WerecreatureArchetypeModal`, `importCycles`, `rawFeatsReads.audit`: 19 file / 143 test verdi; `tsc -b` 0 errori; eslint 0.
- Punto 2: `importCycles` + panacheWerecreature + investigatorGroup + `swashbuckler*`: 7 file / 189 verdi; `tsc -b` 0; eslint 0.
- Audit completo (`--config vitest.audit.config.ts … src/audit`): 24 file / 153 verdi.
- Insieme finale: `werecreature*`, `panacheWerecreature*`, `swashbuckler*`, `featPlanChoices*`, `investigator*`, `WerecreatureArchetypeModal`, `SwashbucklerModal`, `SwashbucklerArchetypeModal`, `classSimpleFeats`, `situationalToggleCoverage`, `recalcIdempotent`, `importCycles`, `rawFeatsReads.audit`: 34 file / 443 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<elenco del brief>"`: VERDE (6 file cambiati: area, residui, stili, CSS, i18n, dati, tsc -b 0 errori, eslint 0 problemi su 5 file).

## Non verificato
Suite completa, browser.

## Da ricontrollare nel browser
- **Modale Werecreature** (scheda con Werecreature Dedication): la riga «debolezza all'argento» mostra metà livello (L10 → -5, L12 → -6 salendo di livello senza riaprire/riscegliere il tipo) e «Nessuna» dopo aver preso Beastkin Resilience; l'elenco dei talenti nel riepilogo include i talenti presi dopo la scelta del tipo (es. Feral Senses) anche su una scheda salvata prima di questa modifica.
- Cambio forma (umanoide/animale/ibrido) nel modale: la forma scelta resta dopo aver chiuso e riaperto; il tipo scelto non cambia.
- Scheda con la Dedizione in slot archetipo e Archetipo Gratuito spento: il modale non mostra debolezza (la Dedizione è inattiva); con la variante accesa compare.

## Advisor
Due consultazioni.
1. Prima di scrivere: confermato l'approccio (lettura sempre derivata, nessun aggiornamento nel ricalcolo); ha fatto aggiungere (a) niente cambio del tipo `Character`, con valori derivati salvati come cache e la domanda al coordinatore, (b) la riscrittura senza mutazioni di `changeShape`/`setArchetypeType` con un test che era rosso, (c) la regola «Dedizione effettiva e niente Beastkin» per la debolezza, con il cambio documentato, (d) per il Panache un test di identità delle funzioni (la tabella dal sorgente sarebbe diventata vuota e il test di concordanza avrebbe provato nulla) e `importCycles` subito dopo l'inoltro.
2. Prima di chiudere: nessuna modifica al codice. Ha fatto completare questa sezione e il messaggio, verificare con un grep dove il modale usa i `has*` (righe 69-75 di `WerecreatureArchetypeModal.tsx`: i flag delle sezioni dei singoli talenti) e controllare se la **scheda** (non il modale) mostra la stessa debolezza all'argento: la `Weakness` di `werecreature-dedication` nel JSON è `floor(@actor.level/2)` con predicato `not feat:beastkin-resilience`, applicata dal ricalcolo. Con una sonda temporanea (non committata) sul ricalcolo: L10 con Dedizione → silver 5 sulla scheda e 5 nel modale; con Beastkin Resilience → nessuna debolezza nella scheda e 0 nel modale (anche con i talenti salvati per `_id`); L12 → 6 e 6; senza Dedizione → nessuna e 0. **Scheda e modale concordano**, nessun rilievo.

## Domanda per il coordinatore
Rendere opzionali `feats` e `silverWeakness` in `Character['werecreatureArchetype']` (`src/types/character.ts`) per salvare solo la scelta alla lettera? Oggi si salvano come cache ignorata in lettura.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: un controllo che segnali le funzioni di lettura (`get*`) che modificano l'oggetto restituito quando questo può essere lo stato salvato del personaggio (qui `getWerecreatureArchetype` restituiva `character.werecreatureArchetype` e `changeShape` lo modificava): un test di immutabilità (congela l'ingresso con `Object.freeze` profondo) su un campione di funzioni `set*/change*` dei sistemi di classe lo vedrebbe.
