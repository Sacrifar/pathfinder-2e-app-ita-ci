# SF2 L-j: strumento «localizeSpellDamage senza filtro cure» + bassa L-e (chiavi `k`)

## Esito
Fatto. Branch `lavoro/sf2-lj-danno` (da `lavoro/seguiti-finali-2` @ 62f888480). Hash: vedi messaggio al coordinatore. Nessun codice di produzione cambiato: solo test.

## Punto 1: test di repo `src/utils/spellDamageLocalizeScan.test.ts` (nuovo)
Rilevatore testuale (stile `storageWritesScan.test.ts`: sorgenti `.ts`/`.tsx` di `src`, test esclusi, commenti e `import` ignorati). Regola: ogni `localizeSpellDamage(...)` deve stare DENTRO le parentesi di un `stripHealingUntyped(...)` oppure essere in un elenco esplicito di eccezioni (file + numero ESATTO di chiamate + tipo + motivo). Sono errori anche i riferimenti non-chiamata (callback, alias, ri-esportazione) e le eccezioni obsolete.
Classificazione dei chiamanti (verificata riga per riga):
- **Filtrati, nessuna eccezione**: `SpellRow.tsx:159`, `SpellsPanel.tsx:482` (entrambi `stripHealingUntyped(spell, localizeSpellDamage(f, language))`).
- **Helper**: `GlobalDiceDisplay.spellTitle.ts` (localizza e filtra nella riga dopo) → eccezione `helper`.
- **Non incantesimo** (eccezione `non-incantesimo`, l'argomento non deve nominare `spell…`): `GlobalDiceDisplay.tsx` (2, armi), `WeaponOptionsModal.tsx` (3), `WeaponsPanel.tsx` (2), `browseData.ts` (1: la chiave `browse.damage` è prodotta solo per le armi, riga 166), `strikeData.ts`, `weaponDamageLabel.ts`, `impulseDamageTitle.ts`, `monkStances.ts`, `monsterTextIt.ts`, `qiSpellDamageTypes.ts` (etichetta di UN tipo di danno nel select, mai una formula).
- `spellText.ts` è solo la definizione (non una chiamata).
- **Chiamanti di incantesimi non filtrati trovati: nessuno.** Nessuna eccezione `TODO`.

Mutazioni (tutte annullate):
1. `const x = localizeSpellDamage(spell.damage, language);` aggiunta in `SpellRow.tsx` → ROSSO («SpellRow.tsx:158 localizeSpellDamage(spell.damage, language) non filtrata e fuori dall'elenco»).
2. In `WeaponsPanel.tsx:1043` argomento cambiato in `spellFake.damage` (file in eccezione, stesso conteggio) → ROSSO («eccezione 'non-incantesimo' ma l'argomento nomina un incantesimo»).
Il rilevatore ha anche test sintetici (annidato, multi-riga, variabile intermedia non riconosciuta, callback/alias/ri-esportazione, import multi-riga, definizione, commenti, namespace, `?.`).

## Punto 2 (bassa L-e): `GlobalDiceDisplay.manualRoll.test.ts`
Il controllo delle chiavi `k` guardava solo i nomi-identificatore: `{ 'k': ... }`, `{ ["k"]: ... }`, `` { [`k`]: ... } `` erano saltati in silenzio. Ora `propertyNames()` risolve identificatore, stringa, template senza sostituzioni, nome calcolato da letterale/costante/ternaria; un nome calcolato NON risolvibile (`[x]: ...`) finisce in `unresolved` (potrebbe valere `k`). Oggi nel componente non ci sono nomi calcolati: nessun falso positivo.
Mutazioni (annullate): `{ 'k': 'weapons.inesistente_lj' }` → ROSSO («chiave di etichetta «weapons.inesistente_lj» mancante in en.ts»; prima passava in silenzio); `` { [`k${attackNumber}`]: 'weapons.attack' } `` → ROSSO (riga 498, nome calcolato non risolvibile). Ripristinato con `git checkout` del solo file (il diff era solo la mutazione): 8 test verdi.

## Comandi eseguiti
- `npx vitest run src/utils/spellDamageLocalizeScan.test.ts` → 7 verdi (prima e dopo le mutazioni); con mutazione 1 e 2 → 1 rosso ciascuna.
- `npx vitest run src/components/common/GlobalDiceDisplay src/utils/spellDamageLocalizeScan.test.ts` → 5 file, 31 test verdi.
- `npx tsc -b` → pulito; `npx eslint` sui 2 test → 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2` → ESITO VERDE (3 file, tsc 0 errori, eslint 0 problemi; «area» saltata: nessun `--allow`, i soli file toccati sono i 2 test e il report).

## Non verificato
- Nessun browser (solo test). Il rilevatore è testuale: non segue una formula localizzata in una variabile e poi filtrata altrove (va in eccezione `helper`, come l'helper di GlobalDiceDisplay) e non conta le parentesi dentro stringhe.
- Suite completa non lanciata (compito mirato).

## Lezione nuova / Candidato hook / Candidato strumento
- Nessuna lezione nuova, nessun candidato hook.
- Candidato strumento: stesso schema per altri localizzatori «puri» usati su dati di cura/incantesimo (es. `localizeSpellDuration`/`localizeSpellArea` sul dato errato) solo se un bug lo mostra; oggi nessuno.

## Correttivo (rilievi del reviewer su spellDamageLocalizeScan.test.ts)
Solo `src/utils/spellDamageLocalizeScan.test.ts` + questo report. Test: 9 verdi (da 7).
1. **MEDIA, import con alias**: `blankImports` cancellava l'import e `lsd(...)` diventava invisibile. Ora `findAliasedImports` registra come `reference` ogni `import { localizeSpellDamage as x }` (anche su più righe, e per gli inoltri); il test sintetico ora pretende il rosso (prima `[]`). Aggiunti: alias su più righe, alias di `qiDamageTypeLabel`, `export { … as … }`, import senza alias ancora non-uso.
2. **BASSA, inoltri**: `localizeStanceDamageType` (monkStances.ts) e `qiDamageTypeLabel` (qiSpellDamageTypes.ts) sono in `DAMAGE_LOCALIZERS` e controllati come `localizeSpellDamage` (chiamata non filtrata fuori elenco, riferimento, argomento che nomina `spell…` in un file 'non-incantesimo'). Chiamanti attuali in elenco eccezioni: `MonkModal.tsx` (2, tipo di danno posture) e `SpellRow.tsx` (1, opzione del select tipo qi). Test sintetico dedicato.
3. **BASSA, `/*` in stringa**: `stripComments` è ora un unico passaggio che riconosce stringhe, template, commenti di riga e di blocco (stringhe ' e " finiscono a fine riga; `\` salta il carattere dopo, per regex come `/\//`). Test sintetici: glob `'../data/*.json'`, `'image/*'`, template con `/*`, apice in commento, regex con `\/\/` e `/'/`: la chiamata diretta dopo resta rilevata.

Mutazioni (tutte annullate con `git checkout` del file sorgente): (1) `import { localizeSpellDamage as lsd }` aggiunto in SpellRow.tsx → ROSSO (riga 6, «import con alias»); (2) `qiDamageTypeLabel(spell.damage, language)` aggiunto in SpellRow.tsx → ROSSO (argomento nomina un incantesimo + attese 1, trovate 2); (3) `const mutated = localizeSpellDamage(spell.damage, 'it')` subito dopo il glob `'…/class-features/*.json'` in witchSpells.ts → ROSSO (riga 29, fuori elenco). Prova che il vecchio `stripComments` l'avrebbe nascosta: NON eseguita sul sorgente reale (comando composto rifiutato dall'isolamento del worktree); coperta dal test sintetico del glob.

Comandi: `npx vitest run src/utils/spellDamageLocalizeScan.test.ts` → 9 verdi; `npx eslint` sul test → 0; `npm run check:delegato -- --base lavoro/seguiti-finali-2` → VERDE (tsc 0 errori, eslint 0; «area» saltata, nessun `--allow`).
Non verificato: suite completa; il rilevatore resta testuale (le parentesi dentro stringhe non si contano in `isInsideStripHealing`; una regex con apice o backtick non evitato in un template può ancora confonderlo).
Lezione nuova: nessuna. Candidato hook: nessuno.
