# Revisione PR #776 — residui delle concessioni (B825, B826, B827, R6)

- Branch `claude/fix-concessioni-residui`, punta `0faf41363`, sopra la #775 (`98a5cafbf`). Diff: `git diff 98a5cafbf 0faf41363` (11 file, +726 −30).
- Revisore in sola lettura sul codice. Prove in due copie temporanee nello scratchpad (worktree staccati sulla punta e sulla base, dati rigenerati), rimosse alla fine.
- Gravità secondo docs/QA-PLAYBOOK.md: bloccante | alta | media | bassa | cosmetica.

## Esito

Le cinque correzioni fanno quello che dichiarano e i test reggono i guasti: 12 guasti messi apposta, 10 presi. I 2 sopravvissuti non cambiano il comportamento (sotto). La voce 5 è confermata non riproducibile. Restano **due rilievi medi**:
- R1: piano e scheda divergono sull'esemplare vietato. La divergenza nasce da questa PR.
- R2: le due voci uguali di Maresciallo e Captivator. Il difetto è preesistente e la PR non lo corregge.

Ci sono poi un rilievo basso e uno cosmetico.

## Comandi eseguiti

| Comando | Esito |
| --- | --- |
| `git fetch origin` + `git diff 98a5cafbf 0faf41363` | letto tutto il diff (codice, test, poi il report del delegato) |
| `npm run generate:pf2e-data` (punta e base) | ok |
| `vitest run concessioniResidui concessioniPreesistenti OracleModal.secondaClasse.dom --poolOptions.forks.maxForks=2` (punta) | 249/249 verdi |
| sonde del revisore (`sonde776.test.ts`, file temporaneo) su punta e base | risultati sotto |
| 12 guasti, uno alla volta, sui due file delle concessioni (script `mutanti776.mjs` nello scratchpad) | 10 presi, 2 equivalenti |
| `OracleModal.secondaClasse.dom.test.tsx` sulla base, poi con `ClassModalHost` che passa il personaggio invece della proiezione | verde sulla base; 2 rossi con il guasto |

Non eseguiti: suite completa, `tsc -b`, lint, `test:guardie`, build, browser. AoN non consultato: il subagente web non ha trovato le pagine dei lignaggi (ID sbagliati, ricerca resa via script). Ho usato manuale .txt e JSON.

## Guasti

| Guasto | Rossi |
| --- | --- |
| B825: concessione dell'Investigatore tolta | 16 |
| B825: Società senza sostitutiva (`already`) | 6 |
| B825: casella libera prima di Società | 1 |
| B826: concessione del Maresciallo tolta | 7 |
| B826: ripristinata l'esclusione «and another skill of your choice» in `hasConditionalSkillPicks` | 0, **equivalente**: tra le Dedizioni dei dati con «already trained» solo l'Investigatore ha quella frase, e ora ha una concessione curata, quindi il ramo non scatta più |
| B827: ramo della Dedizione tolto da `getDraconicExemplarTradition` | 11 |
| B827: ramo della Dedizione anche per chi è Stregone | 0, **equivalente**: `getDedicationExemplar` restituisce già l'esemplare della classe a chi è Stregone (`bloodlineSkills.ts:76`) |
| B827: filtro del livello tolto da `exemplarFeats` | 4 |
| R6: filtro del lignaggio tolto dalla casella di classe | 8 |
| R6: valore vietato mostrato nella casella di classe | 2 |
| R6: filtro tolto dalla casella della Dedizione | 4 |
| R6: valore vietato mostrato nella casella della Dedizione | 1 |

## Schede che provano a rompere le correzioni (sonde)

- **Investigatore** (punta). Senza Società: Società addestrata e una casella libera. Con Società nota: due caselle. Con due scelte e Società tolta: Furtività torna non addestrata ed è «non attiva». Livello 1 e poi 2, ricarica: le scelte restano. Archetipo Gratuito spento con la Dedizione nello slot d'archetipo: niente. Scheda vecchia con una sola scelta e Società nota: la scelta sta nella prima casella, la seconda si apre vuota. Tutto coerente tra piano e scheda.
- **Maresciallo e Captivator**: R2.
- **Esemplare vietato, classe e Dedizione**: R1.
- **Voce 5**: `ClassModalHost.tsx:144` passa già `secondaryClassModalView(character)`, che scambia le specializzazioni (`secondaryClassView.ts:197-198`). Il test di guardia è verde sulla base e diventa rosso se si passa il personaggio. **Non riproducibile, confermato.**

## Regola R6

- JSON dei quattro lignaggi (`feats/ancestry/versatile-heritages/dragonblood/{arcane,divine,occult,primal}-dragonblood.json`): «If you choose a draconic exemplar, you must choose an arcane/divine/occult/primal dragon». Coincide con Player Core 2, r. 2892-2904.
- Player Core 2, r. 2907: l'esemplare draconico è «a specific type of dragon from which you draw your draconic powers». Il sangue draconico dello Stregone ha «Tradition variable (see Draconic Exemplars)» (r. 9171). Draconic Codex, r. 13828, parla di «draconic bloodline, with your draconic exemplar matching». L'esemplare è uno solo per personaggio, quindi **applicare il vincolo anche all'esemplare della classe Stregone è corretto**.
- Anche Aqueous, Summiting e Terra Dragonblood dicono «If you choose a draconic exemplar, you must choose a dragon with a swim/climb/burrow Speed». L'app salva l'esemplare come tradizione e non come drago, quindi quei vincoli non si possono rappresentare. Non è un rilievo della PR.

## Rilievi

