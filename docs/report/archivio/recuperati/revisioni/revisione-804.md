# Revisione PR #804 (bug-banco-2, Codex)

Diff `5f5303ee8..4440cd58f`, sola lettura sul codice. Regole verificate su JSON completo e manuali.

## Rilievi

### 1. MEDIA: ladro che ha cambiato racket, la finestra degli aumenti toglie l'aumento chiave alla conferma
`src/utils/boostActions.ts:107-118` (`getBoostSources`, ramo classe), insieme a `src/utils/recalcAbilitiesSkills.ts:132-133`.

Scenario riprodotto (test temporaneo sulla punta, poi rimosso):
- Scheda `Q29-ladro-rissoso-L5` con `classSpecializationId: 'racket_mastermind'` e aumento di classe salvato `'str'` (resto di quando era Rissoso).
- Sulla scheda `rogueClassKey` ripiega su Des: Des 19.
- Nella finestra la fonte di classe offre `['dex','int']` con **nessuna selezione**: `'str'` non è valida, le opzioni sono 2 e non c'è suggerimento. L'anteprima mostra Des 18.
- Premendo «Applica» senza toccare la classe: Des 18 e `abilityBoosts.class` salvato come `""`. Da lì `recalculateAbilityScores` non applica più nessun aumento chiave, perché la condizione `character.abilityBoosts?.class` è falsa e `rogueClassKey` non viene mai consultato. La CD resta su Des solo per il ripiego di `resolveClassKeyAbility`.

Prima della PR il ladro aveva una sola opzione (Des), quindi la finestra la selezionava da sola: la perdita è nuova.

Il pulsante «Applica» non è mai disabilitato. Anteprima e scheda non coincidono già all'apertura.

Correzione suggerita: in `getBoostSources`, con aumento salvato non valido, proporre `rogueClassKey(character)` come già si fa con il suggerimento psichico. Così finestra, anteprima e scheda concordano su Des, e l'utente può cambiarla. Test da aggiungere: «racket cambiato con chiave vecchia → la finestra propone Des, Applica non cambia i punteggi».

Sul ripiego `'dex'` in sé: è corretto. Il ladro ha Des come chiave di base (Player Core: il racket aggiunge un'alternativa, «You can choose X as your key attribute»; il Truffatore Mistico nel JSON della class-feature: «You can choose the spellcasting ability score… as your key ability score»). La scelta salvata resta nella scheda (builder-mode rispettato) e torna valida se si rimette il racket.

### 2. BASSA: il test sulla chiave vecchia non copre la finestra
`src/utils/boostActions.test.ts`, caso «al cambio di racket o Dedizione ignora la vecchia chiave anche nei punteggi». Controlla solo `recalculateCharacter`, non il giro finestra → Applica. Per questo il rilievo 1 resta verde.

### 3. BASSA: gradi delle Conoscenze della Dedizione dell'Animista scritti a mano, in due posti
`src/utils/recalcAbilitiesSkills.ts:437-445` (formula `match(when(gte(@actor.level,16),3),when(gte(@actor.level,8),2),1)`) e `animistApparitionCasting.ts:138` (stessa soglia per la classe, scritta a sua volta a mano).

La regola è corretta: War of Immortals, Animist Dedication, «trained… If you are 8th level, you are expert… if you are 16th level, you are a master… while attuned», livello del personaggio. I dati non possono guidarla: le `rules` del talento sono vuote. Verificato su Ladro + Dedizione con legame e sintonia: liv. 1 nulla (talento sopra il livello), 2-7 addestrato, 8 esperto, 16 maestro; senza sintonia nulla.

Unico appunto: le due soglie dovrebbero venire da una costante condivisa (o da `classAbilityProgressions`), così non possono divergere. Non blocca.

### 4. COSMETICA: messaggio fuori contesto nel libro delle formule
`src/components/desktop/CraftingPanel.tsx:950`. Con una ricerca senza risultati, la finestra «Aggiungi formula» mostra `crafting.noAvailableFormulas`: «Nessuna formula disponibile per questo slot». Lì non c'è nessuno slot. Meglio una chiave tipo «Nessuna formula trovata».

## Verificato e regge

- **Builder-mode**: nessuna scelta cancellata per livello. La Dedizione al liv. 1 sparisce e torna al 2 con legame e sintonia intatti. Le uniche cancellazioni seguono un cambio di scelta: un nuovo legame azzera la sintonia, e passando da Conoscenza a un'altra abilità si toglie `crossoverLore`. Sono sostituzioni, non tagli per livello. La chiave di racket salvata resta.
- **Kreighton**: JSON «choose two of the following skills: Arcana, Crafting, Lore (any one), Medicine, Nature, Occultism, Religion, or Society», reazione senza addestramento. Elenco `CROSSOVER_SKILLS` identico, le due caselle sono distinte, la Conoscenza è specifica, niente addestramento. Lo slug con l'apostrofo `kreighton's-cognitive-crossover` corrisponde al `LoadedFeat.id` reale (verificato con `getFeatById`).
- **Animist Dedication**: legame tra le apparizioni dell'animista, sintonia separata e facoltativa, Conoscenze con INT, massimo con le altre fonti. `getDedicationApparition` passa da `getEffectiveFeats` (livello, Archetipo Libero) e da `featIdMatches` (slug/_id).
- **Racket**: Rissoso/Vendicatore For, Mente Criminale Int, Canaglia Car, Ladro solo Des. Il Truffatore Mistico prende l'attributo dell'archetipo (Psichico Int/Car), senza archetipo solo Des. `characterSelections` invariato nei fatti: al cambio di classe la specializzazione è pulita, quindi resta solo Des.
- **Libro delle formule**: filtro prima della pagina, ricerca EN/IT senza accenti, pagina limitata tra i bordi, conferma solo per ID di catalogo non posseduti. Le chiavi i18n usate esistono in EN e IT, le classi CSS esistono in `crafting-formula-modal.css`.

## Comandi

- `git diff 5f5303ee8 4440cd58f`; lettura dei JSON di `animist-dedication`, `kreightons-cognitive-crossover`, `eldritch-trickster`, `thief`; manuale War of Immortals (righe 738, 2539-2542).
- Worktree temporaneo alla punta più un test di riproduzione: `npm test -- --run zzRepro804 boostActions featPlanChoices craftingFormulaBook --poolOptions.forks.maxForks=2` → 4 file, 47/47 verdi (la riproduzione stampa i valori, non fallisce). Worktree rimosso.

## Non verificato

`tsc`, lint, guardie e suite completa (il report di Codex dichiara la guardia `archetypeFixtureScan` rossa e poi corretta, senza rilanciare tutte le guardie dopo la modifica ai test). Niente browser.

ESITO: 4 rilievi (1 media, 2 basse, 1 cosmetica)
