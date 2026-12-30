# SR19b — tradizione negli effetti custom di attacco/CD degli incantesimi (editor)

Base: `lavoro/seguiti-registro` (d4642245). Nessun push, nessun browser. Chiude il limite di SR19 («l'editor non espone la tradizione»).

## Esito

- [CustomEffectEditor.tsx](../../src/components/desktop/CustomEffectEditor.tsx): per gli effetti «Set Proficiency» con categoria `spell-attack` o `spell-dc` compare una select «Tradizione» con: nessuna (default: agisce sul blocco come prima), arcana, divina, occulta, primordiale (nomi dalle chiavi `traditions.*` esistenti; l'italiano di `traditions.primal` è «Primordiale», non «primeva»: l'ho lasciato come nel resto dell'app). Il valore è salvato nel campo `name`, che `customSpellTradition` (customEffects.ts) già legge. «Nessuna» toglie `name`. Cambiando categoria fra attacco e CD la tradizione scelta resta; verso le altre categorie `name` si azzera come prima.
- Nuovo helper puro [customEffectTradition.ts](../../src/utils/customEffectTradition.ts): `spellTraditionOf` (effetto → voce della select, «nessuna» se `name` manca o non è una tradizione), `withSpellTradition` (voce → effetto), `isSpellProficiencyCategory`, `SPELL_TRADITION_OPTIONS`.
- Stringhe nuove in `en.ts` e `it.ts`: `customPackUi.spellTradition` («Tradition»/«Tradizione»), `customPackUi.spellTraditionNone` («None (the spellcasting entry)»/«Nessuna (il blocco di lancio)»).

## Prove ([customEffectTradition.test.ts](../../src/utils/customEffectTradition.test.ts), 5 test)

«occulta» → `name: 'occult'`; «nessuna» → nessun `name` (anche partendo da `divine`); un effetto con `name: 'divine'` (o `'Occult'`) si riapre con «divina» («occulta»), senza `name` o con un valore non tradizione («will») con «nessuna»; ogni voce fa il giro scrittura → lettura; un effetto scritto dalla select con «divina» alza davvero la fonte divina di un Guerriero con Blessed One (esperta, `getTraditionProficiency`).
Verifiche: `npx vitest run customEffectTradition customSpellRankTradition CustomPackModal customPack archetypeLabels`: 5 file, 52 test verdi (archetypeLabels controlla anche l'allineamento en/it); `tsc -b`, eslint e `check:delegato`: esito nel messaggio al coordinatore. Suite completa NON lanciata.

## Resta aperto

Un effetto con tradizione non alza il blocco delle classi solo-focus (Campione, Monaco, Ranger): vedi SR19.

## Da ricontrollare nel browser

Desktop 1440 e mobile 375 px: Custom Pack → nuovo talento → effetto «Imposta competenza»: scegliendo categoria «spell-attack»/«spell-dc» compare la select «Tradizione» (default «Nessuna (il blocco di lancio)»); scegliendo «Occulta», salvando e riaprendo, resta «Occulta»; cambiando categoria da attacco a CD la tradizione resta, passando a «save» la select sparisce. Poi un PG con quell'effetto e un innato occulto + uno divino: tab Incantesimi/Innati, striscia occulta al grado dell'effetto.
