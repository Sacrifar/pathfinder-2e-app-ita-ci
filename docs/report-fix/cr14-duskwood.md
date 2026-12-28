# CR14 — Duskwood → «Legno Crepuscolare» (UI italiana)

Decisione utente 2026-11-15: il materiale Duskwood in italiano è «Legno Crepuscolare»; l'inglese resta «Duskwood»; gli id/slug interni (`duskwood`) non cambiano.

## Esito
Fatto. In italiano il materiale (select di armi/armature/scudi), i nomi degli oggetti e le descrizioni mostrano «Legno Crepuscolare». Nessun file in `src/data/pf2e/`, `module` o `scripts` toccato.

## File cambiati
- `src/data/weaponMaterials.ts`: `CANONICAL_MATERIALS.duskwood.nameIt` = «Legno Crepuscolare» (era «Duskwood»); è il nome usato dal select di `ArmorOptionsModal`.
- `src/data/i18n/equipment.it.json`: nomi «Ramo / Legname / Violino di Legno Crepuscolare…» e descrizione `r9lPNhrvG69Ae88d` (testo + titolo/intestazione tabella «Oggetti in Legno Crepuscolare»).
- `src/data/i18n/equipment-combat.it.json`: 5 descrizioni di scudi/armature (scudo meteorico, Sankeit, scudo torre, scudo di grado standard).
- `src/data/i18n/feats.it.json`: elenco materiali di un talento («ferro freddo, legno crepuscolare, argento dell'alba…»).
- `src/data/weaponMaterials.test.ts`: due test nuovi (nome IT/EN del materiale e id invariato; nessun valore dei JSON i18n italiani contiene «duskwood»).

## Non modificati, voluto
- `armorMaterialOptions.ts`, `armorPenalties.ts`, `inventorArmor.ts`, `ArmorOptionsModal.tsx`, `types/character.ts`: «duskwood» compare solo come id interno o in commenti, nessun testo mostrato.
- `translations.ts`: non ha una sezione materiali, nulla da aggiungere.
- `spells.it.json` riga 3745: «Force Open Duskwood Door» è l'etichetta inglese dentro `@Check[...|name:...]` (come tutte le altre etichette di check, non tradotte); lasciata, il test la esclude.
- Test esistenti: nessuno asseriva «Duskwood» in contesto italiano, quindi nessuno da aggiornare.

## Da decidere / nota
- «Legname di Legno Crepuscolare» (Duskwood Lumber) è ripetitivo: applicata la sostituzione letterale del termine. Alternativa più naturale: «Legname Crepuscolare». Nel brief il termine è fissato, quindi non cambiato.
- Il materiale legacy `darkwood` resta «Legno Scuro» (voce distinta).

## Comandi
- `npx vitest run src/data/weaponMaterials.test.ts src/utils/armorMaterialOptions.test.ts src/utils/armorPenalties.test.ts` → verde (40 test, dopo la correzione del nuovo test).
- `npx vitest run src/data/weaponMaterials.test.ts src/data/i18n` → verde (29 test).
- `grep -rn -i duskwood src/data/i18n`: restano solo le chiavi inglesi `"Duskwood Branch/Lumber/violin…"` e l'`@Check` degli incantesimi.
- `npm run check:delegato -- --base lavoro/correzioni-rapide --allow …`: vedi messaggio al coordinatore (lanciato in background).

## NON verificato
- Suite completa, `tsc -b`, lint (li fa il coordinatore sullo stato integrato).
- Aspetto nel browser.

## Da ricontrollare nel browser
- Scheda in italiano → Opzioni armatura (armatura di legno, es. Armatura di Rattan): il select materiale mostra «Legno Crepuscolare (Liv. 11, 1400 mo)»; in inglese «Duskwood».
- Opzioni scudo/arma: stesso select, stessa etichetta.
- Navigatore equipaggiamento IT: cerca «Crepuscolare» → «Ramo di Legno Crepuscolare», descrizione del materiale senza «duskwood».
