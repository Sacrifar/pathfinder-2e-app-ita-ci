# Elemental Blast + Weapon Infusion: tipo di danno senza doppioni

## Esito
Corretto. Con Weapon Infusion il pannello Impulsi mostra **un solo** select «Tipo di danno» con i tipi dell'elemento (più Versatile Blasts) seguiti dai soli tipi fisici mancanti, ciascuno una volta. Senza il talento restano i tipi dell'elemento.

## Causa
Due select indipendenti: «Tipo di danno» (tipi dell'elemento) e «Tipo di danno infuso» (sempre bludgeoning/piercing/slashing). Per Aria compariva due volte «Tagliente»; per Terra/Metallo due fisici su tre erano ripetuti.

## Regola (JSON `elemental-blast`, `weapon-infusion`; manuale Rage of Elements)
Blast: tipo dell'elemento (Aria elettricità/tagliente, Terra contundente/perforante, Fuoco fuoco, Metallo perforante/tagliente, Acqua contundente/freddo, Legno contundente/vitalità). Weapon Infusion: «change the blast's damage type to bludgeoning, piercing, or slashing».

## Modifiche
- `src/utils/kineticistBlast.ts`: nuova `getBlastSelectableDamageTypes(element, versatile, weaponInfusion)` (elemento + fisici mancanti, ordine invariato; `getBlastDamageTypes` non cambia, quindi i default `types[0]` restano).
- `src/components/desktop/ImpulsePanel.tsx`: un solo select (aria-label «Damage type»/«Tipo di danno»); con il talento un tipo fisico scelto va in `infusionState.damageType` (come prima, quindi badge e icone invariati), gli altri in `blastDamageType` e azzerano l'infusione. Tolto il select «Tipo di danno infuso» (la chiave i18n `impulse.infusionDamageType` resta in en/it, ora non usata).
- Test: `kineticistBlast.test.ts` (fuoco 4 opzioni, aria/acqua, terra/metallo, Versatile, senza talento, nessun doppione), nuovo `ImpulsePanel.infusionDamageType.dom.test.tsx` (EN e IT, con e senza talento).

## Verifiche
- `npx vitest run` kineticistBlast + ImpulsePanel*: 5 file, 31 test verdi. `npx tsc -b` pulito.
- Browser (dev server proprio su 5182, fermato): fixture `E-cineta-weapon-infusion-L5.json` (Aria), 1440 e 375 px, EN e IT: opzioni Elettricità/Tagliente/Contundente/Perforante, nessun select infuso, scrollWidth 375 (nessun overflow).

## Non verificato
- Nel browser solo l'elemento Aria (nessuna fixture con Fuoco/Terra): Fuoco, Terra, Metallo, Acqua coperti dai test unitari.
- Nessun CSS toccato (nessuna sezione «Misure CSS» necessaria).

## Da ricontrollare nel browser
- Scegliere «Contundente» su Aria con Weapon Infusion: badge con icona e bottone danni mostrano il tipo; poi tornare a «Elettricità»: l'infusione si azzera.
