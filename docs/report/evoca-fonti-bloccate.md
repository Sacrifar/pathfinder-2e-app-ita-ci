# Evoca…: il selettore offre solo ciò che le fonti permettono

Branch: `claude/k16-grantitem-ui` (base: `origin/lavoro/k16-seguiti`). Coordinatore: Coord-A.

## Esito

Fatto. Il selettore «Evoca…» ora parte dalle fonti reali del personaggio e non più dalla tabella libera `SUMMON_SPELL_RULES`.

Richiesta dell'utente: «se clicco su summon non ho il filtro bloccato su summon elemental air rank 5 (se hai più cose che danno summon devono essere sbloccati tutti quelli che si possono summonare)».

## Decisioni (da riportare all'utente)

1. **Fonti-incantesimo** (`getSummonSpellSources`, `src/utils/summonSources.ts`): una fonte per origine e incantesimo, con `slug`, `ranks`, `element` (se fisso), `origin`.
   - **Innato**: un solo rango (`heightenedRank` della riga, altrimenti quello dell'incantesimo), elemento dal testo della fonte («Summon Air Elemental…»), via `getInnateSummonLaunch` (già esistente).
   - **Preparato**: i ranghi degli slot *visibili* in cui è preparato (anche come secondo incantesimo dello slot del Mago). Uno slot oltre il massimo (livello sceso) non conta.
   - **Spontaneo**: il rango a cui sta nel repertorio (rango base) più le versioni potenziate (`heightenedSpells`); **distintivo** = ogni rango con slot da quello dell'incantesimo in su. Un incantesimo del repertorio sopra il massimo degli slot non è una fonte. I «noti» di un preparatore (libro) non sono una fonte.
   - **Focus**: rango automatico = metà del livello arrotondata per eccesso.
   - **Archetipo (Dedication)**: spontaneo senza distintivo = rango base (`spellRanks`); preparato o distintivo = ogni rango con slot da quello dell'incantesimo in su (scelta mia, vedi «Non verificato»).
   - **Oggetti che lanciano un summon** (decisione Coord-A, aggiunta dopo la prima consegna): le stesse righe della sezione «Granted by invested items» (`getItemGrantedSpellEntries`: oggetti ufficiali con incantesimo e copie personalizzate con `grantedSpells`), una fonte per oggetto e incantesimo, rango = quello a cui l'oggetto lo lancia (altrimenti il rango dell'incantesimo). Una copia personalizzata che è già una riga innata conta una volta sola (dedup per `itemGrantKey`). Oggetto non attivo (non indossato/investito) = nessuna fonte. Nei dati ufficiali nessun oggetto con incantesimo concesso evoca un summon oggi: il caso reale è la copia personalizzata.
   - Fonti extra (oggetti con creatura fissa, Fearsome Familiar) invariate: `getExtraSummonSources`.
2. **Selettore**: menu incantesimo = solo quelli posseduti; rango = unione dei ranghi delle fonti dell'incantesimo scelto; elemento = fisso se tutte le fonti a quel rango lo fissano (menu disabilitato), ristretto agli elementi fissati se sono più di uno, libero se almeno una fonte a quel rango non lo fissa. Un solo valore = menu disabilitato. Cambiando incantesimo, un rango non ammesso scende al più vicino ammesso inferiore (altrimenti al più basso).
3. **Punti di apertura**: il modale compone le fonti (`composePickerSpellSources`); `SpellRow.tsx` nasconde il pulsante se l'incantesimo non è lanciabile; `SpellsPanel.tsx` invariato.
   - Tab Pet: tutte le fonti.
   - Riga innata (`lockSpell`): solo quella riga, rango ed elemento fissati.
   - Riga normale: tutte le fonti, partenza dalla riga; la riga non crea una fonte.
4. **Nessuna fonte**: il pulsante «Aggiungi evocazione» della tab Pet **non compare** (prima compariva sempre: non era già così). Se il selettore si apre lo stesso (fonte sparita mentre era aperto) mostra il messaggio `summonPicker.noSources` e nessun elenco. Con solo fonti extra si parte dalla fonte extra e il menu «Fonte» non offre «Incantesimi». `SummonPickerContent` senza `spellSources` (uso diretto, test) resta libero.

## Rilievi della revisione (applicati)

1. **Archetipi**: si leggono tutte le voci (`archetypeEntry` + `archetypeEntries`). Test: Guerriero con Wizard Dedication e Druid Dedication (Summon Animal nella seconda) → fonte `archetype` [1,2,3].
2. **Riga non lanciabile**: la riga di un incantesimo normale non crea più una fonte (`composePickerSpellSources`: solo la riga innata resta una fonte, perché è innata per definizione). `SpellRow.tsx` mostra «Summon…» solo se `getSummonSpellSources` contiene l'incantesimo. Test: Mago con Summon Animal solo nel libro → nessuna fonte e nessun pulsante; preparato → fonte e pulsante.
3. **`itemGrantedSpells`**: gli incantesimi che un oggetto aggiunge a `knownSpells` non contano nel repertorio (`addRepertoire` li salta): solo la fonte-oggetto, al suo rango. Test: Bardo con oggetto a rango 3 → una sola fonte [3]. Limite: se lo stesso incantesimo fosse anche davvero imparato dal personaggio, il repertorio non lo vede finché l'oggetto lo concede (i dati non distinguono i due casi).
4. **Test aggiunti**: archetipo spontaneo (rango base, `spellRanks`, sopra il massimo = niente), archetipo con distintivo, archetipo preparato, focus a 3/9/11 (ranghi 2/5/6), livello sceso con `heightenedSpells` sopra il massimo degli slot (sparisce, torna risalendo).
5. **Tab Pet**: se le fonti spariscono a selettore aperto, il selettore resta aperto e mostra `summonPicker.noSources` (prima si chiudeva).

