# SR5b: scelte di talento che restavano salvate oltre il momento in cui valgono

Delegato: riserva-b4 (sessione sul branch `claude/vigilant-allen-5a616c`), coordinatore Coord-B. Seguito della revisione di SR5 (`docs/report-fix/sr5-opzioni-talenti.md`). Data: 2026-11-15.

## Esito

| Punto | Esito |
|---|---|
| 1. Golden Dragon's Bounty: il metallo si consuma | fatto |
| 2. Chronoskimmer: la scelta di iniziativa si azzera dopo il tiro | fatto |
| 3. Sintonia con il terreno: effetti esclusivi, barra con lo stato attivo | fatto |

Test mirati: `spellDamageMaterial`, `initiativeSubstitution`, `terrainAttunementEffect` (nuovo), `geomancerAttunement`: 4 file, 32 test verdi. `npx tsc -b` pulito, eslint sui file toccati pulito.

## 1. Golden Dragon's Bounty

Frase della description: «If the next action you use is to Cast a Spell that deals bludgeoning, piercing, or slashing damage, that damage is your choice of cold iron, silver, or steel for the purposes of weaknesses, resistances, vulnerabilities, and the like.»

- `spellDamageMaterial.ts`: nuova `clearSpellDamageMaterial(character)`: toglie dal `choiceMap` del talento la scelta `damage:material` (solo per i talenti attivi al livello corrente; sopra livello resta salvata, regola builder-mode). Restituisce lo stesso oggetto se non c'è nulla da togliere.
- `SpellsPanel.tsx` (`handleOpenDiceBoxForSpell`): quando il tiro dell'incantesimo ha preso un metallo (`damageMaterial`), subito dopo aver aperto la finestra dadi chiama `onCharacterUpdate(clearSpellDamageMaterial(character))`. L'etichetta «(Argento)» è già nei dati del tiro; l'incantesimo successivo non la ha più finché il giocatore non sceglie di nuovo.
- Prova (`spellDamageMaterial.test.ts`, 3 test nuovi): dopo un lancio con «Argento» la scelta è vuota (`listFeatDailyPicks(...)[0].value` indefinito, `getSpellDamageMaterial` indefinito, `choiceMap` vuoto) e si può scegliere di nuovo («Ferro freddo» → riletto); senza scelta o senza talento nulla cambia; talento sopra livello non toccato.
- Limite noto: il consumo avviene all'apertura del tiro dell'incantesimo (il punto in cui il metallo entra nel tiro), non alla pressione del singolo pulsante «danni» dentro la finestra dadi (quella parte sta in `GlobalDiceDisplay`, fuori area). Se si apre il tiro e lo si chiude senza tirare, la scelta è comunque spesa.

## 2. Chronoskimmer Dedication

