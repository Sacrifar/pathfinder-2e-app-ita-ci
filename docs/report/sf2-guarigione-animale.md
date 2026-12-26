# SF2 — Guarigione Animale: riga «1d8» contro tiro «3d8»

Branch `lavoro/sf2-guarigione-animale` (da `lavoro/seguiti-finali-2`). Fonte: `docs/report/qa-sf2-3-modali.md` righe 35 e 43-45 (P2b, bassa).

## Esito
Corretto. La riga della tab Incantesimi e il tiro danno ora coincidono: chierico L5 con Guarigione Animale → **3d8** in entrambi.

## Valore giusto (manuale)
- Player Core, sezione druido/ordini e incantesimi focus: «Focus spells are automatically heightened to half your level rounded up» (`PF 2e - Player Core.txt` riga 9876; stessa frase alle righe 7778, 9049, 12124, 14126). L5 → rango 3.
- Guarigione Animale (`src/data/pf2e/spells/focus/heal-animal.json`): 1d8 al rango 1, «Heightened (+1) The amount of healing increases by 1d8, and the additional healing for the 2-action version increases by 8» → rango 3 = 3d8 (1 azione). Il valore giusto era quindi 3d8: sbagliava la riga.

## Causa
- Tiro e dettaglio usano `getDisplayedSpellDamage` ([spellDisplayDamage.ts](../../src/utils/spellDisplayDamage.ts)), che alza da solo trucchetti e incantesimi col **tratto** `focus`.
- La riga ([SpellRow.tsx:215](../../src/components/desktop/SpellRow.tsx)) alzava da sola solo se `isCantrip || isFocusSpell`, dove `isFocusSpell` = presenza in `character.spellcasting.focusSpells`. Un incantesimo col tratto focus che sta altrove (nella QA era in uno slot di rango 1) restava a `spell.damage` base (1d8).
- Nota: `getSpellDamageRank` (bonus ai danni) già leggeva il tratto, quindi anche il rango dei bonus era coerente col tiro e non con la riga.

## Modifica
[SpellRow.tsx](../../src/components/desktop/SpellRow.tsx): quando la riga non è cantrip/focus-elenco usa `getDisplayedSpellDamage(spell, livello, heightenedLevel)` (stessa regola del tiro) al posto di `spell.damage`. Per uno slot già alzato esplicitamente (`heightenedLevel` valorizzato) il comportamento resta quello di prima; Soothe e gli incantesimi a slot senza tratto focus restano invariati.

## Test
`src/components/desktop/SpellRow.focusRank.test.tsx` (4 test, verdi):
- Guarigione Animale L5: riga fuori e dentro l'elenco focus = tiro = 3d8;
- Guarigione Animale L1: 1d8;
- Soothe L5 (slot rango 1): 1d10+4 invariato;
- trucchetto con danno L5: la riga mostra il dado alzato, uguale a `getDisplayedSpellDamage`.
Mutazione provata: rimettendo `spell.damage` il primo test diventa rosso («expected '1d8' to contain '3d8'»).

## Comandi
- `npx vitest run src/components/desktop/SpellRow.focusRank.test.tsx src/components/desktop/spellHealingRender.test.tsx`: 8/8 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 2 file: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: ESITO VERDE (residui, !important, i18n, dati, tsc -b, eslint; area saltata: nessun `--allow`).

## Non verificato / osservazioni fuori ambito
- Non provato nel browser (nessun dev server avviato).
- Osservazione (non toccata): Guarigione Animale a 2 azioni (+8 per rango, 30 ft) non ha il selettore azioni in app (`hasActionVariants` copre solo Force Barrage, Heal, Harm): la riga mostra solo la versione a 1 azione. Possibile seguito, di priorità bassa.

## Da ricontrollare nel browser
- Chierico (o druido ordine Animale) L5, tab Incantesimi: la riga di Guarigione Animale mostra 3d8 sia se è nell'elenco dei focus sia se è messa in uno slot; aprire il lancio dadi: «Tiro del danno: 3d8».
- Stessa scheda a L1: 1d8; un trucchetto a L5 e Lenire invariati.
