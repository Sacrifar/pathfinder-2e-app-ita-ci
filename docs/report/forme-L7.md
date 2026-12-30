# Forme L7, parte 1: dadi di danno extra e resistenze legate alla scelta

Branch `claude/forme-L7` (da `origin/lavoro/effetti-stampa-forme` 3e294b7ca). Tre commit, nessun push. Coordinatore: Coord-A.

## Esito

Fatti i due punti. `npx tsc -b` pulito, eslint sui file toccati pulito, test verdi: `battleForms.test.ts` (40), `battleFormView.test.ts` (26), `battleFormTab.test.ts` (13), `BattleFormTab.test.tsx` (11).

## Punto 1: `DamageDice` agganciati agli attacchi della forma

Frasi della `description` che il punto implementa:
- Animal Form (Snake): «Melee 1 fangs, Damage 2d4 piercing plus 1d6 poison» (2d6 dal rango 5, `ternary(gte(@item.level, 5), 2, 1)`).
- Insect Form (Scorpion): «Melee 1 stinger, Damage 1d8 piercing plus 1d4 persistent poison».
- Dragon Form: «jaws, Damage 2d12 piercing plus 2d6 damage of the same damage type as your Dragon Breath».
- Demon Form (Babau): «all Strikes deal 2d6 additional precision damage to» il bersaglio sguarnito; Dinosaur Form (Triceratops): «horn, Damage 2d8 piercing, plus 1d6 bleed on a critical hit».

