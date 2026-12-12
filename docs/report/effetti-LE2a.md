# L-E2a: mutageni, tonico, infuso ed elisir nella libreria degli effetti

Branch `claude/effetti-LE2a` (base `origin/lavoro/effetti-stampa-forme`, 16e8117d0). Commit: `24f335150` (libreria, errata, nomi, test), `1b82a04ca` (audit fedeltà del loader).

## Esito

14 voci nuove in `src/data/effect-library.json` (schema L-E1: voce `{category, path}` + nome IT + test), tutte provate in `activeEffects.test.ts` (attivata → il valore cambia nel ricalcolo; spenta → torna come prima).

| Voce | Cosa cambia sulla scheda |
|---|---|
| Mutageno Sanguigno (Inferiore / Moderato) | +1 / +2 oggetto a Tempra e Riflessi; +2 / +3 contro malattia, veleno, Affaticato come modificatore opzionale (stesso meccanismo della libreria per le regole con predicato) |
| Mutageno Sereno (Inferiore / Moderato) | +1 / +2 oggetto a Volontà, Percezione, Medicina, Natura, Religione, Sopravvivenza; −1 agli attacchi; +2 / +3 a Volontà contro effetti mentali (opzionale); −1 alla CD degli incantesimi come interruttore opzionale |
| Mutageno Teatrale (Inferiore / Moderato) | +1 / +2 oggetto ad Acrobazia, Artigianato, Esibirsi; +5 Velocità di stato; −1 a Percezione e Volontà; livello come competenza solo per le abilità non addestrate |
| Mutageno Energetico (Inferiore) | scelta energia: resistenza 5, debolezza 5 alle altre tre, +1 danno in mischia di quel tipo (opzionale) |
| Tonico Lenitivo | scelta qualità: guarigione rapida 1 / 3 / 5 / 10 |
| Infuso Zampa di Ragno (Inferiore / Moderato / Superiore) | Velocità di scalare 15 / 20 / 25; +1 / +2 / +3 oggetto ad Atletica solo per Scalare (opzionale, `action:climb`) |
| Elisir del Tocco Marino (Inferiore / Moderato / Superiore) | Velocità di nuoto 20 |

Frasi delle description implementate: «You gain a +1 item bonus to Fortitude and Reflex saves. This bonus improves to +2 when you attempt a save against an effect that has the disease trait, poison trait, or would give you the Fatigued condition.» (Sanguigno); «You gain a +1 bonus to Will saves and Perception, Medicine, Nature, Religion, and Survival checks. This bonus improves to +2 when you attempt Will saves against mental effects.» (Sereno); «If you're untrained in any of these skills, your proficiency bonus is equal to your level instead of +0.» (Teatrale); «You gain resistance 5 to the attuned energy type... Drawback You gain weakness 5 to the other three energy types.» (Energetico); «You gain a climb Speed of 15 feet and a +1 item bonus to athletics checks made to Climb.» (Infuso); «You gain a swim Speed of 20 feet.» (Elisir).

## Correzioni ai dati (errata, `EFFECT_RULE_FIXES` in `errataSystem.ts`; i JSON Foundry non sono toccati)

Le regole Foundry di tre voci non si applicavano giuste così com'erano:
1. **Teatrale**: la regola `proficiency` (valore = livello) sulle tre abilità veniva sommata come bonus anche a chi è addestrato (+10 a livello 10). Ora è una regola per abilità, valida solo se `not skill:<abilità>:rank:1` (non addestrata). `fixKnownEffectRules` ora ammette che una correzione restituisca più regole (`flatMap`).
2. **Sereno**: il «+2/+3 contro gli effetti mentali» è un `AdjustModifier` (upgrade) che la libreria non legge; diventa un secondo bonus di oggetto a Volontà con lo stesso predicato (come il bonus Sanguigno): i bonus di oggetto non si sommano, conta il più alto.
3. **Tonico Lenitivo**: le qualità erano UUID del compendio, che non coincidevano coi predicati `soothing-tonic:soothing-tonic-<qualità>` delle regole di guarigione rapida (guarigione rapida sempre vuota). Ora i valori sono gli slug.

Testi: 3 test in `fixKnownTypos.test.ts` (uno per correzione, con idempotenza).

## Parità con l'Alchimista (decisione del coordinatore)

Nel codice **non esiste alcun interruttore nel modale Alchimista per Sanguigno, Sereno, Teatrale, Energetico** (`alchemistMutagens.ts` ha solo i mutageni di classe Brawn/Brains/..., `alchemistPhysicalMutagens.ts` solo Bestial, Juggernaut, Quicksilver). Quindi per queste voci la libreria è l'unica fonte e non c'è un doppio conteggio da evitare. Test che copre il caso più vicino: lo stesso mutageno attivato due volte (due copie) vale una volta sola (bonus di oggetto, conta il più alto). Resta aperto il caso già esistente dei mutageni fisici: Juggernaut (Inferiore/Moderato) è già in libreria (prima di L-E2a) e ha il suo interruttore nel modale; non l'ho toccato (fuori dal brief), ma lo stesso discorso di doppio conteggio vale lì.

