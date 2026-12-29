# Verifica a elenco chiuso — PR #776 (punta `1f47c212b`)

- Giro completo precedente: punta `0faf41363` (docs/report/revisione-776.md, R1-R4) e Gemini G1-G12. Tabella del delegato: `elenco-776.md`.
- Diff esaminato: i commit del delegato `8bbfa5ef4`, `8f15e3a4d` e `e4086edcc` (codice e test). L'unione di `lavoro/migliorie-6` (la #775, `3b80c2fb9`) è esclusa come richiesto.
- Revisore in sola lettura. Prove in due copie temporanee (worktree staccati su `1f47c212b` e `0faf41363`, dati rigenerati), rimosse alla fine.

## Esito

**Tutte le voci A sono chiuse e non ci sono difetti nuovi.**
- 14 guasti messi apposta: 13 fanno fallire almeno un test. Il quattordicesimo è una protezione che il predicato del talento rende già superflua (sotto).
- Con l'esemplare vietato salvato, piano e scheda ora concordano.
- I cinque file aggiuntivi leggono soltanto l'esemplare.
- Il «rank:N» esatto vale solo nel menu a due gradi: Shieldmarshal, Zephyr Guard, Pactbinder e Dandy danno lo stesso risultato su `0faf41363` e sulla punta.

## Comandi eseguiti

| Comando | Esito |
| --- | --- |
| `git fetch origin`; `git log --first-parent 0faf41363..1f47c212b`; `git show` dei commit del delegato | letti codice e test |
| `npm run generate:pf2e-data` (le due copie) | ok |
| `vitest run concessioniResidui concessioniPreesistenti OracleModal.secondaClasse.dom --poolOptions.forks.maxForks=2` (punta) | 276/276 verdi |
| sonde R2 (`sondev776.test.ts`, temporaneo) su `0faf41363` e sulla punta | uscite identiche (`diff` vuoto) |
| 14 guasti, uno alla volta (`mutantiv776.mjs` nello scratchpad) | 13 presi, 1 non rilevabile (protezione superflua) |
| sonda sul guasto rimasto (Maresciallo con le due abilità esperte, con e senza la riga) | nessuna casella in entrambi i casi |

Non eseguiti: suite completa, `tsc -b`, lint, `test:guardie`, build, browser.

## Voci di classe A

| Voce | Guasto messo nella copia | Rossi | Esito |
| --- | --- | --- | --- |
| R1+G1, classe | `getClassExemplar` restituisce il valore salvato anche se vietato | 3 | **chiusa** |
| R1+G1, Dedizione | `getDedicationExemplar` senza `allowedExemplar` | 1 | **chiusa** |
| R1+G1, tradizione di classe | `getClassExemplarTradition` senza ricaduta sul lignaggio | 1 | **chiusa** |
| R1+G1, tradizione della Dedizione | `getDedicationExemplarTradition` senza ricaduta | 1 | **chiusa** |
| R1+G1, livello (`8f15e3a4d`) | lignaggio letto da tutti i talenti invece che da `getEffectiveFeats` | 3 | **chiusa** |
| G3 | `sorcererExemplar` rimasto torna a contare per gli innati | 4 | **chiusa** |
| G3, stirpe salvata senza prefisso (`8f15e3a4d`) | confronto senza `normalizeBloodlineId` | 2 | **chiusa** |
| G4 | `readsRank` ignorato in `grantRankReading` | 3 | **chiusa** |
| G5, scheda | `getSecondaryExemplar` senza il vincolo del lignaggio | 1 | **chiusa** |
| G5, casella | casella di Crossblooded Evolution senza filtro | 5 | **chiusa** |
| G6 | — | — | **chiusa**: il test dello stesso livello ora asserisce la voce esatta (`toEqual([expected])`), non più `find(…) ?? offered[0]`. Il nuovo caso «Dual Studies» copre G4 |
| G7 | — | — | **chiusa**: casi sulla scheda per classe, seconda classe e Dedizione (abilità, tradizione, Colpi Incantati, Doni, draghi del Discepolo, innati). Sono quelli che i guasti R1 fanno diventare rossi |
| G8 | — | — | **chiusa**: `localStorage.clear()` in `afterEach` (`OracleModal.secondaClasse.dom.test.tsx:51`) |
| G9 | — | — | **chiusa**: `expect(!!button, 'menu delle finestre di classe').toBe(menu)`. Il pulsante si cerca in `document.body` |
| G10 | — | — | **chiusa**: il caso doppio dell'Investigatore è tolto da `concessioniPreesistenti.test.ts` |
| G11 | — | — | **chiusa**: `veil = () => ancestry('Draconic Veil', 13)` |
| G12 | — | — | **chiusa**: «si risceglie» |
| R2, menu | filtro con «almeno N» invece del grado esatto | 10 | **chiusa** |
| R2, voce salvata inutile | `spentPick` non segnato | 1 | **chiusa** |
| R2, casella senza voci | tolta `if (!raw && options.length === 0) return;` (`featPlanChoices.ts:396`) | 0 | **riga superflua, non un buco nei test**: con Diplomazia e Intimidazione già esperte il ChoiceSet del Maresciallo è nascosto dal suo stesso predicato (`lte rank 1`), e la sonda dà zero caselle con o senza la riga |
| R3 | tolte Marshal e Captivator da `FORMER_SKILL_BOXES` | 6 | **chiusa** |
| R4 | — | — | **chiusa**: nel report del delegato la frase «al contrario» non c'è più |

