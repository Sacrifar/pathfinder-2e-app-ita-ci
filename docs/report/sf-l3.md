# SF-L3: unità e nomi delle fonti nell'interfaccia IT

## Esito
Fatto (3 punti su 3). Branch `lavoro/sf-unita` (da `lavoro/strumenti-test` 3163d3c69), commit: B536 `9ebb2ef06`, B532 `0910969fd`, B531 `89cc6db0b`. Niente push.

## File e comportamento
- **B536** (`src/utils/spellText.ts`, `spellText.test.ts`): `localizeCastTime` con il numero nudo di Foundry («2») ora dà «2 azioni» / «2 actions» («1 azione» / «1 action»). Era la causa di «Lancio: 2» in Esplora (`browseData.ts`), nella scheda incantesimi e nella stampa. Invariati: icone d'azione (`getSpellActionCost` le gestisce prima), «1 minute», «reaction», e l'intervallo «1 to 3» → «da 1 a 3» (test esistente, non toccato).
- **B532** (`src/utils/speedLabel.ts` nuova `describeSpeedEffect`, `speedLabel.test.ts` nuovo; usata in `SituationalEffectsPanel.tsx` caso `speed` e in `effectDescribe.ts` caso `BaseSpeed`): le righe di effetto con una Velocità usano lo stesso `formatTypedSpeed`/`formatDistance` della testata. Pannello IT: «Velocità Volo 9 m» (prima «Velocità Volo 30»); card EN: «Fly 30 ft» (prima «Speed fly: 30 ft»), IT «Volo 9 m».
- **B531** (`TopBar.tsx`, `MobileCharacterSheet.tsx`, `rollAtomLabel.ts`, test `useRollAtomFormatterEnhancement.test.ts`, `TopBarSituationalSpeeds.test.tsx`):
  - riga «Situazionale: …» di velocità e sensi, testata desktop e mobile: la fonte passa da `localizeSourceName` → «(Propulsione Arcana)»;
  - predicato «solo se:»: l'atomo `enhancement:arcane-propulsion` (miglioria dell'Automa, = talento) non era in `KINDS` e finiva nel ramo generico «ultimo segmento prettificato» → inglese. Aggiunta la voce `enhancement:` con entità `feat` (nessuna etichetta davanti, chiave `situational.atom.enhancement` volutamente assente: `formatRollAtom` ricade sul solo nome).
  - Il test esistente `TopBarSituationalSpeeds.test.tsx` (IT) asseriva «(Arcane Propulsion)»: aggiornato a «(Propulsione Arcana)» perché era proprio il difetto B531 (non riscritto per ottenere verde: la richiesta corrente lo contraddice).
- Regola di gioco citata: nessuna (solo etichette).

## Comandi eseguiti (con risultato)
- `npx vitest run` su `spellText`, `speedLabel`, `useRollAtomFormatterEnhancement`, `activeEffects`, `impulseEffects`, `TopBarSituationalSpeeds`, `src/hooks`, `rollAtomLabel*`, `SituationalOnlyIfText`: verdi (127 + 205 test nelle due tornate).
- `npx tsc -b`: 0 errori. `npx eslint <11 file toccati>`: 0 errori, 1 warning preesistente (`SituationalEffectsPanel.tsx:45` react-refresh).
- `npm run check:delegato`: vedi sotto (esito riportato nel messaggio al coordinatore).

## Da ricontrollare nel browser
- Scheda di un Automa lv 9 con Propulsione Arcana (IT): testata desktop «Situazionale: Volo 7,5 m (Propulsione Arcana)»; stessa riga nel profilo mobile (375 px).
- Pannello situazionale IT, stesso PG: riga «Velocità Volo … m (Propulsione Arcana; solo se: Propulsione Arcana)» (nota: con atomo = nome della fonte la condizione ripete la fonte; non filtrata perché lo slug dell'atomo `enhancement:…` non coincide con quello della fonte).
- Card dell'effetto con volo (es. impulso/Volare su Ali d'Ombra), IT «Volo 9 m», EN «Fly 30 ft».
- Esplora → Incantesimi → Palla di Fuoco (IT/EN): «Lancio: 2 azioni» / «Cast: 2 actions».

## Non verificato
- Nessun browser/dev server (come da brief). 
- QA K16 citava anche «Velocità Volo 20/30 (Incoronato dalla Furia della Tempesta)»: la riga ha `e.value` numerico (una sola cifra per riga), non ho trovato dove compaia «20/30»; potrebbe essere un caso di descrizione scritta a mano da un'altra via. Da riverificare nel browser.
- «Fly Speed» (ordine naturale EN) non adottato: ho scelto «Fly 30 ft», lo stesso formato della testata.

