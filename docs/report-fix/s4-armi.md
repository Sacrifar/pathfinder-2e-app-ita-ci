# Lotto S4: armi (B041, B273)

## Esito
- **B041: non è un bug, già corretto.** Nessuna modifica al codice.
- **B273: già corretto per remove/grip/equip; chiuso il buco residuo dello stow** (logica inline nel pannello, senza test), ora estratta e provata.

## B041, Indebolito e Des del Ladro
- Regola (Player Core, condizione Enfeebled, `PF 2e - Player Core 1.txt` righe 34017-34019): penalità di stato pari al valore ai tiri e alle CD basati su Forza, inclusi i danni basati su Forza. Racket Thief (riga 12983): sul Colpo in mischia con arma finesse si può aggiungere il modificatore di Des al danno al posto di Forza. Con Des al posto di For il danno non è basato su Forza, quindi la penalità non spetta.
- Codice: `damageBreakdown.ts:301` usa `weaponDamageUsesStrength`, che restituisce false se `usesThiefDexDamage` (racket Thief, finesse in mischia, Des > For) e quindi `getDamagePenaltyParts` dà 0. Era già stato sistemato dal commit 389b6844 (lotto X).
- Test già presenti in `src/utils/damageBreakdown.test.ts` (righe 29-129): stocco di un Ladro Thief con For 10/Des 18 e Indebolito 2, danno invariato in riga e tiro; Thief con For migliore di Des, −2; racket Brutale, −2; longsword senza classe con For, −2; arco e arma da lancio. Non ho aggiunto test duplicati.

## B273, copie identiche in WeaponsPanel
- Rimozione, presa a due mani e "impugna una copia" usavano già `itemKey`/`matchesItemKey` tramite `src/utils/weaponInventory.ts` (con test). Lo stow era inline in `WeaponsPanel.tsx` e senza test.
- Aggiunto `stowWeaponCopy(equipment, key, enhancedName?)` in `src/utils/weaponInventory.ts`; `handleStowWeapon` ora lo usa (comportamento invariato: nome migliorato se l'arma è nota, altrimenti solo `wielded: undefined`).
- Test in `src/utils/weaponInventory.test.ts`: due spade lunghe con lo stesso id e instanceId diversi; riporre/rimuovere/cambiare presa della seconda lascia la prima identica (`toBe`); chiave legacy per id; chiave inesistente.

## File
- `src/utils/weaponInventory.ts` (+ `stowWeaponCopy`)
- `src/utils/weaponInventory.test.ts` (+3 test)
- `src/components/desktop/WeaponsPanel.tsx` (`handleStowWeapon` usa l'helper; import)
- `docs/report-fix/s4-armi.md`, `docs/LEZIONI-AGENTI.md`

## Comandi
- `npx vitest run src/utils/weaponInventory.test.ts src/utils/damageBreakdown.test.ts`: 23/23 verdi.
- `npx eslint` sui 3 file: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti`: VERDE (area, residui, stili, i18n, dati, tsc -b, eslint).

## Non verificato
- Suite completa (la lancia il coordinatore).
- Nessuna prova nel browser: lo stow con due copie reali non è stato cliccato.
- B273 resta in `docs/BUG-REGISTRO.md` come "aperto" (non toccato per istruzione): da chiudere dal coordinatore; B041 va marcato "non era un bug / già corretto da 389b6844".

## Da ricontrollare nel browser
- Scheda con due Spade lunghe identiche impugnate (aggiunte dal selettore armi due volte, una personalizzata con nome): "Riponi" sulla seconda lascia la prima impugnata e invariata; "Rimuovi" sulla seconda toglie solo quella; il toggle a due mani cambia solo la card cliccata.
- Ladro (racket Thief, Des > For) con stocco e condizione Indebolito 2: la riga danno non cala.
