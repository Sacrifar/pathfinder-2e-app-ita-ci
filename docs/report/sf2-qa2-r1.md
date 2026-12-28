# SF2 QA2 R1: testi italiani rimasti in inglese

## Esito
Parziale: fatti i punti 1, 2, 3 e 4 (salvo i termini mancanti nei dati); il punto 5 (Colpo Sicuro) NON toccato: conflitto con una decisione documentata (vedi sotto). Commit sul branch `claude/sf2-qa2-r1-4c49ef` (worktree `icone-tipi-danno-a99317`), base `lavoro/seguiti-finali-2` unita.

## File e comportamento
1. **RK-32** ([sourceNameLabel.ts](../../src/utils/sourceNameLabel.ts)): `localizeSourceName` non cercava i retaggi. Aggiunta la ricerca in `heritageTranslations`. Il pannello situazionale (`SituationalEffectsPanel.sourceName('feat', m.source)`) e le spunte (`OptionalModifierTicks`) passano da lì. Test [sourceNameLabelHeritage.test.ts](../../src/utils/sourceNameLabelHeritage.test.ts): i 3 retaggi segnalati e TUTTI i 357 retaggi del loader (nessuno senza traduzione). Visto rosso senza il fix. Il nome è quello dei dati («Lucertoloide Squame di Scogliera», «Coboldo Scalatore di Caverne», «Halfling Coraggioso»), non la forma corta attesa dal QA.
2. **RK-45**:
   - Psichico e Taumaturgo: l'elenco «Talenti Archetipo» passa da `fn()` (Dedizione dello Psichico / del Taumaturgo); «Thaumaturge DC» → «CD del Taumaturgo» (stile di «CD Pistolero»); «Glimpse Vulnerability» nei testi → «Intravedere la Vulnerabilità» (nome in `actions.it.json`).
   - Pistolero (archetipo): nome dell'Impresa della Via, tramite lo stesso `deedLabel` del modale di classe; «Talento: slingers-readiness» ora è il nome del talento localizzato; titoli e testi «Pistoliere» → «Pistolero» (anche in `GunslingerModal`), «Psionico/Psionici» → «Psichico/Psichici»; menu «Licantropo» → «Creatura Mutaforma»; «Dedizione Spellshot» → «Dedizione dello Spellshot» (`classSpecializations.ts`).
   - Test [ArchetypeModals.it.dom.test.tsx](../../src/components/desktop/ArchetypeModals.it.dom.test.tsx): render in IT dei tre modali con la Dedizione presa, nessun nome inglese/«Pistoliere»/«Psionic»; nomi del menu = titoli. Visto rosso sul Taumaturgo senza `fn()`.
   - **«Spellshot» resta**: è il termine dei dati (`feats.it.json`: «Dedizione dello Spellshot», `classFeatureNamesIt`: «Via dello Spellshot»). Non tradotto, da decidere se serve.