## File

- `src/utils/summonSources.ts`: `SummonSpellSource`, `getSummonSpellSources`, `getSummonSourceSlugs/Ranks/Elements`, `composePickerSpellSources`.
- `src/components/desktop/SummonPickerModal.tsx`: prop `spellSources`, menu limitati, messaggio senza fonti; il modale calcola e compone le fonti.
- `src/components/desktop/PetsPanel.tsx`: pulsante solo con fonti.
- `src/i18n/en.ts`, `it.ts`: `summonPicker.noSources` (traduzione mia, non ufficiale).
- Test: `src/utils/summonSpellSources.test.ts` (13), `src/components/desktop/SummonPickerSources.test.tsx` (10); `SummonPickerModal.test.tsx` adattato (l'asserzione «Add summon» senza fonti diventa `not.toContain`).
- `docs/LEZIONI-AGENTI.md`: una riga.

Descrizione letta (AGENTS.md): il tratto summon (Player Core p. 360: l'incantesimo si lancia, quindi serve averlo; livello massimo per rango) è già in `summonRules.ts`; Summon Air Elemental: innato rango 5 fisso (`innateSpellSourcesAncestry.ts`).

## Prove (mappa sul brief)

- (a) Silfo L13: fonte `[summon-elemental, [5], air, innate]`; il contenuto ha spell e rango disabilitati, elemento aria disabilitato, righe = `filterSummonCandidates(..., 5, {element:'air'})`, tutte con tratti `elemental`+`air`, livello ≤ 5.
- (b) Air + Summon Animal preparato a 3: due fonti, animal `[3]`; menu incantesimo con le due voci; partendo dall'elementale con rango 3 passa a rango 5 + aria; dall'animale rango 3 disabilitato, nessun elemento.
- (c) Spontaneo con slot fino al 4: solo `[1]`, con potenziata a 3 `[1, 3]` (menu rango abilitato, 4 cade a 3); distintivo `[1,2,3,4]`.
- (d) Oggetto (Viper Arrow) con `spellSources=[]`: si parte dall'oggetto, nessun menu incantesimo, riga = Viper; con spell+oggetto il menu «Fonte» ha entrambe.

## Comandi

- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm test -- --run` sui test Summon (SummonPickerSources, SummonPickerModal, SummonSources, SpellsPanel.innateSummon, summonRules, sheetTabs, summonSpellSources): 150+ verdi.
- `npm run check:delegato -- --base origin/lavoro/k16-seguiti`: vedi sotto.

## NON verificato

- Nessun browser (come da brief). Non provato il clic reale: il rendering è statico, quindi il cambio di incantesimo con lo stato React (rango che scende al più vicino ammesso, elemento che segue) è provato solo sulla logica derivata (`initialSpellSlug`/`initialRank`), non con un clic.
- **Limite noto (accettato da Coord-A)**: archetipi (Dedication) preparati: l'app non salva gli slot preparati dell'entrata archetipo; si offre ogni rango con slot da quello dell'incantesimo in su. Può essere più largo del reale.
- **Seguito (accettato da Coord-A «per ora»)**: uno slot preparato già speso (`expended`) conta ancora come fonte (come nel calcolo di `hasSummonSpell`).
- Oggetti: provato solo con copie personalizzate (nei dati ufficiali nessun oggetto con incantesimo concesso evoca un summon). L'elenco degli oggetti attivi segue `activeEquipment` (voci concesse inattive escluse).
- Cantrip/focus con rango sotto il minimo dell'incantesimo: non sono fonti.

## Da ricontrollare nel browser

- Sheet Cineticista/Silfo L13 con Summon Air Elemental → tab Pet → «Aggiungi evocazione»: incantesimo Summon Elemental, rango 5, elemento Aria, tutti disabilitati; elenco solo elementali dell'aria fino al livello 5. A 1440 e 375 px.
- Stesso PG con Summon Animal preparato a rango 3: il menu incantesimo ha due voci; passando dall'una all'altra rango ed elemento cambiano.
- Druido/Bardo con Summon Animal nel repertorio: menu rango con i soli ranghi del repertorio.
- PG senza nessuna fonte con la tab Pet visibile (es. con un Pet normale): nessun pulsante «Aggiungi evocazione».
- Riga innata Silfo (tab Incantesimi → Innati) → «Summon…»: invariata (tutto bloccato).
- Riga di incantesimo normale (repertorio) → «Summon…»: parte dalla riga; l'altra fonte, se c'è, è selezionabile.