### R1 — media — Esemplare vietato: il piano lo dà per non scelto, la scheda lo usa per abilità e tradizione, gli innati usano il lignaggio
`src/utils/featurePlanChoices.ts:152-160`, `src/utils/featPlanChoices.ts:592-600`, contro `src/utils/bloodlineSkills.ts:76`, `src/utils/dedicationSpellcasting.ts:216-217`, `src/utils/bespellStrikes.ts:47` e `src/data/innateSpellSources.ts:346-348`.
Scheda (sonda P2, livello 13, lignaggio «Primal Dragonblood» al 1°, Velo Draconico al 13°):
- Stregone draconico con `sorcererExemplar: 'arcane'`. La casella della classe è vuota, con la nota «Salvato: Arcano, non valido per questo retaggio». In scheda, però, Arcana è addestrata (abilità di stirpe dell'esemplare arcano) e `spellcasting.tradition` è `arcane`, mentre Velo Draconico è `primal`.
- Guerriero con la Dedizione dello Stregone draconica e `draconicExemplar: 'arcane'`. Casella vuota con la stessa nota, Arcana addestrata, innato primordiale. L'etichetta del talento ora dice solo «Draconic»: sulla base diceva «Draconic, Arcano».
- Dopo una ricarica non cambia nulla.

Sulla base piano e scheda dicevano «arcano» (solo gli innati andavano già sul lignaggio). Con la PR il piano dice «da scegliere» mentre la scheda applica ancora l'arcano, e la scheda stessa usa due esemplari diversi. La casella vuota con la nota segue la convenzione delle altre `stalePick` e l'invariante del builder (il valore non si cancella). Ma lì il valore non vale più. Qui vale ancora per abilità di stirpe, tradizione degli incantesimi di classe o Dedizione e Colpi Incantati. Il delegato lo segnala in «Visto di passaggio» 2 senza correggerlo (file fuori dal brief).

Come arrivarci: una scheda salvata prima della PR, oppure un lignaggio preso dopo l'esemplare (il livello si alza e si abbassa liberamente). Rimedio coerente: far restituire `undefined` a un solo lettore (`getDedicationExemplar` e il lettore dell'esemplare di classe) quando il lignaggio lo vieta. Così la scheda torna all'esemplare «non scelto», come il piano.

### R2 — media (preesistente) — Maresciallo e Captivator: a chi è già addestrato il menu offre due voci con lo stesso nome, e la prima non dà niente
Origine probabile: `src/utils/activeRules.ts:1278` valuta `skill:X:rank:N` come grado ≥ N, mentre il predicato del ChoiceSet chiede il grado esatto (`skill:diplomacy:rank:0` per la voce «addestrato», `rank:1` per «esperto»). JSON: `feats/archetype/marshal/marshal-dedication.json`, `captivator/level-2/captivator-dedication.json`.
Scheda (sonda P1):
- Guerriero già addestrato in Diplomazia prende la Dedizione del Maresciallo. Il menu offre `Diplomacy=diplomacy-trained`, `Diplomacy=diplomacy-expert` e `Intimidation=intimidation-trained`. Scelta la prima, Diplomazia resta addestrata; scelta la seconda, diventa esperta.
- In tutti e due i casi l'etichetta del talento è «Diplomacy», senza «esperto».
- Captivator con Raggiro: stesso comportamento.

**C'era prima**: sulla base `98a5cafbf` il menu è identico e i gradi sono gli stessi. In più la base apriva la casella `conditionalSkill_0`, che la PR toglie (B826). Questa PR non lo introduce e non lo peggiora.

Il contrario segnalato dal delegato («esperto si può scegliere senza essere addestrati») **non si riproduce dal menu**: a chi non è addestrato le voci «expert» non sono offerte (P1, base e punta). Resta possibile solo con un valore salvato a mano.

### R3 — bassa — Maresciallo e Captivator: l'abilità in più delle schede vecchie resta scritta come «non attiva»
`src/data/featSkillGrants.ts:177-179`. Il delegato la segnala (Visto di passaggio 3), e il test «scheda salvata prima del fix con un'abilità in più» la fissa come comportamento. La #772, per le altre Dedizioni, ha tolto il valore morto con `FORMER_SKILL_BOXES` (`types/character.ts`). Qui la scheda mostra per sempre «Medicina (non attiva)» accanto al talento, e il piano non ha nessuna casella da cui toglierla. Va deciso se migrare (come la #772) o lasciare.

### R4 — cosmetica — Report del delegato: il «contrario» di Visto di passaggio 1 non è esatto
`docs/report/fix-concessioni-residui.md`, «Visto di passaggio» 1: «Vale anche al contrario: "esperto" si può scegliere senza essere addestrati». Dal menu non è vero (R2). Il report andrebbe corretto, perché chi apre il difetto non cerchi un caso che non esiste.

## Visto di passaggio (non rilievi)

- I lignaggi Aqueous, Summiting e Terra non sono applicati (vedi «Regola R6»): limite del modello dati.
- Un `sorcererExemplar` rimasto su un non Stregone senza la Dedizione draconica conta ancora per gli innati (`innateSpellSources.ts:357-358`, righe non toccate). Comportamento preesistente.

## Da ricontrollare nel browser

- R1: scheda 5 del delegato (lignaggio dopo l'esemplare). Guardare la casella vuota e la nota, poi in scheda Arcana addestrata e la tradizione degli incantesimi dello Stregone ancora arcana. Il contatore delle scelte del piano conta la casella come da fare?
- R2: ricetta 3 del delegato. Le due voci «Diplomazia» sono indistinguibili anche in italiano?

## Non verificato

Suite completa, `tsc -b`, lint, `test:guardie`, `test:isolated`, audit, build, browser, AoN.

ELENCO COMPLETO: 4