3. **18-11/18-12**: `libraryEffectNameIt` ora usa anche gli override dei nomi (`NAME_IT_OVERRIDES`) per gli effetti non presenti nella libreria (quelli del catalogo alleati, «Share Hunter's Edge (…)»). Test nello stesso file di RK-32: i 4 nomi → «Vantaggio del Cacciatore condiviso (…)».
4. **Basse**:
   - «Resistenza All Damage» → [situationalTypeText.ts](../../src/utils/situationalTypeText.ts) usa anche la chiave `damage.allDamage` («Tutti i danni»); «Resistenza: water 5» → [defenseTypeLabel.ts](../../src/utils/defenseTypeLabel.ts) in IT traduce i tratti (water → Acqua). Test [tipiDifesaIt.test.ts](../../src/utils/tipiDifesaIt.test.ts).
   - Nomi delle posizioni del Monaco: barra armi e modale ora coincidono con i dati dei talenti. Corretti: Flood (era «della Piena» / «del Diluvio» → «dell'Inondazione»), Stumbling («del Balbuziente» → «Barcollante»), Reflective Ripple, Stoked Flame, Twisting Petal, Waterfowl, Kaiju. Test [nomiPosizioniMonaco.test.ts](../../src/utils/nomiPosizioniMonaco.test.ts) (barra = modale = dati).
   - Gradi dei Comandanti: «Maestro (livello 15+)», «Leggendario (livello 19+)» (`commander.master/legendary`).
   - «Boost Modulation 1/2» nel modale dell'Inventore → «Modulazione Potenziata» (nome dei dati).
   - Title dei pulsanti abilità nell'archivio GM: fallback `check.text` → `monsterSkillsTextIt(check.text)` ([GMMonsterStatBlock.tsx](../../src/components/desktop/GMMonsterStatBlock.tsx)).
4b. **Aggiunte al brief**:
   - «Studious Capacity» (tab Risorse del Bardo): [ResourcesPanel.tsx](../../src/components/desktop/ResourcesPanel.tsx) mostra «Capacità di Studio» (dati) per la risorsa `bard-studious-capacity`.
   - Tab Talenti del modale Fabbro di Rune: nomi dei talenti da `getContentNameIt('feat', …)` ([RunesmithModal.tsx](../../src/components/desktop/RunesmithModal.tsx)).
   - 18-14: «solo trained» → grado tradotto («addestrato») nel messaggio di Fitta del Compagno Maestro ([RangerModal.tsx](../../src/components/desktop/RangerModal.tsx), chiavi `proficiency.*`).
   - RK-57 (segno «-»): non toccato, come da correzione. D1/D3/D5/D9 non sono di testo: non miei.
   - **D2** (tratto «Adjustment» in inglese): nei dati non c'è un termine italiano per il tratto `adjustment` (solo «Regolazione della Temperatura» per un talento): non inventato, da decidere.
   - **D4** (title del tiro di danno che unisce i tipi) e **D14** («Brutal Finish (two hands, ends your turn…)» in inglese nel dettaglio del Danno): NON fatti. Il testo inglese è il `name` del modificatore in `fighterStrikeModifiers.ts:130` (anche Vicious Swing), usato come chiave di dedup; il punto in cui il dettaglio lo mostra non l'ho trovato in `DamageBreakdown.tsx` e un cambio alla cieca rischia di rompere test sui nomi. Da affidare a chi conosce il flusso del dettaglio del Danno (R2/R4).
4c. **Predicati inglesi (QA2-08, KO-08-4)**: [rollAtomLabel.ts](../../src/utils/rollAtomLabel.ts): l'atomo `target-conditions-N` («Target Conditions 2», Crudeltà Appariscente) ora dice «Bersaglio con almeno N condizioni» (chiave `situational.atom.targetConditionsCount`, en+it); le marche `target:mark:` / `origin:mark:` senza voce nel dizionario risolvono il nome del talento («Bersaglio marcato: Debilitazioni Precise»). Test in `useRollAtomFormatterItalian.test.ts`.
4d. **Giro di revisione**: «Deed Iniziale» → «Impresa Iniziale»; «Slinger's Reload» NON ha un nome nei dati: ho scelto «Ricarica del Frombolieri» (coerente con «Prontezza del Frombolieri» dei dati, al posto di «dello Sperone»), da confermare; nomi dei talenti nel testo «nessuna impresa» tramite `fn()`; frase di Fitta riformulata («il grado di competenza … è solo «{rank}»»); «Planata del Volatile Acquatico»; «CD del Pistolero»; «Crudeltà Sgargiante» (dato) e commento; test per Pistolero L10 con imprese, Risorse, gradi Comandante, Ranger e controlli sul sorgente per Inventore, Runesmith, GM, Pistolero (`ArchetypeModals.it.dom.test.tsx`).
5. **Colpo Sicuro: NON modificato, il KO del QA era sbagliato** (conferma del coordinatore: l'incantesimo vale per il prossimo tiro per colpire, compresi gli attacchi con incantesimo; `fortuneEffects.test.ts` è giusto, il testo «Tiri per colpire» resta). D4/D14 passati a R2; i termini mancanti nei dati li chiede il coordinatore all'utente.
   (Nota storica del primo giro:) `fortuneEffects.test.ts` («nessuna delle 10 voci con un selettore d'attacco ha più la nota "solo i Colpi"…») documenta la decisione opposta: la fortuna vale anche per attacchi con incantesimo e impulso (Sure Strike: tiro per colpire in genere). Cambiare il testo andrebbe contro il test e la regola. Serve il coordinatore: se vuole comunque «solo per i Colpi» va riscritta quella decisione.

## Termini mancanti nei dati (non inventati)
- «Alley-Oop» (tattica del Comandante): il dato `actions.it.json` è «Alley-Oop» (invariato).
- Nomi delle opzioni di Boost Modulation / Potenziamento Offensivo (Chill, Ignition, Jolt, Momentum, Saws, Spike, Vitriol): nessuna traduzione nei dati; non sono stati toccati.
- «Spellshot»: vedi punto 2.

## Comandi eseguiti
- `git merge lavoro/seguiti-finali-2`, `npm run generate:pf2e-data`: ok.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (4 avvisi preesistenti: react-refresh e `capitalizeFirst` non usato).
- Vitest mirato (31 file, 387 test): verde.
- `check:delegato --base lavoro/seguiti-finali-2 --audit`: vedi sotto/messaggio.

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
- Q22j / Q22l / Q41 in IT: nel pannello situazionale «Modificatori opzionali» il nome del retaggio è tradotto.
- QFA-24 con Archetipo Gratuito: modali Psichico, Taumaturgo e Pistolero (tab Via e Imprese) senza inglese.
- Ranger L14 → Horatio: spunte e titolo del tiro di danno «(+2d8 …)» con «Vantaggio del Cacciatore condiviso (Precisione)» (il titolo del tiro danno passa da un percorso non verificato).
- Q05: pannello situazionale «Resistenza Tutti i danni 3»; effetto con tipo acqua: «Resistenza: Acqua 5».
- Archivio GM: passando il mouse sul pulsante di un'abilità il title è in italiano.

## Non verificato
- Nessun browser usato. Punto 5 non fatto.

## Advisor
1 consultazione prima dell'approccio: ha imposto il controllo del percorso reale di RK-32, di usare `getContentNameIt` per i nomi, di non tradurre Spellshot e di fermarsi sul punto 5.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i nomi italiani duplicati a mano (posizioni del Monaco in tre posti, deedLabel/menu) divergono dai dati → un test «nome IT locale = nome nei dati dei talenti» come `nomiPosizioniMonaco.test.ts`, esteso alle altre liste scritte a mano.
- Lezione: un `cd` in Bash verso la cartella delle note sposta la cartella di lavoro anche per le chiamate dopo: usare sempre `( cd … && … )`.
