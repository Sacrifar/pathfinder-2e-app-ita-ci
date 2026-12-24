# Verifica del correttivo della #795 (claude/cert-l1)

Punta già revisionata `afe92e5b9`, punta nuova `0c2430681`. Il diff `git diff afe92e5b9 0c2430681 -- src` tocca tre file: `featActions.ts`, `rawFeatsReads.audit.test.ts` e `grantedFeatLevels.audit.test.ts`. Ho escluso le fusioni. Revisione in sola lettura: le prove sono girate in un worktree staccato nello scratchpad, poi rimosso.

## Esito: 0 alte, 0 medie, 0 basse, 0 cosmetiche. I quattro rilievi sono chiusi e nulla si allarga

| Rilievo della revisione | Stato | Prova |
|---|---|---|
| B1: `featActions.ts` in `ALLOWED` per tutto il file | **chiuso** | Il file è uscito da `ALLOWED`. Le 5 letture grezze sono tutte marcate `// feats-grezzo:` (righe 45, 82, 87, 90, 91) e motivate in modo giusto (indici sulla lista completa, voce aperta, voce da togliere). Le altre righe con `feats` sono commenti o la chiave `feats:` di un oggetto (riga 109), non letture. Togliendo il marcatore dalla riga 91 la guardia diventa rossa e indica proprio quella riga. |
| B2: `HeritagePick` duplicava `HeritageFeatPick` | **chiuso** | Il tipo è uno solo: `import type` da `HeritageFeatModal`. Ha gli stessi tre campi del tipo tolto (`feat`, `choices?`, `grantedItems?`). L'import è solo di tipo e sparisce nella compilazione, quindi non aggiunge codice né cicli a runtime (`importCycles` verde). |
| C1: spazio in «(pickHeritageFeat):passa» | **chiuso** | `grantedFeatLevels.audit.test.ts:460`. |
| C2: condizione sempre vera `heritageId === character.heritageId` | **chiuso** | Tolta da tutte e due le righe, il ritorno anticipato e `heritageChoices`. `heritageId` viene da `character.heritageId` due righe sopra, quindi le due versioni sono equivalenti. |

## La chiave `heritageChoices` non più scritta come `undefined`

**Prima:** `heritageChoices: heritageId === character.heritageId ? character.heritageChoices : undefined`. La condizione era sempre vera, quindi il valore era `character.heritageChoices`, già presente nello spread di `removeHeritagePickFeats(character)`, che fa `{ ...character, feats }` oppure restituisce `character`.

**Ora** la chiave arriva dallo spread. L'unica differenza: se il personaggio non aveva la chiave, prima ne nasceva una con valore `undefined`, ora non nasce. Il valore non cambia mai: la vecchia riga non poteva azzerare scelte esistenti.

Chi la legge (grep su `src` alla punta):
- **Lettori nel codice:** `activeRules.ts` (416, 434, 498, 1016), `backgroundPickedSkills.ts:175`, `dragonbloodRef.ts`, `grantedUnarmedStrikes.ts:431`, `originFeatPresets.ts`, `CharacterChoiceModal.tsx:46` (`|| {}`), `heritageChoiceMigration.ts:42` (spread di `undefined`, che non fa nulla) e `audit/backgroundHeritageChecks.ts:467` (`?? {}`). Passano tutti da `storedChoiceSelections(…, character.heritageChoices, …)`, con `?.`, `|| {}` o `?? {}`, quindi chiave assente e `undefined` danno lo stesso risultato.
- **`'heritageChoices' in`, `hasOwnProperty`:** nessun uso.
- **`Object.keys` sul personaggio:** l'unico elenco di chiavi è `ECHO_FIELDS` in `audit/backgroundHeritageLib.ts:151`. È un insieme di campi da ignorare nel confronto, quindi chiave presente o assente danno lo stesso risultato.
- **Serializzazione** (localStorage, esportazione, cloud): `firebaseSync.ts:52` passa da `JSON.parse(JSON.stringify(…))`, e JSON scarta le chiavi `undefined` in ogni caso. Il documento salvato è identico. Se mai, togliere la chiave è più sicuro con Firestore, che rifiuta i valori `undefined`.
- **`migrateCharacter`:** non tocca `heritageChoices` (grep: nessuna occorrenza).
- **Confronti nei test:** i file che chiamano `pickHeritageFeat` (`featActions.test.ts`, `CharacterSheetPage.featActions.dom.test.tsx`, `grantedFeatLevels.audit.test.ts`) non usano `toStrictEqual`. `toEqual` tratta allo stesso modo una chiave `undefined` e una chiave assente.

**Giudizio:** nessuna differenza osservabile.

## Nota, non un rilievo
Un modulo di `utils` ora dipende dal tipo di un componente. È la scelta chiesta dal rilievo B2 e non ha effetti a runtime. Se in futuro altri moduli di `utils` dovessero usarlo, il tipo potrebbe spostarsi in `featActions.ts`, con il componente che lo importa da lì.

## Comandi eseguiti (worktree alla punta, `maxForks=2`)

| Comando | Risultato |
|---|---|
| `rawFeatsReads.audit`, `importCycles`, `featActions.test`, `CharacterSheetPage.featActions.dom.test`, `grantedFeatLevels.audit` | 5 file, 246 verdi |
| `rawFeatsReads.audit` senza il marcatore della riga 91 | 1 rosso: `utils/featActions.ts (1 letture, es. riga 91 …)` |

**Non eseguiti:** suite completa, `tsc -b`, lint, `test:guardie`, browser. Il correttivo non cambia il comportamento a schermo, quindi non c'è nulla da ricontrollare nel browser.