Dati (`src/data/battleForms.ts`):
- `BattleFormDef.damageDice` (regole `DamageDice` dell'effetto): selettore `fangs-damage` → colpo `fangs`; `strike-damage` e l'id dell'effetto (`{item|_id}-damage`) → ogni colpo della forma; numero di dadi come formula sul rango; tipo di danno anche come template sulla scelta (Dragon Form: tipo del soffio).
- `ResolvedBattleForm.damageDice` (da `getBattleFormAtRank`): i dadi di un'altra opzione (predicato `elemental-form:metal`...) cadono; un tipo non risolto (nessuna scelta) fa cadere il dado; l'atomo `unarmed` vale; gli atomi `target:*` non si valutano ma finiscono in `target` (dado condizionale).
- Test: il selettore di ogni DamageDice di ogni forma/rango corrisponde a un colpo della forma (nessun dado orfano).

Vista (`battleFormView.ts`): ogni colpo ha `extras` con `kind`:
- `always`: nel danno (`damage.totalFormula` = base + extra; `damage.formula` resta il solo danno della forma);
- `persistent`: voce separata (veleno/fuoco persistente) con proprio tiro, fuori dal totale;
- `critical`: voce separata «Con un colpo critico», proprio tiro (Triceratops);
- `conditional`: dipende dal bersaglio (Babau/Levaloch/Kithangian: sguarnito, infiacchito, tratto animale): interruttore sulla tab, non attivo di default (regola «effetti da tavolo: testo o interruttore»); acceso, il dado entra nel pulsante dei danni.

Tab (`BattleFormTab.tsx` + `battleFormTab.ts`): riga del danno con gli extra sempre attivi («2d12+6 Perforante + 2d6 Fuoco»), righe separate per persistente/critico/condizionale, `getBattleFormDamageRollFormula` per il pulsante danni. Etichette del bersaglio da `gmCheat.cond.<x>.name` (EN/IT esistenti).

Prova (test): Snake rango 4 → zanne `…+1d6` veleno, rango 5 → 2d6; Bear → nessun extra, totale = base; Scorpion → persistente fuori dal totale; Dragon Form Cinder/Bog → 2d6 fuoco/acido alle sole fauci, nessuna scelta → nessun dado; Babau → condizionale + 1d6 spirituale sempre; Triceratops → critico.

## Punto 2: resistenze legate alla scelta

Dati: le regole `Resistance` fuori dalla regola BattleForm (`BattleFormDef.resistanceRules`) ora entrano nelle resistenze risolte, solo se il predicato regge con le scelte. Dragon Form: la resistenza «segue» il tipo di drago (come già per il tipo di danno del soffio) e la tradizione: «Tradition Resistance If the dragon's magical tradition matches that of your dragon form spell, you gain the listed ability: Arcane resistance 5 against magic; divine resistance 10 to spirit, vitality, and void; occult resistance 10 to mental; primal resistance 5 to physical damage». Demon Form: acido 10 solo per il Vloriak.

La tradizione dell'incantesimo (Foundry la legge da `parent:spellcasting:tradition:*`, il nostro stato non la conosce) è una scelta sintetica `spellTradition` aggiunta al `ChoiceSet` di Dragon Form (opzioni: Nessuna, Arcano, Divino, Occulto, Primordiale; «Nessuna» per prima = nessuna resistenza inventata). Con la fonte `untamed-form` (incantesimo primordiale del Druido) vale `primal` senza scelta e il selettore è nascosto.

Prova: Cinder + primal → fuoco 10 + fisico 5; Cinder + arcano → solo fuoco 10; Barrage + arcano → forza 10 + incantesimi 5; Delight + divino → spirituale/vuoto/vitale; Conspirator + occulto → mentale 10; senza scelta della tradizione (o «nessuna») → solo la resistenza del tipo; Vloriak → acido 10, Brimorak e nessuna scelta → no. Tab: «Fire 10, Physical 5» / «Force 10, Spells 5» / «Fire 10».

## Non in questo lotto (restano descrittivi, `battleForm.extrasNote` aggiornata)

- `Aura`: Element Embodied (Aria, Terra, Fuoco, Metallo, Acqua, Legno), Monstrosity Form, Nature Incarnate.
- `GrantItem` (soffio del drago e altre azioni concesse: Dragon Form, Monstrosity Form, Boar/Tiger Form) e `DamageAlteration` del soffio (tipo e +4d6 a rango 8).
- `AdjustStrike` (Cosmic Form: argento alla luna; Fey Form: ghost touch all'unicorno), `FlatModifier`/`Note`/`AdjustModifier`/`CreatureSize` degli effetti (Aberrant, Aerial, Angel, Daemon, Devil, Primal Herd...).
- Forme senza dati (Avatar, Familiar Form, Apex Companion...): restano `manualBattleForm`.
- Senza test dedicato: i `DamageDice` con predicato su scelta non elencati sopra (es. Cosmic Form `sun`, fuoco persistente) passano dalla stessa via e dal test «nessun dado orfano», ma non hanno un'asserzione propria.

## Decisioni da registrare / terminologia

- «Tradizione dell'incantesimo» (titolo del selettore), «Nessuna», «persistente», «Con un colpo critico», «Bersaglio:», «Tira», «Incantesimi» (tipo di resistenza `spells`, ≈ «contro la magia»). Termini già presenti nell'app (tradizioni, condizioni); `battleForm.extraSwitch` («Aggiungi al tiro dei danni») è definita in en/it ma al momento non è usata dalla tab (resta per un eventuale tooltip).
- Il dado solo critico non si somma al pulsante dei danni: ha il suo tiro (nessun raddoppio).
- I dadi con atomo `target:*` sono sempre un interruttore manuale (mai applicati da soli).

## Da ricontrollare nel browser (1440 e 375)

- Tab Forma con Animal Form (Snake) rango 4+ attiva: riga «Zanne» con «+ 1d6 Veleno» e pulsante danni con «+1d6».
- Insect Form (Scorpion): riga «+1d4 Veleno persistente» con pulsante «Tira 1d4» sotto il pungiglione.
- Demon Form (Babau): spunta «+2d6 Precisione / Bersaglio: Impreparato» sotto ogni colpo; da spuntata il pulsante danni include +2d6.
- Dragon Form (non Untamed): selettore «Tradizione dell'incantesimo» (Nessuna di default); scelta Cinder + Primordiale → riquadro Resistenze «Fuoco 10, Fisico 5». Con Untamed Form il selettore non compare.
- Le nuove righe riusano la classe `battle-form-strike-note`; nessun CSS toccato (`src/styles/battle-form-tab.css` fuori dai file del brief): se a 375 px la riga con spunta + testo + bersaglio va a capo male serve una regola `.battle-form-strike-extra` in quel file.

## Ritocchi (dopo la revisione)

1. **Interruttori legati alla forma** (`battleFormTab.ts`: `battleFormSwitchKey`, `getSwitchedOn`, `toggleSwitch`; `BattleFormTab.tsx`): lo stato è `{key, ids}` con chiave = anteprima/attiva + forma + rango + scelte (ordine delle scelte irrilevante). Un interruttore acceso sotto un'altra chiave conta come spento (gli id `<colpo>-<n>` si ripetono tra forme) e un `useEffect` azzera lo stato al cambio di chiave, anche tornando alla stessa forma. Test: stesso id in altra forma, rango, scelta, anteprima/attiva → spento; toggle acceso/spento.
2. **Atomi `target:` negati** (`battleForms.ts`): gli atomi sotto `not`/`nor` non sono più presi come condizione positiva; un dado che chiede un bersaglio «senza» qualcosa cade (il bersaglio è ignoto, non si può offrire come interruttore). Test con predicato sintetico: `not`, `nor`, `not` di `or` → nessun dado; positivi (anche in `or`) → condizionale.
3. **Persistente ×2 al critico**: nella riga del danno persistente compare «(×2 on a critical hit)» / «(×2 con un colpo critico)» (`battleForm.persistentCrit`, en e it). Regola PF2e: il danno persistente di un colpo critico raddoppia.
4. **Test di copertura del catalogo** (`battleForms.test.ts`): per ogni forma, ogni regola `DamageDice` e `Resistance` grezza è stata letta (conteggi uguali) e non ha campi sconosciuti; ogni atomo di predicato è noto (scelte della forma, `target:`, `unarmed`, tradizione) e gli operatori sono solo or/and/not/nor; ogni dado si risolve a ogni rango. Esito: **verde, nessun caso reale non interpretato** tra le 74 forme (nessun bracket, `gte`/`parent:level`/`item:` o `exceptions`/`doubleVs` nelle regole `DamageDice`/`Resistance` fuori da `BattleForm`). Le regole che usano `parent:level` stanno solo in `DamageAlteration` di Dragon Form (non in lotto, già elencate).
5. **`battleForm.extraSwitch`**: ora è il `title` dell'etichetta dell'interruttore condizionale (test sul markup).
6. Report: «spirito»→«spirituale», «vitalità»→«vitale» (come `damage.spirit`/`damage.vitality` in it.ts).

Da ricontrollare nel browser (1440/375): accendere l'interruttore di Babau, cambiare variante di Demon Form e tornare: spento; riga persistente dello Scorpione con la nota ×2.
