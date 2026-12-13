# SR8c — residui della revisione opus di SR8b (fonti degli incantesimi)

Base: `lavoro/seguiti-registro` (d8f69735, con SR17). Nessun push. Test: [spellSourcesResidui.test.ts](../../src/utils/spellSourcesResidui.test.ts) (11 test; prima della correzione 6 rossi, ora tutti verdi).

## (a) Ranger dal 9° senza warden spells (MEDIA) — corretto

`recalculateSpellcastingProficiency` ([recalcDefenses.ts](../../src/utils/recalcDefenses.ts)) riportava al grado neutro solo il Monaco senza qi; per il Ranger il blocco restava esperto al 9° anche senza warden spells (`ranger-expertise`: esperto «if you have warden spells»). Ora lo stesso ramo vale per «Ranger senza `hasWardenSpells`». Differenza dal Monaco: senza alcuna fonte il Ranger resta **addestrato** (non non-addestrato), perché `focusOnlyCastingRank.test.ts` («Ranger keeps the class rank (trained) with or without warden spells») lo richiede e non l'ho riscritto: la prima versione del fix faceva scendere Ranger 1 senza fonti a untrained, test rosso, corretta con `noSource = 'trained'` per il Ranger.
- Prova: Ranger 9 + Blessed One + Efreeti Magic senza warden spells → blocco addestrato, innato arcano addestrato (`getSpellcastingStats({kind:'innate', tradition:'arcane'})` trained), «expert in spell DCs» NON soddisfatto, ricalcolo stabile. Ranger 12 stesso set: blocco addestrato, innato esperto (regola innata del 12°). Ranger 9 con Initiate Warden: blocco esperto, fonte `class` primale/Sag/esperta. Ranger 9 con warden + Blessed One: Lay on Hands addestrato, innato esperto. Monaco 9 senza qi addestrato, Campione 9 esperto invariati.
- Effetti a valle (nessun codice toccato, seguono il blocco): `innateSpellStats.ts` `hasFocusCasting` e `prereqValidator.ts` `bestSpellcastingRankIdx`.

## (b) Qi spells di Student of Perfection su un non-Monaco (MEDIA-BASSA) — corretto

[spellSources.ts](../../src/utils/spellSources.ts) `focusFeatSourcesOf`: la condizione `!base.some(s => s.kind === 'class')` è sostituita da «la classe non è il Monaco». Prima, un Campione (o un Mago) con la dedica e Qi Spells aveva la fonte di classe e i qi spell venivano letti dalla classe (divino/Car, arcano/Int).
- Prova: Campione 5 + Student of Perfection + Qi Spells → Inner Upheaval `focus-feat:Qi Spells` occulto/Sag (la fonte di classe divina/Car del Campione resta a parte); Campione 10 + Perfect Ki Expert → occulto esperto, classe divina esperta (Campione 9); Mago 5 con la stessa dedica → occulto/Sag/addestrato; Monaco 9 con Qi Spells resta sulla classe (divino/Sag).

## (c) Campione con una dedica da incantatore (BASSA) — corretto

`hasClassSource` era falso con `sc.archetypeCasting` (il blocco appartiene alla dedica) e il Campione perdeva la fonte di classe. Nuova `focusOnlyClassSourceBesideDedication`: con il blocco di una dedica, una classe solo-focus che ha davvero la sua fonte (`hasFocusOnlyClassSource`: Campione sempre, Monaco con qi, Ranger con warden) ricostruisce la fonte `class` da una tabella (tradizione/caratteristica) e dal grado della progressione di classe (`getSpellcastingProficiencyAtLevel`), non dal blocco. La fonte della dedica resta a parte.
- Prova: Campione 9 + Wizard Dedication → `class` divina/Car/esperta, Lay on Hands da lì; la dedica arcana/Int è una fonte separata; un Guerriero con la stessa dedica non ha fonte di classe.
- Scelta mia: ho esteso la ricostruzione anche a Monaco con qi e Ranger con warden spells (stesso difetto, stessa funzione); la tabella è duplicata da `FOCUS_ONLY_CLASS_CASTING` di `recalcSpells.ts` perché `recalcSpells` importa `spellSources` (ciclo) e il file è fuori dall'ambito del brief. Da unificare in un secondo momento.

## (d) Limiti noti, NON corretti

- Time Mage su Chierico + Wizard Dedication prende la tradizione della classe e non quella del prerequisito (voce del registro `followsClassCasting`: segue `class`, altrimenti la prima `archetype`).
- Ranger Vindicator con una dedica da incantatore: la fonte di classe ricostruita è primale invece di divina (il blocco normale ha l'override `isVindicator` in `recalcSpells`).

## Verifiche

- `npx vitest run spell innate focus ranger monk champion seguiti prereq recalc archetype dedication`: 111 file, 1360 test verdi (inclusi `focusOnlyCastingRank`, `spellSources`, `spellPanelStats`, `seguitiR1`).
- `npx tsc -b` pulito; eslint e `npm run check:delegato -- --base lavoro/seguiti-registro`: vedi esito nel messaggio al coordinatore.
- Suite completa NON lanciata; nessun browser.

## Da ricontrollare nel browser

Ranger 9 senza warden spells + Blessed One + Efreeti Magic: tab Incantesimi, Innati striscia arcana addestrata, Focus striscia divina addestrata; Campione 9 + Wizard Dedication: tab Focus striscia divina/Car/esperta.
