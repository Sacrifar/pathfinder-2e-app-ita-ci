# SF2-L11: regole incantesimi (aure senza level, «Evoca…» con preparati)

## Esito
Fatto (2 punti, un commit ciascuno) sul branch `lavoro/sf2-aure-evoca` (base `lavoro/seguiti-finali-2`, 4c9c93d68):
- `a0923a4c9` punto 1, aure: `@item.level`.
- `77237a178` punto 2, «Evoca…»: slot preparati spesi e archetipo preparato.

Decisione/limite da segnalare (punto 2): l'`archetypeEntry` NON traccia la preparazione per slot (solo `knownSpells` + `spellSlots {max, used}`), quindi «solo i ranghi degli slot dove è preparato» non è calcolabile per quel modello: per l'archetipo preparato offro i ranghi ≥ rango dell'incantesimo che hanno ancora uno slot libero. Dove la preparazione per slot esiste (`preparedSlots` del preparatore principale, anche quando la fonte è un archetipo che ha sostituito la lista, `archetypeCasting`) vale la regola piena. Se si vuole la preparazione per slot anche per `archetypeEntry` serve estendere il modello e la UI (compito a parte, non fatto).

## File e comportamento
Individuato il selettore: la logica dei ranghi offerti è in `src/utils/summonSources.ts` (`getSummonSpellSources` → `getCastingSummonSources`), non in `sheetTabs.ts`: `hasSummonSpell` di `sheetTabs.ts` decide solo la visibilità della scheda Pet e non l'ho toccata (nessun archetipo lì: non era nel perimetro; segnalo).

**Punto 1** — `src/utils/auraSelfEffects.ts` (+ `auraSelfEffects.test.ts`)
- Prima: ogni `@item.level` di un effetto d'aura diventava `@actor.level` (e, per gli oggetti, l'effetto veniva scartato).
- Verifica sui dati (script sul JSON di tutti i `Aura`): gli unici effetti con `@item.level` sono Aura Junction Fire/Water/Wood (Porte del Cineticista), Thermal Nimbus, Protector's Sphere. Le tre Porte dichiarano `level: "@actor.level"` → la sostituzione era GIUSTA (livello di chi emana l'aura = livello del PG). Thermal Nimbus è già scartato (legge `origin`); Protector's Sphere (aura emessa da un effetto, nessun `level`) non è nella libreria effetti, quindi non arriva alla scheda. Nessun numero sbagliato nei dati reali.
- Il codice però ignorava `aura.level`. Regola Foundry (`src/data/module/actor/base.ts:497`): `source.system.level.value = aura.level ?? source.system.level.value`; `rule-element/aura.ts` (afterPrepareData): per sorgente di tipo effetto il default è il livello di quell'effetto. Ora `auraEffectLevel()` risolve: `level` numerico → quel numero; `"@actor.level"` → livello PG; altra formula → effetto scartato («aura level formula the sheet cannot resolve»); assente → livello della sorgente se è un effetto, altrimenti livello proprio dell'effetto. Tolto lo scarto «oggetto con @item.level» (ora il valore è definito).
- Comportamento sui dati reali invariato (Water Gate: 2 al 5, 6 al 13).
- Test (`auraSelfEffects.test.ts`, describe «livello dell'effetto d'aura»): Water Gate con aura cinetica accesa → resistenza fuoco 2 al 5, 6 al 13; formule reali di Fire (max(1, floor(L/2))): 2/6, Water: 2/6, Wood (ternary 10/15): 1/2 al 5/13, con `level: "@actor.level"` verificato sul dato; casi sintetici: `level: 8` → `floor(8/2)`; assente da talento → `floor(1/2)`; assente da effetto di livello 6 → `floor(6/2)`; `@actor.level` invariato.

**Punto 2** — `src/utils/summonSources.ts` (+ `summonSpellSources.test.ts`)
- Preparatore principale: uno slot `expended` non è più fonte (anche con `altSpellId`).
- `archetypeEntry`/`archetypeEntries` con `spellcastingType: 'prepared'`: solo i ranghi con `used < max`. Spontanei (anche con `signature`/Animist), innati, focus, oggetti: invariati.
- Regola: Player Core, capitolo Incantesimi, «Preparing spells» (nel .txt `PF 2e - Player Core.txt` riga 22795, pagina indicata 296): «Your spells remain prepared until you cast them or until you prepare spells again. Each prepared spell is expended after a single casting, so if you want to cast a particular spell more than once in a day, you need to prepare that spell multiple times» (eccezione: i trucchetti).
- Casi limite coperti dai test (`summonSpellSources.test.ts`, describe «slot preparati spesi»): preparato a rango 1 e 2 con rango 2 speso → [1]; tutti spesi → nessuna fonte; nessuno speso → [1, 2]; due slot dello stesso rango uno speso → il rango resta; secondo incantesimo del Mago in slot speso → non conta; archetipo preparato rango 2 tutto speso → [1, 3]; tutti spesi → nessuna fonte; seconda dedizione (`archetypeEntries`); archetipo spontaneo invariato.

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/auraSelfEffects.test.ts src/utils/kineticistAuraJunctionSelf.test.ts src/utils/auraJunctionEffects.test.ts`: 37 passati.
- `npx vitest run src/utils/summonSpellSources.test.ts src/utils/summonSources.test.ts src/utils/sheetTabs.test.ts`: 111 passati. `SummonPickerModal.test.tsx` + `SummonPickerSources.test.tsx`: 37 passati.
- `npx tsc -b`: pulito. `npx eslint` sui 4 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: vedi sotto.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda → tab Pet → «Evoca…» con un PG preparatore (es. Mago) con Summon Animal preparato in più slot: spendere uno slot (cast) e riaprire il selettore, a 1440 e 375 px: il rango dello slot speso non compare; con tutti gli slot spesi l'incantesimo non è offerto da quella fonte.
- Un PG con Wizard/Druid Dedication (archetipo preparato) con Summon Animal tra i noti: dopo aver spento tutti gli slot di un rango, quel rango non è offerto.
- Scheda di un Cineticista con Water Gate + giunzione d'aura, aura cinetica accesa nel pannello situazionale, livello 5 e 13: resistenza al fuoco 2 e 6.

## Non verificato
- Nessun browser (non richiesto). Non ho lanciato la suite completa.
- Non ho verificato che il lancio di un'evocazione consumi lo slot (flusso a più passi): i test provano solo lo stato `expended`/`used` in ingresso.
- `hasSummonSpell` (visibilità scheda Pet) non considera gli archetipi né gli slot spesi: invariata.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: `archetypeEntry` prepared non ha preparazione per slot → il selettore «Evoca…» non può rispettare «preparato in quello slot» → estendere il modello (`preparedSlots` per voce d'archetipo) con UI, poi riallineare questo conteggio.
- Candidato hook: `cat >> file <<EOF` per aggiungere test → rimedio: Edit (l'hook l'ha bloccato al primo tentativo; già in lista breve).