## Punti specifici

### R1+G1: piano e scheda con l'esemplare vietato salvato

**Concordano.** Il lettore è uno solo (`bloodlineSkills.ts:101-129`). Con il lignaggio «Primal Dragonblood» e l'esemplare «arcane» salvato:
- la casella è vuota, con la nota;
- niente Arcana;
- tradizione degli incantesimi primordiale;
- Colpi Incantati primordiali;
- Doni senza la variante dell'esemplare;
- draghi del Discepolo come con «primal»;
- innati primordiali;
- il valore resta salvato.

Lo provano i test «classe / seconda classe: esemplare vietato…», «Stregone: con l'esemplare vietato…» e «Dedizione: con l'esemplare vietato…», che i guasti R1 fanno diventare rossi.

I cinque file aggiuntivi sono **solo letture**: ognuno sostituisce `character.sorcererExemplar` o `getDedicationExemplar` con il lettore nuovo, senza scrivere sul personaggio.
- `spellcastingInitializer.ts:239,314`: `getClassExemplarTradition`, solo per la tradizione.
- `sorcererBloodlineSpells.ts:144-145`: `getClassExemplar` per la variante dei Doni.
- `dragonDisciple.ts:139-140`: `getClassExemplarTradition` per i draghi ammessi.
- `SorcererModal.tsx:62,64`: tradizione con `getClassExemplarTradition`, abilità con `getClassExemplar`, come la scheda.
- `sorcererCrossblood.ts:61-68`: `getSecondaryExemplar` restituisce `undefined` per il valore vietato.

### R1+G1: con esemplare vietato o mai scelto la tradizione segue il lignaggio

**Va bene secondo la regola.** Il lignaggio dice «If you choose a draconic exemplar, you must choose a primal dragon» (JSON e Player Core 2, r. 2904). Per uno Stregone draconico la tradizione dipende dall'esemplare (r. 9171): con il lignaggio l'unica tradizione possibile è quella del lignaggio. Prima valeva «arcana finché non si sceglie», che con un lignaggio non arcano è proprio la tradizione vietata.

La scelta resta coerente con il comportamento di prima. Esemplare non scelto vuol dire tradizione predefinita e nessuna abilità dell'esemplare: prima era «arcana, senza Arcana», ora è «primordiale, senza Natura». Lo stesso vale per Colpi Incantati, Discepolo del Drago (i draghi si limitano al lignaggio) e Dedizione (`getDedicationExemplarTradition`).

### R2: «rank:N» esatto solo nel menu a due gradi

`activeRules.ts:1284` usa il grado esatto solo con `exactSkillRank`, che è impostato in un solo punto (`featPlanChoices.ts:387`, menu con voci dallo stesso nome). La scansione dei ChoiceSet con voci dallo stesso nome e predicati sul grado trova Marshal, Captivator, Guerrilla, Aldori Duelist, Lesser e Greater Augmentation (Dandy usa `gte`/`lte`, che non passano di lì).

Confronto `0faf41363` contro la punta (stessa sonda, `diff` vuoto) su tre stati (niente, addestrato, esperto):

| Talento | Gradi e menu |
| --- | --- |
| Shieldmarshal Dedication | Società 1 / 2 / 2, nessuna casella: identico |
| Zephyr Guard Dedication | Società 1 / 2 / 2, Katapesh Lore 1, nessuna casella: identico |
| Pactbinder Dedication | Diplomazia 2; menu Arcana / Natura / Occultismo / Religione, uguale nei tre stati: identico |
| Dandy Dedication | Raggiro e Società 1 / 2 / 2, nessuna casella: identico |

Lesser e Greater Augmentation (automa): la scelta dell'abilità sta dietro il potenziamento scelto, e la sonda non l'ha raggiunta (menu vuoto su tutte e due le punte). Il grado esatto corrisponde alla regola (esperto se addestrato, maestro se esperto). **Non verificato nel menu.**

## Righe cambiate: difetti nuovi

Nessuno. Controlli fatti:
- `getActiveFeats` è ancora usato in `bloodlineSkills.ts:136`, quindi nessun import morto.
- `getDraconicExemplarTradition` legge ancora `character.sorcererExemplar` grezzo (`innateSpellSources.ts:356`), ma dopo `getDragonbloodLineageTradition`: un valore vietato non ci arriva mai.
- `FORMER_SKILL_BOXES`: Marshal 1 (un ChoiceSet) e Captivator 3 (abilità e due trucchetti) tagliano solo oltre le scelte proprie del talento. Il caso «restano incantesimi innati» lo protegge.
- `spentPick` cambia solo l'etichetta della voce già salvata (`featChoice.inactivePick`), non il valore.
- La riga `featPlanChoices.ts:396` è superflua ma innocua (tabella sopra).

## Non verificato

Suite completa, `tsc -b`, lint, `test:guardie`, `test:isolated`, build, browser. Menu dell'abilità di Lesser e Greater Augmentation.

ELENCO COMPLETO: 0
