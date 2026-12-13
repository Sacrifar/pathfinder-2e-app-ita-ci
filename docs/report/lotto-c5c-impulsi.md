# Lotto C5c: divisione di ImpulsePanel.tsx

## Esito
Fatto, comportamento invariato. Branch `lavoro/lotto-c5c-impulsi` (da `origin/main` a47651fcb), nessun push. Test `ImpulsePanel*` e `kineticist*` verdi a ogni passo, nessuna attesa modificata, nessun import di test toccato.

Righe di `ImpulsePanel.tsx`: **1470 → 402 (−1068, −73 %)**.

| Passo | Commit | Cosa è uscito | Righe pannello |
|---|---|---|---:|
| 0 (prima) | — | — | 1470 |
| 1 | `d73b250ea` | `utils/impulsePanelState.ts`: raccolta e raggruppamento impulsi, colore/icona elemento, `formatModifier`, grado di competenza per livello, dadi dell'Esplosione (numero oggi duplicato in due punti) | 1261 |
| 2 | `c27a4b1d9` | `utils/impulseBlastDamage.ts` (`computeBlastDamage`, formula del danno dell'Esplosione, stesso ordine di `+=` e sostituzione dei dadi), `utils/impulsePanelState.ts` (parti di danno, formula iniziale, tiri a parte, Consume Power), `impulses/buildImpulseRollData.ts` (dati della finestra dadi: Esplosione, impulso, tiro a parte) | 1093 |
| 3 | `451b219c9` | `impulses/ImpulseStanceCheckbox`, `impulses/ElementStanceOptions` (le spunte delle posture, con flag `showConsumePower`: la card ha Consume Power, il dettaglio no) | 940 |
| 4 | `8f820d443` | `impulses/ImpulseProficiencyHeader`, `impulses/BlastCard` (card dell'Esplosione con tipo di danno, mischia, Weapon Infusion) | 584 |
| 5 | `53de51f76` | `impulses/BaseActionCard`, `impulses/ImpulseElementGroup`, `impulses/ImpulseActionButtons` (tiri a parte, «Attiva effetto»), `impulses/ImpulseDetailModal` | 402 |

Test nuovi: 14 casi in `impulsePanelState.test.ts` (7) e `impulseBlastDamage.test.ts` (7): dadi 1/2/3/5 ai livelli 1/5/9/17; d6 per aria e fuoco, d8 per gli altri; grado che cambia a 7/15/19; Ignite the Sun solo con talento e spunta; Rebirth in Living Stone; Alloy Flesh sostituisce il termine dei dadi; Living Bonfire presente a distanza al livello 5, assente in mischia e al livello 3; Consume Power nel modificatore piatto; chiavi dei tiri a parte; raccolta per livello e fallback sull'elemento del personaggio.

## Cosa resta nel pannello
Tutto lo stato (selezioni, opzioni dell'Esplosione, infusioni, tipo di danno, posture elementali), `useDiceRoller` (solo qui: i gestori scendono come props), i calcoli derivati per card (`fx`, `damageText`, `attackTotal`) e i gestori dei tiri. `ImpulseStanceCheckbox` è riesportato dal pannello (altri file lo importano da lì).

## Prova nel browser (dev server del worktree, porta 5293, `curl -sI` su un file nuovo → `text/javascript`)
Metodo: cattura dell'`outerHTML` di `.impulse-panel` e dei `.modal-overlay` PRIMA della prima estrazione e DOPO l'ultima (script nello scratchpad, fixture seminata in `localStorage`), in cinque stati: iniziale; mischia attiva con scelte di infusione su tutti i select; modale Esplosione; modale impulso; finale. Cattura ripetuta due volte sul codice vecchio: identica (deterministica).
- `E-cineta-weapon-infusion-L5` (Weapon Infusion, 2 card blast con 4 select) a **1440 px** e a **375 px**: i cinque stati **byte per byte identici** prima/dopo.
- `Q24-cinetista-acqua-aura-L13` a 1440 px (impulsi, aura inclusa nella scheda): quattro stati **identici**.
- Console: nessun errore né avviso nuovo (solo avvisi `[proficiency]` e meta già presenti).

## Note (notato, non toccato)
- «Aura cinetica»: non è in `ImpulsePanel.tsx` (la gestisce `KineticistModal`/altri file); non estratta. Controllata solo l'invariabilità dell'impulso d'aura nella fixture Q24.
- `{selectedBlast.element}` nel dettaglio dell'Esplosione resta non tradotto (slug inglese), come prima.
- I `t(...) || 'fallback'` e i due blocchi del costo (card e dettaglio, diversi tra loro) sono copiati tali e quali.
- Tre avvisi `react-hooks/exhaustive-deps` sui `useMemo` (dipendenza `character`) erano già presenti: array di dipendenze identici.
- La modale dentro il pannello restava sempre montata solo se aperta: `ImpulseDetailModal` restituisce `null` come prima il ramo condizionale.

## Comandi eseguiti
- Baseline sul file intatto: `npx vitest run src/components/desktop/ImpulsePanel src/utils/kineticist` → 13 file, 114 test verdi.
- Per ogni passo: `npx tsc -b` pulito, `npx eslint` sui file toccati senza nuovi avvisi, `npx vitest run` su `ImpulsePanel*`, `impulse*`, `kineticist*`, `ActiveFeats*` (ultimo giro: 14 file, 227 test verdi).
- Suite completa e `check:delegato`: vedi «Chiusura».

## Da ricontrollare nel browser
- Cinetista con Consume Power (metallo) acceso: la formula sulla card e nella finestra dadi mostra +½ livello.
- Impulso con tiro a parte (cura/terreno/mantenimento) e «Attiva effetto» (Cyclonic Ascent): bottoni in card e nel dettaglio.

## Non verificato
- Fixture con tutte le posture (Ignite the Sun, Rebirth, Alloy Flesh, Living Bonfire) accese nel browser: coperte dai test unitari di `computeBlastDamage` e dai test DOM esistenti, non in pagina.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: lo script di cattura `outerHTML` prima/dopo (cap.mjs, nello scratchpad) dimostra «markup invariato» in modo deterministico; varrebbe metterlo in `scripts/qa/` come `confronta-html.mjs` (fixture, pannello, stati).

## Advisor
Prima del piano: baseline test e cattura HTML prima del primo Edit, stato e `useDiceRoller` nel pannello, `ImpulseStanceCheckbox` in file proprio e riesportato, flag per Consume Power, `getBlastDamage` spostato alla lettera, niente correzioni. Seconda consultazione prima della consegna: vedi sotto se eseguita.

## Chiusura
- Suite completa (3 fork): **1119 file e 18424 test verdi**, 17 saltati come sempre.
- `npm run check:delegato -- --base origin/main --audit`: **VERDE** (tsc -b 0 errori, eslint 0 problemi su 14 file, fixture QA verde, 6 file di test verdi, 436 test di audit).
- Avvisi di stile (non bloccanti): gli `style={{…}}` dei nuovi componenti sono **spostati** dal pannello senza cambiarne i valori (nessuno nuovo nel markup). Portarli in classi CSS cambierebbe il CSS: fuori da questo lotto.
- NOTA «aspetto toccato (8 file)»: coperta dalla cattura HTML identica a 1440 e 375 px sopra. Nessun `.css` toccato (niente sezione «Misure CSS»).
- Dev server della prova (porta 5293) fermato.
- Seconda consultazione advisor non eseguita: estrazioni meccaniche, dimostrate da HTML identico e test verdi.