## Correttivo (revisione pf2e-reviewer, 2026-11-18)
Problema: la voce `enhancement:` di `KINDS` (`rollAtomLabel.ts`) prendeva tutto ciò che segue `enhancement:` come slug del talento, ma molti atomi hanno una scelta in coda (`enhancement:arcane-locomotion:increase|climb|swim`, `enhancement:magical-resistance:all|increase`, `enhancement:automaton-lore:arc-expert`): il «solo se:» mostrava «Arcane Locomotion:increase» (inglese anche in IT, e peggio di prima, quando mostrava «Increase»).
- Fix (`src/utils/rollAtomLabel.ts`): per `enhancement:` lo slug si divide al primo `:`; la prima parte è il talento (nome localizzato, altrimenti prettifySlug), il resto è la scelta (`entityName('choice', …)` se esiste, altrimenti prettifySlug). Formato «Talento: Scelta». L'atomo a due segmenti (`enhancement:arcane-propulsion`) resta «Propulsione Arcana» / «Arcane Propulsion».
- Test (`src/hooks/useRollAtomFormatterEnhancement.test.ts`, scritti prima del fix, 4 rossi → verdi): `enhancement:arcane-locomotion:increase` (it: inizia col nome IT del talento, niente «:increase» grezzo; en: «Arcane Locomotion: Increase»), `enhancement:magical-resistance:all`, `enhancement:automaton-lore:arc-expert`, atomo a due segmenti invariato.
- Risultati reali in IT: «Locomozione Arcana: Increase», «Locomozione Arcana: Climb», «Resistenza Magica: All», «Conoscenza Automa: Arc Expert». Le scelte non hanno ancora una traduzione IT (`choiceLabelIt` / `situational.pickOption.*`): restano in inglese col ripiego previsto. Aggiungerle («Aumento», «Scalare»…) è terminologia italiana nuova: non decisa da me, serve l'ok del coordinatore (file: `src/utils/choiceLabel.ts`).
- Comandi: `npx vitest run src/hooks` + `rollAtomLabel*` (200 verdi), `npx tsc -b` 0 errori.
- Nota minore (non toccata): `SpellsPanel.tsx:1906`, la colonna stretta del tempo di lancio ora mostra «2 azioni» (effetto di B536) invece di «2».
- Da ricontrollare nel browser (1440 e 375): scheda incantesimi (Palla di Fuoco, colonna tempo di lancio «2 azioni»): testo che non va a capo e non sfora la colonna; pannello situazionale di un Automa con Locomozione Arcana / Resistenza Magica: «solo se: Locomozione Arcana: Increase».

## Seguito scelte (traduzione delle scelte dei talenti negli atomi `enhancement`, 2026-11-18)
- `src/utils/choiceLabel.ts`: nuove tabelle `FEAT_CHOICE_IT` / `FEAT_CHOICE_EN` indicizzate per `talento:scelta` (schema di `ACTION_QUALIFIER_IT`) e funzione `featChoiceLabel(featAndChoice, language)`. Nuovo tipo di entità `featChoice` in `RollAtomEntity` (`rollAtomLabel.ts`), risolto in `resolveAtomEntityName` (`useRollAtomFormatter.ts`).
- `rollAtomLabel.ts`: per `enhancement:<talento>:<scelta>` si cerca prima `talento:scelta` (`featChoice`), poi la sola scelta (`choice`), poi il ripiego prettificato.
- Minori: scelta vuota (`enhancement:x:`) → solo il nome del talento, senza «: »; sulla voce `enhancement:` di `KINDS` aggiunto il commento che spiega perché `situational.atom.enhancement` non esiste nei dizionari (chiave tenuta, assente di proposito).
- **Termini nuovi proposti (da registrare nel glossario)**:
  - Locomozione Arcana: `climb` = «Scalata» (come `situational.speedType.climb`; `swim` = «Nuoto» c'era già); `increase` = «Velocità aumentata».
  - Resistenza Magica: `all` = «Tutte le resistenze»; `increase` = «Resistenza aumentata» (= 1 + metà livello).
  - Conoscenza Automa: `arc-expert` = «Arcano Esperto», `cra-expert` = «Artigianato Esperto», `arc-master` = «Arcano Maestro», `cra-master` = «Artigianato Maestro». Nota: la skill in IT è «Arcano» (non «Arcana») in `skills.ts`; ho seguito quella e i gradi come in `proficiency.*`. Se preferisci «Arcana», è una riga in `FEAT_CHOICE_IT`.
  - Inglese: `arc-expert` → «Arcana Expert», `cra-expert` → «Crafting Expert», `arc-master` → «Arcana Master», `cra-master` → «Crafting Master»; le altre scelte (Increase, Climb, All) restano prettificate.
- Test (`src/hooks/useRollAtomFormatterEnhancement.test.ts`): it per increase/climb/swim, all/increase, arc-expert/cra-master; en «Arcana Expert»; scelta vuota senza due punti; `some-item:increase` invariato («Increase»). Il vecchio test «Arc Expert» in IT ora usa una scelta fuori tabella.
- Comandi: `npx vitest run src/hooks src/utils/rollAtomLabel src/utils/choiceLabel src/utils/effectChoiceLabels` (14 file, 234 verdi).
- Da ricontrollare nel browser: pannello situazionale di un Automa IT con Locomozione Arcana / Resistenza Magica / Conoscenza Automa: «solo se: Locomozione Arcana: Velocità aumentata».

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i difetti «testo IT con nome/unità in inglese» tornano (B531, B532, B536 e le righe del registro con classe «traduzioni») → test di scansione che, per un PG campione con volo/sensi condizionali, verifichi che nel markup IT di testata, mobile e pannello non compaiano né `ft` né i nomi inglesi dei talenti presenti in `translations.ts`.
