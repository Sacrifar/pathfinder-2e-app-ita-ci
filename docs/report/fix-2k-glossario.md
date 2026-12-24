# fix-2k-glossario (ondata 2, giro 5: T14, T15, T17, T18)

## Esito
Fatto: le righe dell'audit, i 7 nomi con «Focus» approvati dall'utente e le sigle negli altri tre punti (risposta del coordinatore, B1-B3). Branch `claude/fix-2k-glossario`, base `origin/lavoro/migliorie-6` ebdd33927. Inglese invariato a schermo.

## File e comportamento
- **T14** «status» → «stato»: in `i18n/it.ts` 10 chiavi (Bigino del GM, Forma di battaglia; il tipo di bonus nell'editor degli effetti «Status (stato)» → «Stato»). Nessun testo era scritto dentro `data/gmCheatSheet.ts`, `GMCheatSheet.tsx`, `BattleFormTab.tsx` e `CustomEffectEditor.tsx`: leggono le chiavi, quindi non sono toccati.
- **T14, dati** (fuori dall'elenco file del brief, ma tra le 7 eccezioni temporanee che il piano assegna a T14 e T15): «bonus/penalità di status» → «di stato» in 18 descrizioni di `equipment.it.json` (10), `feats.it.json` (7), `spells.it.json` (1). Restano i falsi positivi «status sociale», «status quo», «ricchezza e status».
- **T15**: tendina dello scudo «Runa rinforzo» → «Runa di Rinforzo»; Scudo Benedetto (`championBlessingSystem.ts`, e due testi di `classFeatureDescriptionsIt/champion.ts`) → «Runa di Rinforzo (Minore)», con tutto il nome dentro il collegamento. Campo PF dello scudo personalizzato: `'HP'` fisso → `t('common.hp')` («PF» in italiano, «HP» in inglese). `ShieldOptionsModal.tsx` legge la chiave: non toccato.
- **T17**: `IntBonusSkillModal` usa `abilityShortLabel` (già nel repo): FOR, DES, INT, SAG, CAR; in inglese STR, DEX, INT, WIS, CHA come prima. La sigla è in maiuscole come il resto della scheda.
- **T18** (rese di `proposte-nomi-fix.md`, «Nomi già nell'app che contengono Focus»): Amplificare la Focalizzazione, Focalizzazione del Guardiano, Collegare la Focalizzazione, Focalizzazione Collegata (`translations.ts`, `feats.it.json`, `it.ts`: anche la riga del Riposo che cita Amp Focus). La quinta voce contata dal piano, «Focus Anti-Meccanico», era già corretta da 2H.
- **T18, fuori dall'audit** (approvati dall'utente, riferiti dal coordinatore; aggiunti a `GLOSSARIO-IT.md`): Focalizzazione Devota, Focalizzazione Retributiva, Focalizzazione della Rivelazione (`feats.it.json`), Focalizzazione Condivisa (`translations.ts` e la descrizione in `feats.it.json` che la cita), Focalizzazione Primordiale (`translations.ts`), Rafforzare la Focalizzazione e Cambiare Tradizione della Focalizzazione (`actions.it.json`).
- **T17, altri punti** (B3): `SkillOverlapBonusModal` («(FOR)» accanto all'abilità), `CharacterChoiceModal` (mente subconscia dello Psichico) e `DetailModal` › `SkillDetailContent` usano `abilityShortLabel`. `SkillDetailContent` oggi **non è disegnato da nessun componente** (lo riesporta solo `desktop/index.ts`): il fix è provato dal test, ma a schermo non si vede.

## Chiavi: prima → dopo (`testoIt.known.ts`, 38 righe tolte a mano, nessuna aggiunta, totali nei commenti non toccati)
| Causa | Componente · regola | Prima → dopo |
|---|---|---|
| T14 | BattleFormTab · glossario / inglese | 2 + 2 → 0 |
| T14 | CustomEffectEditor · glossario + inglese | 2 → 0 |
| T14 | EffectLibraryPicker · glossario | 2 → 0 (caso voluto, sotto) |
| T14 | GMCheatSheetContent · glossario / inglese (frasi con «status») | 7 + 7 → 0 |
| T15 | CustomGearModal · glossario + inglese «HP» | 2 → 0 |
| T15 | DetailModal · «runa Rinforzo minore» | 1 → 0 |
| T15 | ShieldOptionsModal · «Runa rinforzo» | 1 → 0 |
| T17 | IntBonusSkillModal · CHA, DEX, STR, WIS (glossario + inglese) | 8 → 0 |
| T18 | DetailModal · nomi con «Focus» | 4 → 0 |
| GW | `glossario-whitelist.json`, eccezioni `bug-candidato` | 7 → 0 |
| OBS | doppione `status-per-stato` in `collegamenti.mjs` | 1 gruppo → 0 |

Restano apposta le 3 righe `inglese` di EffectLibraryPicker (non sono T14: il conto delle 22 del piano torna solo senza) e la riga di GMMonsterStatBlock con «status bonus» (testo di creatura, T22).

## Modifiche sotto `src/audit`, da accettare
- `testoIt.known.ts`: le 38 righe.
- `testoIt.audit.test.ts`, soglia di sanità contro un elenco svuotato per sbaglio: **da 60 a 54**. Nella base il campione vedeva **75** righe note, ora **55** (la soglia chiede più di 54: margine zero, il prossimo lotto che corregge una riga vista dal campione la riabbassa). Le 20 in meno sono tutte righe corrette qui: **T14 6** (BattleFormTab 4, CustomEffectEditor 2), **T15 2** (DetailModal e ShieldOptionsModal, runa), **T17 8** (IntBonusSkillModal), **T18 4** (DetailModal). Contate confrontando l'elenco di ebdd33927 con quello del branch (143 → 105 righe: 38 tolte, di cui 20 viste dal campione e 18 solo dal completo; 0 aggiunte, 0 numeri cambiati); il test «casi» del campione conferma che le 55 rimaste si vedono con gli stessi numeri.
- `testoIt.eccezioni.ts`, caso **voluto** `effetto-testo-originale`: le due righe «glossario» di EffectLibraryPicker sono il testo originale dell'effetto, in `<p lang="en">` sotto «Testo originale (inglese)» (`EffectLibraryPicker.tsx`). Il glossario italiano non vale per un testo inglese e nessuna modifica dell'app toglierebbe «status» senza togliere l'originale. Il caso copre solo la regola `glossario`, solo in quel punto.
- `testoItLib.audit.test.ts`: un test per quel caso (stesso componente e selettore sì; altro elemento o componente no).
- `obsidianEsporta.audit.test.ts`: il test «i doppioni si collegano nei due sensi» cercava due note «status» nell'esportazione vera; ora legge `DUPLICATES`. Con zero doppioni dichiarati quel ciclo non gira, quindi (revisione, rilievo basso) un secondo test passa un **gruppo finto** a `exportToVault` (che ora accetta `tables`, come `resolveLinks`: `scripts/obsidian/esporta.mjs` e `.d.mts`) fra due difetti veri qualsiasi e un documento del repo, e legge le note scritte: sezione «Visto anche da» nelle due note, link reciproci (non a se stessa), etichetta e percorso del documento, nessun'altra nota con la sezione. Visto rosso con `alsoSeen` rotto apposta (`filter(() => false)`), poi verde: file intero 58 su 58. `npm run obsidian:esporta -- --vault <cartella temporanea> --data 2026-01-02` con lo script di prima e con quello nuovo: uscite identiche (423 note più il manifest, 0 avvisi).
- Nella stessa revisione: rimesso lo spazio dopo la virgola nelle due righe di `translations.ts` toccate dal lotto (Primal Focus, Warden's Focus).

Fuori da `src/audit`: `GMCheatSheet.test.tsx`, un'attesa «Penalità di status» → «di stato»; `docs/GLOSSARIO-IT.md`, la frase sulle eccezioni temporanee della runa.

Fotografie riscritte: nessuna.

## Altri `toUpperCase` sul nome interno rimasti (dichiarati, non toccati)
- `BackgroundBoostModal.tsx:55`, `ZodiacSignModal.tsx:48`, `levelSections.ts:480` — solo ripiego se manca la chiave.
- `BackgroundBrowser.tsx:149` mette in maiuscole il nome per intero già tradotto: non è il difetto.

Altri lettori controllati: `gmCheat.cond.*.effect` (`conditionEffectKey`, Bigino), `gmCheat.cond.*.name` (anche Forma di battaglia, non cambiati), `battleForm.untamedBonus` (`BattleFormTab`), `customPackUi.bt.*` (`CustomEffectEditor`, tendina e riassunto), `shield.reinforcingRune` (`ShieldOptionsModal`), descrizioni dei privilegi del Campione (guardia del glossario), `testoIt.percorsi.ts` e `testoItScenari.ts` (nessun percorso usa i testi cambiati), fixture QA e test con i vecchi testi (solo `GMCheatSheet.test.tsx`).

## Test visti rossi prima del fix
- `glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist»: tolte le 7 eccezioni, 32 violazioni.
- `IntBonusSkillModal.test.tsx` › «in italiano le sigle sono quelle italiane».
- `CustomGearModal.test.tsx` › «in italiano il campo si chiama «PF»».
- `testoItLib.audit.test.ts` › «il testo originale inglese di un effetto non è un termine del glossario italiano, e vale solo lì».
- `nomiFocalizzazione.test.ts` (i primi 5) e `GMCheatSheet.test.tsx` › «condizioni frequenti…»: lanciati con `feats.it.json`, `translations.ts` e `it.ts` del commit di base, 6 rossi; poi file ripristinati.
- `nomiFocalizzazione.test.ts`, i 6 casi dei 7 nomi approvati: 6 rossi prima di scriverli.
- `sigleCaratteristiche.test.tsx` › «abilità sovrapposta», «mente subconscia dello Psichico», «dettaglio di un'abilità»: 3 rossi.
- `obsidianEsporta.audit.test.ts` › «un doppione finto fa scrivere «Visto anche da»…» (revisione): rosso con `alsoSeen` rotto apposta. Dopo la correzione della revisione `check:delegato` rifatto: VERDE (29 file: i 27 di prima più `esporta.mjs` e `esporta.d.mts`, `tsc -b` 0 errori). Guardie, `testoIt` e `audit:effects` non rifatti.

I test «in inglese resta…» sono verdi anche prima: provano che l'inglese non cambia.

## Comandi eseguiti (con risultato)
- 160 file di test dell'area (`src/i18n`, `src/data`, e quelli che nominano i testi toccati): tutti verdi (prima di nomi approvati e sigle di B3).
- Dopo nomi approvati e sigle: 13 file mirati, 1140 verdi, 1 saltato.
- `testoIt` completo (`AUDIT_FULL=1`) sullo stato con tutti i fix: **12 verdi, 1 saltato, 0 rossi** (772 s). Dopo è cambiata solo la soglia di sanità.
- test:guardie: **tutto verde in 207 s** (63 + 12 + 1 file).
- `npm run audit:effects`: 693 verdi, 5 saltati, **1 rosso**: la soglia di sanità di testoIt («expected 55 to be greater than 60»), abbassata (sopra). Compreso `obsidianEsporta.audit.test.ts`, verde. Il resto di `audit:effects` non è stato rifatto dopo il cambio della soglia.
- testoIt modo campione con la soglia a 54: **10 verdi, 3 saltati, 0 rossi** (110 s).
- eslint sui file toccati: 0 errori (1 avviso `react-refresh` già presente in `CharacterChoiceModal.tsx`).
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): **VERDE** (27 file, `tsc -b` 0 errori, eslint 0 problemi su 19 file, fixture QA verdi).
- situationalNoChange: non lanciato (il pannello situazionale non è toccato).

## Checklist
1. Rosso prima del fix: sì (sopra).
2. EN e IT: nessuna stringa nuova; `common.hp` esiste in entrambe.
3. Nomi inglesi in IT: nessuno di quelli del lotto.
4. Slug e `_id`: n.a. (nessun rilevatore).
5. Livello: n.a.
6. Righe inerti: nessuna riga.
7. Dati calcolati salvati: no.
8. Desktop e mobile: stessi componenti e stesse chiavi.
9. Doppia applicazione: n.a. (nessun numero).
10. Report = codice: sì, conteggi dal diff.
11. Regola dal manuale: n.a. (solo termini, decisi dal glossario e da `proposte-nomi-fix.md`).
12. Advisor: sì.
13. Estensione: oltre alle righe dell'audit le 18 descrizioni delle eccezioni temporanee, i 7 nomi approvati e le 3 sigle di B3 (tutti elencati sopra).
14. Test dell'area: sì; il giro largo (160 file) è precedente ai 7 nomi e alle sigle di B3, che hanno il loro giro mirato (13 file) più guardie, `audit:effects` e `check:delegato` sullo stato con tutto.
15. Strade dello stesso dato: vedi «Altri lettori controllati».
16. Collisioni: «Focalizzazione Collegata» e le altre tre non sono nomi di altre voci (guardia dei nomi duplicati verde).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- **LL attese risolte (6):** `abilita-bonus-int@1440` e `@375`, `lingua-sigla-inglese|CHA`, `|DEX`, `|WIS`. Cercati in `lingua-layout-noti.json` anche «status», «rinforzo», «Focus», «HP» e le schermate delle altre sigle (abilità sovrapposta, mente subconscia): nessun'altra voce di lingua (le voci dello Psichico sono solo di layout).
- Finestra delle abilità bonus di INT (1440 e 375): sigle FOR, DES, INT, SAG, CAR.
- GM, Bigino, condizioni: «Penalità di stato…».
- Forma di battaglia di un druido con Forma Selvaggia: «di stato (Forma Selvaggia)» e la nota sotto la CA.
- Editor degli effetti personalizzati, tendina del tipo di bonus: «Stato».
- Opzioni dello scudo: etichetta «Runa di Rinforzo». Pannello del Campione e dettaglio di Scudo Benedetto: «Runa di Rinforzo (Minore)», collegamento compreso.
- Oggetto personalizzato, scudo: campo «PF».
- Sigle: finestra dell'abilità sovrapposta («(FOR)»…) e scelta della mente subconscia dello Psichico («caratteristica chiave: CAR»).
- Talenti e azioni con i nomi nuovi nelle liste (il più lungo è «Cambiare Tradizione della Focalizzazione»): a 375 controllare che non spezzino la riga.
- Mago con Linked Focus, modale (Prosciugare): «Focalizzazione Collegata 1/1» (la stringa è più lunga: guardare il pulsante a 375). Riposo dello Psichico: la riga con «Amplificare la Focalizzazione».

## Non verificato
- Nessun browser. Le voci LL le abbassa il coordinatore.
- `tsc -b` completo e suite completa: del coordinatore.
- **Nomi «Concentrazione …» per «… Focus»**, fuori da T18 e lasciati così (decisione del coordinatore: solo nel report): talenti Concentrazione della Stirpe, Concentrazione Legata, Concentrazione da Rissa, Concentrazione del Maleficio, Concentrazione Furiosa, Concentrazione Ispiratrice, Concentrazione Meditativa, Concentrazione Impetuosa, «Alleato di Concentrazione» (Focus Ally); incantesimo Concentrazione Annebbiata; capacità di creatura «Concentrazione Vigorosa» (Forceful Focus). Non ho cercato oltre i nomi la cui chiave inglese contiene «Focus».
- Dopo il lotto nessun nome italiano contiene la parola «Focus»: nei `.it.json` restano solo chiavi inglesi e bersagli `@UUID` (fra cui «Effect: Focus on the Doomed» in tre descrizioni di oggetti, senza etichetta italiana: non è un nome italiano, non toccato).

## Fuori lotto (non in nessun elenco)
Il piano proponeva di mettere in 2K anche C12 («Colpitore» → «Colpo Potente») e C13 (rune mitiche), decise ma fuori censimento. Il brief non le nomina: non le ho toccate.

## Candidato hook / Candidato strumento
- Candidato hook: `TaskStop` su un vitest in background (due volte in questo lotto) → l'albero npx/vitest resta vivo; controllare padre, ora di avvio e worktree, poi `taskkill /T /F` sul padre. La lezione sui figli lasciati vivi c'è già (per il dev server), quindi nessuna riga nuova.
- Candidato strumento: sigle ricavate con `toUpperCase()` dal nome interno della caratteristica (4 punti in questo lotto, l'audit ne vedeva 1) → una scansione dei componenti che vieti `ability.toUpperCase()` e `keyAbility.toUpperCase()` fuori da `abilityShortLabel`.

## Decisioni richieste
Nessuna aperta (B1-B3 e i 7 nomi chiusi dal coordinatore).

## Advisor
Due consultazioni. La prima: 38 righe da togliere, lasciare le 3 «inglese» di EffectLibraryPicker, caso voluto con test rosso prima, test OBS guidato da `DUPLICATES`, nomi non approvati non scritti. La seconda, a lavoro committato: completare l'elenco LL, controllare i «Focus» rimasti, dichiarare che i 160 file sono precedenti agli ultimi fix, sezione delle lezioni.
