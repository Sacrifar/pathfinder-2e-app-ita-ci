# SR5: scelte di talento che il motore non consuma (B107, B108, B109)

Delegato: sessione SR5, coordinatore Coord-A. Branch di base `lavoro/seguiti-registro`. Data: 2026-11-15.

## Esito

| Punto | Esito |
|---|---|
| B107 Chronoskimmer Dedication | fatto: la sostituzione del tiro sull'iniziativa si applica quando il giocatore sceglie la modalità |
| B108 Golden Dragon's Bounty | fatto: il metallo scelto compare nel tiro dei danni dell'incantesimo fisico |
| B109 Attunement Shift | fatto (opzione A del coordinatore): scelta del terreno unica, effetti su di sé attivabili, promemoria per gli altri |

## B107 Chronoskimmer Dedication

Frase della description implementata: «**Stabilize your Timestream** (fortune) You don't roll initiative, and instead your initiative is equal to 10 + the modifier you would have used for initiative. **Destabilize your Timestream** (fortune) You don't roll initiative, and instead attempt a flat check DC 11. On a success, your initiative is equal to 19 + the modifier you would have used for initiative, and on a failure, your initiative is equal to 1 + that modifier.»

- Le tre modalità erano già selezionabili: la scelta compare tra le "scelte del momento" del pannello situazionale (`listFeatDailyPicks`, `kind: 'option'`, già coperto da `featOptionPicks.test.ts`). Mancava il consumo.
- Nuovo `src/utils/initiativeSubstitution.ts`: `getInitiativeSubstitution(character)` legge le regole `SubstituteRoll` sul selettore `initiative` del talento, il cui predicato è la scelta del talento stesso (`chronoskimmer-dedication:<modalità>`), e restituisce il valore che sostituisce il d20 (10 / 19 / 1). Generico: vale per ogni talento con la stessa forma di regola.
- `src/hooks/useInitiativeRoll.ts`: con una sostituzione attiva il tiro non lancia il d20: registra un'iniziativa a risultato fisso = valore + modificatore (compresi i modificatori opzionali armati), con l'etichetta della modalità (`situational.pickOption.<modalità>`, già in en/it). Il pulsante mostra il totale. Il risultato preparato del Battle Planner ha la precedenza. Il d20 fisico non si può inserire a mano (nuovo flag `fixed` usato da `CombatColumn` e `InitiativeRollControls`, prima solo `prepared`).
- Nessuna scelta = si tira normalmente; senza talento = nessuna opzione (quindi mai sempre attiva).
- Prova (`initiativeSubstitution.test.ts`, 5 test): stabilize → base 10; destabilize-success → 19; destabilize-failure → 1; senza scelta e senza talento → nessuna sostituzione; talento sopra il livello del personaggio non letto (poi riletto salendo di livello).
- Non fatto: la frase «if your initiative roll result is tied with an opponent's initiative roll, you go first» (`system.initiative.tiebreakPriority`). L'app non ha ordinamento dei pareggi nel tracker di iniziativa (nessun codice legge `tiebreak`): è un'estensione del tracker GM, fuori dall'area di questo compito.

## B108 Golden Dragon's Bounty

Frase della description implementata: «If the next action you use is to Cast a Spell that deals bludgeoning, piercing, or slashing damage, that damage is your choice of cold iron, silver, or steel for the purposes of weaknesses, resistances, vulnerabilities, and the like. At 14th level, adamantine is added to the list of metal choices.»

- `featDailyPicks.ts`: l'opzione `damage:material` è ora una "scelta del momento" (nessuna regola la legge come `<opzione>:<valore>`, quindi prima non veniva proposta): nuovo insieme `MOMENT_PICK_OPTIONS`. Il pannello offre ferro freddo / argento, e adamantio solo da livello 14 (il filtro per livello esisteva già: `suboptionAllowedAtLevel`). Senza scelta = lo spellshape non è usato.
- Nuovo `src/utils/spellDamageMaterial.ts`: `getSpellDamageMaterial(character, damage)` restituisce il metallo scelto solo se il danno dell'incantesimo contiene contundente/perforante/tagliente.
- `SpellsPanel.tsx` (`handleOpenDiceBoxForSpell`): il nome del tiro (danni e attacco) riceve il suffisso «(Argento)» ecc., in en/it (`situational.pickOption.silver` aggiunta; `cold-iron` e `adamantine` esistevano).
- Prova (`spellDamageMaterial.test.ts`, 7 test): opzioni 12 → [ferro freddo, argento], 14 → + adamantio; materiale restituito per danni B/P/S; nessuna scelta, danno non fisico o senza talento → nessun materiale; scelta salvata a 14 non letta a 12 e riletta a 14; talento sopra livello non letto; mai buff permanente né riga nella lista situazionale.
- Scarto tra testo e dati da segnalare: la description cita «cold iron, silver, or steel», le suboptions del JSON sono cold-iron / silver / adamantine (steel non c'è, e l'acciaio non è un materiale prezioso con debolezze comuni). Ho seguito il JSON. Non è modificabile qui (`src/data/pf2e/` escluso); se serve l'acciaio va aggiunto via errata.
- Non fatto: il tratto «metal» dell'incantesimo (solo etichetta; nessun sistema di tratti dell'incantesimo lanciato).

## B109 Attunement Shift (+ Geomancer Dedication): opzione A scelta dal coordinatore

Frase della description: «You alter your terrain attunement to a terrain that matches a trait of the spell you just cast. You thereby gain your terrain attunement benefit when you cast further spells with the same descriptor, instead of using the terrain you're actually in.» (e, per la Dedizione: «you gain the terrain attunement effect for that type of terrain»).