Frase della description: «When you roll initiative, you can choose one of three options: either do nothing and roll initiative normally, stabilize your timestream, or destabilize your timestream and send it into intense fluctuations.» (modalità: «You don't roll initiative, and instead your initiative is equal to 10 + the modifier you would have used for initiative» / «attempt a flat check DC 11. On a success, your initiative is equal to 19 + the modifier ..., and on a failure, ... 1 + that modifier.»)

- `initiativeSubstitution.ts`: `InitiativeSubstitution` ha ora anche `flag` (la chiave della scelta nel `choiceMap`); nuova `clearInitiativeSubstitution(character)` che azzera la scelta in uso.
- `useInitiativeRoll.ts`: nuovo 4º parametro opzionale `onCharacterUpdate`; quando il tiro usa una sostituzione (pulsante dell'iniziativa), dopo aver registrato il risultato la scelta viene azzerata. Il tiro successivo è il normale d20, finché il giocatore non sceglie di nuovo. La regola vale per tutte e tre le modalità (la description le presenta tutte come scelta «when you roll initiative»), non solo per destabilize.
- **File fuori dall'elenco del brief toccati (una riga ciascuno)**: `src/components/desktop/CombatColumn.tsx` e `src/components/common/InitiativeRollControls.tsx` passano `onCharacterUpdate` all'hook; senza, l'azzeramento non può raggiungere il personaggio (i due chiamanti sono desktop e mobile). Nessun altro cambiamento in quei file.
- Prova (`initiativeSubstitution.test.ts`, 2 test nuovi): per `stabilize`, `destabilize-success`, `destabilize-failure`: dopo `clearInitiativeSubstitution` la scelta è vuota, `getInitiativeSubstitution` è indefinito (= il tiro successivo usa il normale d20) e una nuova scelta torna a valere; senza scelta l'oggetto resta lo stesso.
- Non cambiato: se l'iniziativa è il risultato preparato del Battle Planner o un tiro normale la scelta (non in uso) non viene toccata.

## 3. Sintonia con il terreno: effetti esclusivi

Frase della description (Attunement Shift): «You alter your terrain attunement to a terrain that matches a trait of the spell you just cast. You thereby gain your terrain attunement benefit when you cast further spells with the same descriptor, instead of using the terrain you're actually in.» (un solo attunement alla volta).

- Nuovo `src/utils/terrainAttunementEffect.ts`: `getActiveTerrainEffect(character)` (l'effetto di sintonia acceso, di qualunque terreno), `clearTerrainEffects(character)`, `activateTerrainAttunementEffect(character, terrain, rank, id)` che spegne ogni altro effetto di sintonia (anche uno vecchio dello stesso terreno o duplicati già salvati) e accende quello nuovo; un terreno senza effetto di libreria non cambia nulla; gli altri effetti attivi non sono toccati.
- `SpellsPanel.tsx` (`renderTerrainAttunementBar`): cerca l'effetto acceso su tutti i terreni; se c'è mostra «Effetto attivo: <terreno> (Rango N)» e il pulsante «Disattiva l'effetto» (spegne quello attivo, anche se il terreno scelto ora è un altro); se il terreno scelto ha un effetto e non è già quello acceso, il pulsante «Attiva l'effetto» (con il selettore del rango) lo accende sostituendo l'altro. Stringa nuova `geomancer.attunement.activeFor` in en/it («Effect on: {terrain}» / «Effetto attivo: {terrain}»; il nome del terreno è la chiave già esistente `situational.pickOption.<terreno>`).
- Prova (`terrainAttunementEffect.test.ts`, 5 test): con Montagna attiva (rango 3), attivare Pianura (rango 2) lascia attivo solo Pianura con il suo rango; cambiando il terreno di Attunement Shift da Montagna a Pianura la barra trova ancora l'effetto di Montagna, e attivando Pianura resta solo Pianura; duplicati salvati e riattivazione dello stesso terreno non accumulano; gli effetti estranei restano e un terreno senza effetto (Artico) non cambia nulla; tutte le coppie di terreni con effetto si sostituiscono a vicenda.
- Non fatto: lo spegnimento automatico dell'effetto vecchio nel momento in cui si cambia la scelta del terreno nel pannello situazionale (la scelta si cambia in `SituationalPanel`/`setFeatDailyPick`, fuori area). L'effetto vecchio resta acceso e visibile nella barra (con «Disattiva») finché non si accende quello nuovo o lo si spegne a mano; mai due insieme.

## Aggiunta: `geomancerAttunement.test.ts` rosso sulla punta di `lavoro/seguiti-registro`

Causa (ipotesi forte, non riprodotta nel worktree del coordinatore): bundle dati non aggiornato. `getTerrainEffectDef` legge `src/data/effect-library.json` (voci `{category, path}`) risolvendole nel bundle `src/data/generated/pf2e-data.generated.js`, che è gitignorato e si ricrea solo con `npm run generate:pf2e-data`. SR5 (`7eb87130`) ha aggiunto 4 voci «Terrain Attunement» alla libreria: con un bundle generato prima di quel commit le voci non si risolvono e `getTerrainEffectDef` dà undefined per Acquatico, Montagna, Pianura e Sotterraneo (i 4 test rossi). Nel mio worktree (merge di `lavoro/seguiti-registro` + `generate:pf2e-data`) il bundle contiene le 4 voci (8 occorrenze del nome) e il file è 10/10 verde (rieseguito dopo i miei cambi).
Nessun codice o test modificato: le asserzioni restano com'erano. Rimedio per il worktree rosso: `npm run generate:pf2e-data`, poi `git checkout public/assets/themes`, e rilanciare il file. Se resta rosso dopo la rigenerazione, la causa è altra: scrivermi l'output dell'errore. Lezione aggiunta a `docs/LEZIONI-AGENTI.md`.

## Da ricontrollare nel browser

1. PG con Golden Dragon's Bounty (livello ≥ 8) e due incantesimi con danno perforante/contundente/tagliente: nel pannello situazionale scegliere «Argento», aprire il tiro del primo incantesimo (titolo con «(Argento)»), poi aprire il tiro del secondo: titolo senza «(Argento)» e la scelta nel pannello situazionale è tornata su «Nessuna scelta». 1440 e 375 px.
2. PG con Chronoskimmer Dedication: scegliere «Destabilizza (successo)», cliccare il pulsante iniziativa (registro dadi: totale 19 + mod); il pannello situazionale mostra «Nessuna scelta» e un secondo clic tira un d20 normale. Anche dal pulsante mobile (tab Combattimento/Difesa) a 375 px.
3. PG con Geomancer Dedication + Attunement Shift (scheda Incantesimi, 1440 e 375): scegliere «Montagna», Attiva a rango 3 (barra: «Effetto attivo: Montagna (Rango 3)»); cambiare la scelta del terreno su Attunement Shift in «Pianura»: la barra mostra ancora l'effetto di Montagna con «Disattiva l'effetto» e «Attiva l'effetto» per Pianura; attivarlo: resta solo Pianura (nel pannello difese la resistenza fisica sparisce, PF temporanei = rango). Controllare che la riga con stato e pulsanti vada a capo senza sbordare a 375 px (nessun CSS toccato: classe esistente `wizard-spellshape-bar`).
