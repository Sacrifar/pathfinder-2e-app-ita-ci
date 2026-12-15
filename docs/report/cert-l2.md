# cert-l2: estrazione di aumenti, abilità e scelte

## Esito

Fatto: le tre voci di L2 sono funzioni; la pagina e le cinque finestre le chiamano. È una rifattorizzazione: a schermo non cambia nulla. La tabella «regole e casi limite» non si applica (nessuna regola o numero toccato).

Ramo `claude/cert-l2`, da `origin/lavoro/migliorie-6` (`250aed13a`, contiene #794, #795, #796).

## File cambiati e comportamento

| File | Cosa fa |
|---|---|
| `src/utils/boostActions.ts` (nuovo) | Aumenti al 1°: fonti e limiti (`getBoostSources`), clic (`toggleBoostSource`, `toggleVoluntaryFlaw`, `buildAncestryBoostSource`), valori (`boostsFromSources`, `previewBoostScores`), `applyAbilityBoosts`. Livelli successivi: `getLevelUpBoostRules`, `toggleLevelUpBoost`, `applyLevelUpBoosts` |
| `src/utils/skillActions.ts` (nuovo) | Addestramento: `getSkillTrainingOffer`, `isSkillAlreadyTrained`, `toggleSkillPick`, `buildSkillTraining`, `applySkillTraining`. Aumenti di abilità: `getIncreasableSkills`, `getSavedSkillIncrease`, `getSkillRank`, gradi e tetto, `applySkillIncrease`, `applyExtraSkillIncrease` |
| `src/utils/choiceActions.ts` (nuovo) | Finestra delle scelte: `getChoiceSlots`, `narrowChoiceOptions`, `getVisibleChoiceFlags`, `canConfirmChoice`, `applyCharacterChoice`; il tipo `CharacterChoiceKind` (la finestra lo riesporta) |
| `src/pages/CharacterSheetPage.tsx` | I cinque comandi chiamano le funzioni; restano guardie e chiusura delle finestre |
| `AbilityBoostModal`, `LevelUpBoostModal`, `SkillTrainingModal`, `SkillIncreaseModal`, `CharacterChoiceModal` | Chiamano le funzioni; JSX, stato e momento del calcolo invariati |
| `src/pages/CharacterSheetPage.statActions.dom.test.tsx` (nuovo) | Finestre vere: stessi valori offerti e stessa scheda (mostrata e salvata) delle funzioni |
| `src/utils/boostActions.test.ts`, `skillActions.test.ts`, `choiceActions.test.ts` (nuovi) | Test delle funzioni, con la scheda in ingresso congelata per gli `apply*` |

## Come è stata provata l'equivalenza

1. Commit `854be17a8`: funzioni scritte, **pagina e finestre intatte**, confronto verde (31 casi). È il confronto col codice vecchio.
2. Commit `149e36c63`: pagina e finestre chiamano le funzioni; stesso confronto verde. I test esistenti collegati (finestre, piano, pagina, classi: 15 file, 160 test prima del lotto) restano verdi senza modifiche.
3. Dopo, il caso degli aumenti di abilità è stato esteso da una a tre schede (prova solo il collegamento, come ogni caso aggiunto dopo il passaggio).
4. Titoli, descrizioni, etichette, valori e **ordine** delle opzioni della finestra delle scelte, in italiano e in inglese, contro una copia del codice di prima: identici, per tutti i tipi (un test temporaneo, poi tolto). Il confronto con la pagina guarda i valori in inglese, non i testi.

Guasti di prova, poi tolti:

- l'abilità di Intelligenza non tolta ai livelli successivi, la casella 0 passata dalla pagina all'aumento aggiunto a mano, il livello non passato dalla finestra delle scelte: 11 test rossi;
- il taglio delle abilità di Intelligenza al 1° non salvato: 2 test rossi;
- il ritorno a «non addestrata» tolto (aumenti al 1° e ai successivi): **nessun test rosso, e non può esserci**. `recalculateCharacter` ricostruisce le abilità da zero, quindi quel ramo non ha effetto sulla scheda salvata. Copiato com'era, con un commento; i test sull'abilità «non addestrata» descrivono l'esito, non quel ramo.

Il confronto non vede un errore che stia **dentro** una funzione usata da tutte e due le parti del confronto: per quello ci sono i test delle funzioni.

Schede per funzione nel confronto con pagina e finestre:

| Funzione | Schede |
|---|---|
| aumenti al 1° | investigatore, guerriero/mago, psichico, cavaliere dell'unicorno (più investigatore con elfo, tre liberi, abilità da tagliare) |
| aumenti successivi | investigatore, cineta, guerriero/mago |
| addestramento | investigatore, guerriero/mago, cavaliere |
| aumento di abilità e aggiunto a mano | investigatore, guerriero/mago, psichico |
| finestra delle scelte | ogni tipo su una scheda sola (cinque schede in tutto) |

Schede: `Q19b-investigatore-L9`, `DC2-guerriero-mago-L5`, `Q21d-psichico-L14`, `A-guerriero-unicorn-rider-L2`, `E-cineta-weapon-infusion-L5`, `I4e-sangue-di-drago-forma-L18`, con campi aggiunti nel test dove nessuna fixture li ha (ABP, difetti volontari, stirpe elfo, background di tre aumenti liberi).

## Differenze rispetto al codice di prima (invisibili)

- La pagina **modificava la scheda in ingresso**: scriveva `proficiency = 'untrained'` su un oggetto di `character.skills` (aumenti al 1°) e faceva `delete` su `character.intBonusSkills` (livelli successivi). Le funzioni copiano, come chiede il brief (pure e immutabili). Il risultato salvato è lo stesso.
- Tolti i quattro `console.log` di `handleApplySkillIncrease` (in produzione erano già rimossi).

## Difetti dell'app trovati (copiati com'erano, non corretti)

1. **Aumenti al 1° e difetto volontario nella stessa conferma** (`src/utils/boostActions.ts:253`, `applyAbilityBoosts`): per decidere se un'abilità di Intelligenza di un livello resta, i posti sono calcolati con gli aumenti nuovi ma con `voluntaryFlaws` e `alternateAncestryBoosts` **vecchi**. Scenario: un difetto su Intelligenza messo insieme agli aumenti può cambiare se un mezzo aumento (18+) dà un posto. Trovato leggendo il codice, non riprodotto.
2. **Blocco inerte** (`src/utils/skillActions.ts:83`, `toggleSkillPick`): confronta il nome («Society») con le abilità di classe in minuscolo («society»), quindi sulle schede provate non scatta mai. A schermo non si vede: il pulsante è spento da un altro controllo.

## Comandi eseguiti

- Prima di toccare: 15 file di test collegati, 160 verdi.
- Confronto su pagina intatta e poi collegata: 31 verdi.
- Dopo il collegamento: 16 file (i 15 più il confronto), 191 verdi; i tre file di test delle funzioni, 21 verdi.
- `npx tsc -b`: pulito. `npm run lint`: 0 errori, 60 avvisi (quanti ce n'erano).
- `npm run test:guardie` su `149e36c63`: verde (principale 95 file e 5872 test in 295 s, audit 14 file in 183 s, isolati 3 file in 66 s). Le funzioni `apply*` nuove non fanno scattare l'audit dei talenti concessi. La punta differisce da `149e36c63` per il report, il caso esteso a tre schede, l'uso di `BoostRuleOptions` al posto di due forme scritte in linea e un commento.
- `npm run check:delegato -- --base lavoro/migliorie-6` (senza `--audit`): **verde** (16 file cambiati; `tsc -b` 0 errori, eslint 0 problemi su 13 file, fixture QA e 9 file di test cambiati verdi; «area» saltata, manca `--allow`).
- Advisor: due consultazioni, prima del codice e prima della consegna. La seconda ha chiesto i due guasti al 1°, il giro del caso esteso, il tipo unico e la prova delle etichette.

## Checklist

1. Test rosso prima del fix: **n.a.** Nessuna correzione; i test sono di equivalenza e nascono verdi. Alcuni visti rossi con guasti di prova (sotto).
2. Stringhe EN e IT: **n.a.** Nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: **n.a.** Nessun testo a schermo cambiato.
4. Slug e `_id`: **n.a.** Nessun confronto di identificativi nuovo.
5. Livello: **n.a.** La regola dei blocchi graduali e il tetto dei gradi sono spostati come erano.
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati salvati nell'inventario: **n.a.**
8. Desktop e mobile: **sì** per il codice (stesse finestre e stessi comandi); **non** visto nel browser.
9. Doppia applicazione: **n.a.**
10. Il report dice quello che fa il codice: **sì**, conteggi presi dai giri.
11. Regola dal manuale: **n.a.** Nessuna regola.
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **n.a.**
14. Test di tutta l'area: **sì**, i file di test che montano le cinque finestre e la pagina.
15. Tutte le strade dello stesso dato: **n.a.** Nessun valore cambiato.
16. Collisioni e doppioni: **n.a.**

## Test visti rossi prima del fix

Non c'è un fix. Visti rossi guastando apposta il codice, poi ripristinato:

- `CharacterSheetPage.statActions.dom.test.tsx`: i due casi «tolta l'Intelligenza, va via l'abilità che pagava», «aumento di abilità di un livello, e quello aggiunto a mano», `monkPath` 11 e 15, `abpSkill` 9, 13, 17 e «seconda del 20°»
- `boostActions.test.ts`: i due casi sull'abilità tolta ai livelli successivi

## Cosa NON è verificato

- Nessuna prova nel browser (la fa il QA).
- Suite completa, build e audit completi: li fa la CI.

## Da ricontrollare nel browser

Da importare in `#/characters`. A 1440 e 375, in IT ed EN; il risultato deve essere quello di prima del lotto.

1. `Q19b-investigatore-L9`, «Aumenti di caratteristica»: cambia un aumento libero e applica. Atteso: i punteggi in finestra sono quelli che compaiono sulla scheda.
2. `DC2-guerriero-mago-L5`, stessa finestra: come aumento di classe si scelgono solo Forza o Destrezza.
3. `Q19b`, aumento del 7° (graduale): togli Intelligenza, scegline un altro. Atteso: l'abilità presa con quel +1 (Artigianato) va via.
4. `Q19b`, «Addestramento»: togli una scelta, mettine un'altra, applica e riapri. Atteso: la scelta nuova è selezionata; quelle di classe e background sono spente.
5. `Q19b`, aumento di abilità del 3°: l'elenco non offre abilità già al tetto del livello; applica e riapri, la scelta è preselezionata.
6. `Q21d-psichico-L14`: cambia la mente subconscia dal piano. Atteso: l'aumento di classe segue la caratteristica della mente.
7. `Q19b`, lingue (scelta di tutte le caselle): una lingua presa in una casella non compare nelle altre.
8. `I4e-sangue-di-drago-forma-L18`, scelte del retaggio: cambia una scelta, conferma e riapri.

## Per chi usa le funzioni (L6)

- Sulle scelte di retaggio e background la finestra ordina le opzioni con `originOptionList`, `getChoiceSlots` no: stesso insieme, ordine diverso.
- Gli `apply*` non controllano la legalità: prima si chiede l'offerta (`getBoostSources`, `getLevelUpBoostRules`, `getSkillTrainingOffer` + `isSkillAlreadyTrained`, `getIncreasableSkills`, `getChoiceSlots` + `narrowChoiceOptions`).
- `toggleSkillPick` non blocca un'abilità già addestrata (difetto 2): controllare `isSkillAlreadyTrained`.
- Le caselle ABP di `getChoiceSlots` non hanno valori propri: li dà `narrowChoiceOptions`. Le scelte non controllano la classe della scheda.
- Restano fuori, perché già pure e in file non miei: Intelligenza (`applyIntBonusSkills`) e una sola lingua (`applyLanguageSlot` + `recalculateCharacter`, in `LanguagePickerModal.tsx`).

## Decisioni

- Nomi `apply*` per le funzioni di applicazione, come nel progetto; la guardia dei talenti concessi è stata rilanciata con le altre.
- `CharacterChoiceKind` vive in `choiceActions.ts`, la finestra lo riesporta: chi lo importa dalla finestra (`DesktopCharacterLayout`, fuori riga) non cambia.