## Voci del brief NON aggiunte (e perché)

- **Mutageno Lingua d'Argento (Inferiore/Moderato)**: `AdjustDegreeOfSuccess` (fallimento critico → fallimento su Raggirare/Diplomazia/Intimidire/Esibirsi, fallimento → fallimento critico su Ricordare Conoscenze) e `ActiveEffectLike` con ChoiceSet (la creatura diventa non addestrata in un'abilità) non sono applicabili dalla libreria: aggiungere solo i +1/−2 darebbe un mutageno senza il suo svantaggio. Rimandata a L-E9 (AdjustDegreeOfSuccess). Test che lo documenta (`getEffectByName` undefined).
- **Mutageno Energetico (Moderato)**: il danno è un `DamageDice` (1d4), non una regola della libreria: rimandato a L-E6 (come da REPORT.md riga 573). L'Inferiore, con `FlatModifier` +1, c'è.

## Limiti dichiarati

- **Sereno**: la penalità «−1 per dado di danno di ogni arma, attacco senza armi **e incantesimo**» (`strike-damage`, valore `-@weapon.system.damage.dice`) NON è applicata (dipende dall'arma o dall'incantesimo; la nota originale diceva solo armi e attacchi senza armi: corretto nei «Ritocchi»; il ricalcolo scrive «Formula variable not found» in console). Resta nella descrizione della voce. In `loader.fidelity.baseline.json` ho segnato 1 regola ignorata per Sereno (Inferiore e Moderato); il resto delle regole ignorate sono dichiarate «volutamente» in `INTENTIONALLY_IGNORED` (RollOption → interruttore spell-dc; `melee-strike-damage` dell'Energetico → modificatore opzionale).
- **Sanguigno**: la penalità «1d6 sanguinamento quando subisci danni perforanti/taglienti» è solo una `Note`: non applicata (descrizione visibile).
- **Teatrale**: «Impreparato se in un round non spendi un'azione per Interagire/Esibirti/Passo/Falcata» non modellato (descrizione).
- **Durata Teatrale Moderato**: nel dato Foundry è 1 minuto (la descrizione non la dice); la libreria mostra quel valore.
- **Soothing Tonic**: la voce è unica, la qualità si sceglie con un menu (i label nuovi sono i valori `effects.choiceValue.soothing-tonic-*`).

## Terminologia italiana (nessun termine nuovo)

Tutti i nomi esistevano già in `src/data/i18n/equipment.it.json` (Mutageno Sanguigno/Sereno/Teatrale/Energetico, Elisir del Tocco Marino, Infuso Zampa di Ragno, Tonico Lenitivo + Inferiore/Moderato/Superiore/Maggiore). Una sola riga a mano in `NAME_IT_OVERRIDES`: `Soothing Tonic` → `Tonico Lenitivo` (la voce unica non ha un oggetto omonimo). Etichette UI nuove (menu qualità del tonico): «Qualità del tonico», «Inferiore (guarigione rapida 1)», «Moderato (… 3)», «Superiore (… 5)», «Maggiore (… 10)» in `it.ts`/`en.ts`. Da registrare nel glossario se si vuole: nulla di nuovo oltre a «Qualità del tonico».

## File toccati

`src/data/effect-library.json`, `src/data/effectLibrary.ts`, `src/data/errataSystem.ts`, `src/data/fixKnownTypos.test.ts`, `src/utils/activeEffects.test.ts`, `src/utils/effectSuggestions.test.ts` (conteggio item 40 → 54), `src/i18n/en.ts`, `src/i18n/it.ts`, `src/audit/loader.fidelity.audit.test.ts`, `src/audit/loader.fidelity.baseline.json`, questo report. Nessun file `alchemist*.ts` (nessuna deduplicazione necessaria).

## Verifiche

- `npx vitest run src/utils/activeEffects.test.ts src/data/fixKnownTypos.test.ts src/utils/effectSuggestions.test.ts` verde (81 test); più `src/data/allyBuffCatalog.test.ts` e gli altri test degli effetti.
- `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.
- `npm run audit:effects`: 15 file su 16 verdi; l'unico rosso è il ratchet di `loader.fidelity.audit.test.ts`, per **`effects/Benediction: 0 → 1`** (regola `Aura`, ignorata): è un residuo di L-E1 (già rosso sul branch di base, non toccato da me). Suggerimento: dichiararla in `INTENTIONALLY_IGNORED` come `'Benediction|unmapped-key|Aura'` (l'aura è per gli alleati; il lanciatore prende il +1 alla CA) oppure alzare la baseline. Dopo il mio commit restano solo quelle (le voci L-E2a sono a posto). Non eseguita la suite completa (da fare sull'integrato).
- `npm run check:delegato`: vedi in fondo.

## Da ricontrollare nel browser (1440 e 375 px)

1. Scheda → pannello effetti → «Aggiungi effetto» → cerca «Tonico»: la voce «Tonico Lenitivo» mostra il menu «Qualità del tonico» con le quattro qualità; attivandola la guarigione rapida compare (1/3/5/10 secondo la scelta).
2. Stesso pannello, «Mutageno Energetico (Inferiore)»: menu «Energia» (acido, freddo, elettricità, fuoco); attivato: resistenza alla scelta, tre debolezze.
3. «Mutageno Teatrale (Inferiore)» su un PG addestrato in Acrobazia: nessun +livello ad Acrobazia (solo +1), +livello alle abilità non addestrate.
4. Pannello situazionale con «Mutageno Sereno» attivo: compaiono +2 a Volontà (effetti mentali) e −1 CD incantesimi come voci attivabili.
5. «Infuso Zampa di Ragno»: Velocità di scalare in scheda e +bonus ad Atletica solo come voce attivabile per Scalare.

## Ritocchi (revisione di Coord-B)

Commit sul branch `claude/heuristic-joliot-74e88f` (base: `lavoro/effetti-stampa-forme` + `claude/effetti-LE2a`).

1. **Teatrale + Improvvisazione Senza Addestramento / Abilità Eclettica (M) — fatto.** Il `FlatModifier` di tipo `proficiency` degli effetti non è in `BONUS_TYPES`: diventava un buff senza tipo che si sommava all'Improvvisazione. Ora `recalcEffects.ts` marca quel buff con id `effect:<id>:<selettore>:proficiency` (`isEffectProficiencyBuff`), `calculateSkills` (`sheetStats.ts`) lo toglie dai buff e lo tratta come bonus di competenza: vale il più alto tra effetto, Abilità Eclettica (livello) e buff dell'Improvvisazione (che viene scartato se l'effetto lo eguaglia o supera). Prova (`activeEffects.test.ts`, livello 4, Artigianato non addestrato): Improvvisazione sola +2; Teatrale solo +4 (+1 oggetto); Teatrale + Improvvisazione +4 (+1), non +6; Teatrale spento → Improvvisazione invariata (+2); con anche Abilità Eclettica resta +4 (+1). Senza Teatrale nulla cambia.
2. **Elisir del Tocco Marino Moderato/Superiore: respirare sott'acqua (M) — fatto.** La frase è solo nella descrizione dell'oggetto, non nell'effetto Foundry (le voci in `effect-library.json` sono solo percorsi: non si modificano). Aggiunta in `errataSystem.ts` (`EFFECT_EXTRA_NOTES` / `effectExtraNote`): `effectLibrary.ts` accoda «You can breathe underwater.» alla descrizione EN (il «Testo originale (inglese)» del selettore) ed espone `noteKeys`; `effectDescribe.ts` aggiunge la riga localizzata fra le righe dell'effetto (`effects.note.breatheUnderwater`: «Puoi respirare sott'acqua» / «You can breathe underwater», nuova in `it.ts`/`en.ts`). Il Lesser non la riceve. Test: descrizione, `noteKeys`, righe IT/EN di `describeActiveEffect`, Lesser senza nota.
3. **Tonico Lenitivo (B) — fatto.** Il selettore (`EffectLibraryPicker.optionLabel`, e `MyAllyOffersSection`) usa già le chiavi `effects.choiceValue.<slug>`: il `label` inglese dei dati non è mai mostrato; nessuna correzione al selettore. Test nuovo: ogni qualità ha la stringa EN e IT. Commento in `errataSystem.ts` sul perché il predicato `parent:origin:item` viene scartato (la scelta è sempre manuale, non c'è un oggetto d'origine che fissa la qualità) e sul `label`.
4. **Nota del Sereno corretta**: la penalità «−1 per dado di danno» vale per armi, attacchi senza armi **e incantesimi** (e il −1 agli attacchi comprende i tiri per colpire degli incantesimi offensivi); vedi «Limiti dichiarati».

File: `src/utils/recalcEffects.ts`, `src/utils/sheetStats.ts`, `src/data/errataSystem.ts`, `src/data/effectLibrary.ts`, `src/utils/effectDescribe.ts`, `src/i18n/en.ts`, `src/i18n/it.ts`, `src/utils/activeEffects.test.ts`, questo report. `effect-library.json` non toccato (le voci sono solo percorsi; la correzione sta negli errata).

Comandi:
- `npm test -- --run` su `activeEffects`, `fixKnownTypos`, `effectSuggestions`, `sheetStats`, `__reference__/stacking`, `initiativeSkill`: 6 file, 192 test verdi.
- `npx tsc -b`: pulito.
- `npx vitest run src/audit/loader.fidelity.audit.test.ts --config vitest.audit.config.ts`: 10/11; resta rosso solo il ratchet per `effects/Benediction: 0 → 1` (residuo di L-E1, vedi Verifiche sopra: non toccato).
- `npm run check:delegato -- --base lavoro/effetti-stampa-forme`: **VERDE** (residui, stili, i18n, dati intatti, tsc 0 errori, eslint 0 problemi su 11 file; «area» saltata: manca `--allow`).

Non verificato: suite completa; nessuna prova nel browser (la riga «Puoi respirare sott'acqua» compare nell'anteprima e nell'elenco degli effetti attivi: da ricontrollare su 1440 e 375 px). L'abilità Lore non addestrata con Teatrale non è coperta (il mutageno agisce solo su Acrobazia/Artigianato/Esibirsi).