Il sistema di sintonia del Geomante non esisteva (la scelta del terreno di Shift e quella di Geomancer Dedication, `terrain-attunement`, non avevano consumatore). Fatto:

- **Una sola scelta del terreno**: `MOMENT_PICK_OPTIONS` (`featDailyPicks.ts`) include `terrain-attunement` e `attunement-shift`: nel pannello situazionale, "scelte del momento", compaiono i 9 terreni per la Dedizione e per Shift (etichette `situational.pickOption.<terreno>`, nomi come in `ranger.terrain.*`). `getTerrainAttunement` (`src/utils/geomancerAttunement.ts`) restituisce il terreno effettivo: la scelta di Shift vince su quella della Dedizione finché è impostata; azzerandola si torna al terreno della Dedizione. Un talento sopra il livello del personaggio non è letto (la scelta resta salvata).
- **Effetti su di sé, spuntabili e mai sempre attivi**: quattro effetti Foundry "Terrain Attunement" sono entrati nella libreria effetti (`effect-library.json`, attivabili dal pannello effetti come gli altri): Acquatico (nuoto = Velocità sul terreno), Montagna (resistenza fisica, esclusa l'adamantio, = rango), Pianura (PF temporanei = rango, impostati una volta all'attivazione come gli altri effetti con TempHP), Sotterraneo (scurovisione + percezione tellurica imprecisa a 4,5 m). Montagna e Pianura sono "con rango" (`rankable` per voce di libreria, nuovo campo; `level: 1` come rango minimo, perché l'item Foundry dice 2 ma un incantesimo di rango 1 dà 1). Nomi italiani "Sintonia con il Terreno (…)" in `NAME_IT_OVERRIDES`.
- **Barra "Sintonia con il terreno"** nel pannello Incantesimi (`SpellsPanel.tsx`, dopo la barra dei plasmaggi del Druido, stessa classe `wizard-spellshape-bar`, nessun CSS nuovo): compare solo con un terreno scelto; mostra terreno e tratto, il testo dell'effetto (EN/IT, distanze in metri) e, per gli effetti su di sé con libreria, un selettore del rango e un pulsante Attiva/Disattiva effetto. Gli effetti sui nemici (Artico, Deserto, Foresta, Palude: tiri salvezza, condizioni) e il volo del Cielo restano promemoria descrittivi (dipendono da bersagli e movimento che la scheda non traccia).
- Prova (`geomancerAttunement.test.ts`, 10 test): i due talenti offrono i 9 terreni come scelta; Dedizione = terreno; Shift sovrascrive e azzerandolo si torna alla Dedizione; senza scelta o senza talento nessuna sintonia; talento sopra livello non letto; testi in due lingue senza «ft»; Montagna rango 1 → resistenza fisica 1, rango 3 → 3, senza effetto attivo nessuna resistenza; Pianura rango 4 → 4 PF temporanei; Acquatico cambia la Velocità; Sotterraneo aggiunge percezione tellurica. Il test esistente "nessuna voce inerte" della libreria (`activeEffects.test.ts`) resta verde con le 4 voci nuove.
- Non fatto: l'attivazione automatica al lancio di un incantesimo col tratto giusto (la scheda non sa quale slot è stato speso né che terreno corrisponda: il giocatore accende l'effetto al rango); il ritorno automatico a 1 minuto dopo Shift (la scelta di Shift si azzera a mano, come le altre scelte del momento); il vincolo «spendi uno slot» dell'effetto.
- File fuori dall'elenco del brief toccati: `src/data/effect-library.json` e `src/data/effectLibrary.ts` (non sono in `src/data/pf2e/` né in `src/data/i18n/`; servivano per le voci di libreria).

## Da ricontrollare nel browser

1. Scheda desktop, PG con Chronoskimmer Dedication (livello ≥ 2): nel pannello situazionale, gruppo "scelte del momento", scegliere «Stabilizza il tuo flusso temporale»; nel blocco combattimento il pulsante dell'iniziativa mostra il totale (10 + modificatore), cliccarlo: nel registro dadi compare il totale senza d20, con la modalità nell'etichetta; l'icona dell'inserimento manuale è disattivata. Con «Nessuna scelta» il pulsante mostra «+mod» e tira il d20. Larghezze 1440 e 375 (mobile: controlli di iniziativa della tab Combattimento/Difesa).
2. PG con Golden Dragon's Bounty (livello ≥ 8) e un incantesimo con danno perforante/contundente/tagliente: scegliere «Argento» nel pannello situazionale, aprire il tiro dell'incantesimo: il titolo del tiro riporta «(Argento)». Con un incantesimo di fuoco non compare. A livello 14 l'elenco ha anche Adamantio.
3. PG con Geomancer Dedication (livello ≥ 2) e Attunement Shift (≥ 4), slot incantesimo: pannello situazionale → "scelte del momento": scegliere «Montagna» sulla Dedizione; nella scheda Incantesimi (desktop, 1440 e 375) compare la barra «Sintonia con il terreno» con il testo della resistenza e il selettore del rango; Attiva l'effetto con rango 3: nel pannello difese compare resistenza fisica 3 e il pulsante diventa Disattiva. Con «Pianura» rango 2 i PF temporanei diventano 2. Scegliere «Foresta» su Attunement Shift: la barra passa a Foresta (testo sui nemici, nessun pulsante); azzerando la scelta di Shift torna Montagna. Controllare che il testo della barra vada a capo senza sbordare a 375 px.
