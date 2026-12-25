# Piano dei fix a ondate: censimento dei difetti noti per causa

Sola lettura su `origin/lavoro/migliorie-6` (`7bdda95eb`). **Nessun codice dell'app cambiato, nessun test lanciato.** Le ondate le decide il coordinatore: qui ci sono la tabella e una proposta di lotti.

## In breve

- **422 note di difetto** da 13 audit (stesso parsing di `scripts/obsidian`, 0 avvisi). Aperte nelle righe dei due elenchi di testo, fanno **1.552 voci**, ognuna assegnata a **una sola causa**: **71 cause** (uno script nello scratchpad si ferma se una voce resta fuori o sta in due).
- **Famiglio e forme di battaglia stanno tutti e due in `compagni.known.ts`**, insieme a eidolon, compagni animali, nomi inglesi delle forme ed evocazioni. Le forme stanno **anche** in `k16Occorrenze.known.ts` (7 chiavi `forma:*`) e in 4 righe di `testoIt.known.ts` (`BattleFormTab`).
- **I colli di bottiglia** sono `backgroundHeritage.known.ts` (10 cause), `compagni.known.ts` (10), `testoIt.known.ts` (quasi tutto il testo).
- **Due vincoli che il brief non nominava:** alcuni fix fanno diventare **rosso il test dell'esportazione Obsidian**; `lingua-layout-noti.json` e `flussi-noti.json` li abbassa solo chi lancia il browser.
- **Termini nuovi pochi:** 8 nomi di Colpi delle forme, 3 nomi singoli, 4 composti, più la scelta sulle 55 basi dei nomi delle rune. Rituali, tratti ed evoluzioni dell'eidolon hanno **già** una resa nel repo.
- **Decisioni per l'utente:** N07 (unire i due sistemi dei compagni), T22 (nomi e testi delle creature), T25 (basi delle rune).
- **Lotti:** il primo giro dell'ondata 1 (4 sessioni) è disgiunto negli elenchi noti; `backgroundHeritage.known.ts` porta l'ondata 1 a **cinque giri**.

## Come leggere le tabelle

**Esito:** **fix** = il report dell'audit lo dà per difetto; **manuali** = da verificare prima di toccare; **utente** = serve una decisione; **rimandato** = l'utente l'ha già rimandato. Dove scrivo «fix» non ho riletto manuali o description: mi appoggio al report dell'audit o a una decisione scritta.

**Chiavi:** la riga o la voce dell'elenco noto. Per `testoIt` sono righe, per lingua e layout voci (schermata@larghezza, elemento), per i campi delle regole note. **a/m/b** = alte, medie, basse.

**Tipo:** **numeri** = cambia valori o comportamento; **testo** = cambia testo visibile (aggiunge, toglie o traduce); **numeri\*** = di numeri, ma aggiunge o toglie righe a schermo: **può** toccare `testoIt` o lingua e layout (indiretto, non verificato con una corsa).

**File dell'app:** percorsi sotto `src/`, che esistono sulla base. Li ho ricavati dalle note degli audit e cercando gli identificatori nel codice: sono **probabili**, non una diagnosi.

## File noti: forma dei contatori

| Sigla | File | Forma | Due PR insieme |
|---|---|---|---|
| **CMP** | `src/audit/compagni.known.ts` | `KNOWN_CASES` per chiave, in blocchi (famiglio, eidolon, compagno, forma, testo) | per il vincolo del brief: **una PR alla volta**. Chiavi di blocchi diversi sono righe lontane e git le unirebbe, ma va rilanciato l'audit sullo stato unito |
| **BG** | `backgroundHeritage.known.ts` | per riga di cricchetto, più `KNOWN_BUGS` per difetto | come CMP |
| **K16** | `k16Occorrenze.known.ts` (con `k16OccorrenzeGruppi.ts` e `k16Occorrenze.baseline.json`) | per gruppo, più `KNOWN_SPLIT` su **una riga aggregata** | **sempre in conflitto** se cambia la ripartizione |
| **ST** | `sceltaTalenti.known.ts` | `KNOWN_CASES = { normale, completa }` e `KNOWN_QI_CASES`: **aggregati**, controllati anche dall'adattatore | **sempre in conflitto** |
| **K10** | `k10Matrix.known.ts` | `KNOWN_CASES = { normale, completa }` su **una riga** | **sempre in conflitto** |
| **TD** | `tipiDanno.known.ts` | `KNOWN_CASES` con tutti gli id su **una riga** | **sempre in conflitto** |
| **K9P** / **K9X** | `k9Parity.known.ts` / `k9Ext.known.ts` | per id, una riga ciascuno | righe distinte; una alla volta per prudenza |
| **TAB** | `tabelleRicalcolo.known.ts` | `KNOWN_CASES` per chiave | come CMP |
| **CR** | `ruleFields.known.ts` | per campo e per chiave | come CMP. **Indiretto:** un fix che fa leggere un campo (es. `GrantItem.allowDuplicate` per le concessioni doppie) rende superata la sua riga |
| **IT** | `testoIt.known.ts` (con `testoIt.percorsi.ts`) | una riga per testo, con i suoi casi; i totali stanno solo nei commenti | vedi sotto |
| **EN** | `testoItEn.known.ts` | una riga per causa | come CMP |
| **LL** | `docs/audit/lingua-layout-noti.json` | una voce per schermata@larghezza ed elemento | **non si scrive a mano**: `--abbassa` con il browser |
| **FL** | `docs/audit/flussi-noti.json` | voci, più `attese` per percorso | **non si scrive a mano**: `--abbassa` con il browser |

**Regola proposta per IT** (altrimenti l'ondata 2 va tutta in fila): ogni lotto **toglie a mano le proprie righe**, non lancia `TESTO_IT_WRITE` (che riscrive tutto il file) e non tocca i totali nei commenti; righe di componenti diversi si uniscono in git. Ogni lotto lo prova con `testoIt` completo (circa 14 minuti, uno alla volta sul PC); il coordinatore rigenera **una volta sola** a fine ondata. Eccezione: se un fix toglie un comando che il campione usa per arrivare a una schermata, il test sui percorsi chiede la rigenerazione, e quel lotto va unito da solo.

**LL e FL:** i lotti non toccano i due JSON; il coordinatore li abbassa dopo l'unione. Quindi **non danno conflitti**, ma ogni lotto che li riguarda resta da provare nel browser.

**Altri file condivisi:**
- **OBS** = `scripts/obsidian/collegamenti.mjs` e `src/audit/obsidianEsporta.audit.test.ts`. Citano chiavi per nome: correggendole l'esportazione dà avvisi e il test diventa rosso. Li devono aggiornare **N10** (BE-28 e `stirpe:velocita-di-nuoto`), **N22** (K10-01, citata anche dal legame con B051), **N25** (K9-05, legame con B032), **N34** (le due voci dei flussi sul riquadro dei PF), **T14** (le quattro note «status»). Il test chiede anche almeno una nota di parità K9: il lotto che chiude l'ultima di K9-01…09 lo deve adattare.
- **GW** = `src/i18n/glossario-whitelist.json`: 7 eccezioni temporanee, da togliere con **T14** e **T15**.
- `situationalRowNames.test.ts`, elenco `PENDING`: si accorcia con **T06**.

## Fotografie intere (fuori dagli elenchi noti)

Anche questi file possono costringere due fix a riscrivere la stessa cosa. Ho guardato che cosa contengono; **non ho provato quali cambiano con ogni fix**.

| File | Che cosa fissa | Chi rischia | In `test:guardie`? |
|---|---|---|---|
| `scripts/qa/fixtures/Q*.json` (197) | il file salvato deve essere **identico** a quello rigenerato dalla specifica (`qaFixtures.test.ts`; `QA_FIXTURES_WRITE=1` lo riscrive) | ogni fix che cambia il ricalcolo. Cercando i soggetti per nome o id: strega col famiglio 1 fixture (1A), Mutaforma e Beastkin 4 (1K), folletto 1 (1H), Custom Pack 4 (1B, solo se cambia il ricalcolo); nessuna con Azarketi, forme di battaglia o i due talenti dei compagni. **Nel giro 1 nessuna è in comune**, ma la ricerca per soggetto non vede un cambio di ricalcolo generale | sì |
| `src/utils/__reference__/` | personaggi di riferimento con i valori scritti a mano dai manuali | background e bonus (1F, 1I). Un valore si cambia solo dopo averlo letto sul manuale; il famiglio della strega è dichiarato fuori portata, dell'eidolon sono provati i numeri | sì (`referenceCharacters`, `levelRoundTrip`, ratchet) |
| `src/utils/situationalNoChange.baseline.json` | pannello situazionale di tre personaggi (Guerriero halfling, Monaco umano, Investigatore umano) | i lotti che toccano il pannello: 1D, 1F, 1H, 2G, 2H | **no**: va lanciato a parte |
| `src/audit/k16Occorrenze.baseline.json` | inventario delle regole, con effetto o con spunta | ogni fix che fa agire una regola o aggiunge una spunta: 1C, 1G, 1H, e **forse 1D e 1I** | no (`audit:effects`) |
| `loader.fidelity`, `formulas`, `prerequisites`, `gameRuleValidator` (basi a cricchetto) | conteggi | solo se un fix cambia quella lettura; possono solo scendere | in parte |

Per ogni lotto di numeri propongo questa riga nel brief: «lancia `test:guardie`, `situationalNoChange` se tocchi il pannello, l'audit K16 per occorrenza se fai agire una regola; elenca nel report i file riscritti».

## Tabella 1: numeri e comportamento

| ID | Causa | Elenchi e chiavi (n) | a/m/b | Esito | File dell'app probabili | Noti | Tipo |
|---|---|---|---|---|---|---|---|
| N01 | Famiglio: CA, tiri salvezza, Percezione e Furtività calcolati male | CMP `famiglio:numero:*` (6) | 6/0/0 | fix | `utils/petStats.ts` | CMP | numeri |
| N02 | Famiglio: limite delle abilità fermo a 2 (talenti, Strega) | CMP `famiglio:limite:*` (4) | 4/0/0 | fix | `utils/petStats.ts`, `utils/runesmithFamiliar.ts` | CMP | numeri |
| N03 | Famiglio: catalogo senza 94 abilità, 6 inventate, Olfatto e Abile senza effetto | CMP `famiglio:catalogo-incompleto`, `abilita-inventata:*` (6), `effetto-non-applicato:*` (2) = 9 | 1/8/0 | fix | `data/pets.ts`, `components/desktop/pets/FamiliarAbilitiesModal.tsx`, `PetAddModal.tsx`, `components/desktop/petsPanelLogic.ts`, `utils/alchemicalFamiliar.ts` | CMP | testo |
| N04 | Carta del famiglio: Acrobazia, altre abilità, visione crepuscolare, PF correnti | CMP `famiglio:carta:*` (4) | 0/3/1 | fix | `components/desktop/PetsPanel.tsx` | CMP | testo |
| N05 | Eidolon: carta senza modificatori e tipo, evoluzioni non applicate, taglia | CMP `eidolon:*` (6) | 0/3/3 | fix | `components/desktop/PetsPanel.tsx`, `data/pets.ts`, `data/eidolonTemplates.ts` | CMP | testo |
| N06 | Compagno animale: due talenti non danno la specializzazione | CMP `compagno:talento-senza-effetto:*` (2) | 0/2/0 | fix | `utils/animalCompanion.ts` | CMP | numeri |
| N07 | Due sistemi dei compagni: quello di classe non è nella scheda Compagni; nel modale manca la specializzazione | CMP `compagno:compagno-di-classe-…`, `compagno:modale-senza-…` (2) | 0/2/0 | **utente** (nessuna decisione scritta: unire i due sistemi?) | `PetsPanel.tsx`, `ClassCompanionPanel.tsx`, `RangerModal.tsx`, `DruidModal.tsx`, `ChampionModal.tsx`, `CommanderModal.tsx` | CMP | testo |
| N08 | Forme di battaglia: valori diversi dal testo; Monstrosity non attivabile | CMP `forma:*` (15) | 5/8/2 | fix (verificati sui manuali); **manuali** per PF temporanei di Angel (Tennin), gittata dei detriti, Monstrosity | `data/errataSystem.ts` (i valori errati sono nei JSON), `data/battleForms.ts`, `utils/battleFormTab.ts` | CMP | numeri |
| N09 | Forme: effetti non applicati (volo, bonus a TS e CA, danno extra, Velocità, Colpo, taglia, proprietà) | K16 `forma:*` (7) | 1/6/0 | fix | `data/battleForms.ts`, `utils/battleFormTab.ts`, `components/desktop/BattleFormTab.tsx` | K16 | numeri* |
| N10 | **Azarketi senza Velocità di nuoto** (due audit, una causa) | BG `BE-28` (1) + K16 `stirpe:velocita-di-nuoto` (1) | 1/1/0 | fix | `utils/recalcMovementSenses.ts`, `data/featSupplementRules.ts` | BG, K16, **OBS** | numeri |
| N11 | Privilegi di stirpe: situazionali, grado di successo, Colpi magici, Ingombro del Centauro | K16 `stirpe:*` (4) | 0/4/0 | fix | `data/featSupplementRules.ts`, `utils/situationalEffects.ts`, `utils/printInventory.ts` | K16 | numeri* |
| N12 | Talenti concessi da privilegi di classe o stirpe che non compaiono | K16 `concessione:*` tranne le tre di N13 (9) | 0/5/4 | fix | `data/classGrantedFeats.ts`, `utils/specializationGrantedFeats.ts` | K16 | numeri* |
| N13 | Azioni concesse che mancano dalle Azioni (background, eredità, azioni solo nei modali) | BG `BE-15`, `BE-16` (2) + K16 `concessione:hunt-prey`, `shift-immanence`, `energy-shot` (3) | 0/2/3 | fix | `utils/characterActions.ts`, `components/desktop/ActionsPanel.tsx`, `utils/printActions.ts` | BG, K16 | numeri* |
| N14 | Background: abilità o Conoscenza non addestrata o fissa | BG `BE-01`, `BE-02`, `BE-03`, `BE-10` (4) | 3/1/0 | fix | `utils/ancestryBackgroundEffects.ts`, `utils/featurePlanChoices.ts`, `data/errataSystem.ts` (BE-02) | BG | numeri |
| N15 | Background: manca la casella per una scelta del testo | BG `BE-04`, `BE-05`, `BE-11`, `BE-21` (4) | 0/2/2 | fix | `utils/featurePlanChoices.ts`, `utils/ancestryBackgroundEffects.ts` | BG | testo |
| N16 | Eredità e background: effetti che non arrivano alla scheda | BG `BE-13`, `14`, `17`, `18`, `19`, `24`, `26`, `29` (8) | 0/4/4 | fix; **manuali** per BE-17 (non verificato col talento) e BE-26 (l'audit lo dice «da verificare») | `utils/grantedUnarmedStrikes.ts`, `data/featSupplementRules.ts`, `utils/originGrants.ts` | BG | numeri* |
| N17 | Bonus sempre attivi di background ed eredità mai sommati | BG `BE-27` (1) | 1/0/0 | fix | `utils/recalcModifiers.ts`, `utils/characterRecalculator.ts` | BG | numeri |
| N18 | Forma ibrida del Beastkin: fauci mancanti, nessun comando senza Dedizione, due forme con una spunta | BG `BE-12` (1) + FL `mutaforma-tipi` (2) | 0/2/1 | fix | `utils/werecreatureArchetype.ts`, `utils/grantedUnarmedStrikes.ts` | BG, FL | numeri* |
| N19 | Talento non ripetibile dato due volte: doppione, ordine, manca l'avviso, concessione bloccata al 1° | BG `BE-06`, `BE-07` (2) + ST `ST-07`, `ST-09` (2) | 0/4/0 | fix (testo dell'avviso già deciso: «Già concesso da «{origine}»: qui puoi sceglierne un altro.») | `utils/originGrants.ts`, `utils/featSelection.ts`, `utils/featPlanChoices.ts` | BG, ST (CR indiretto) | numeri* |
| N20 | Scelta non ancora fatta: righe, sensi, Colpo ed effetti già attivi | ST `ST-01`…`ST-06` (6) + BG `BE-08` (1) | 0/3/4 | fix (ST-06: decisione utente 2026-11-13) | `utils/situationalEffects.ts`, `components/desktop/SituationalEffectsPanel.tsx`, `TopBar.tsx` | ST, BG | numeri* |
| N21 | Incantesimi del Qi esauriti: il talento è ancora offerto | ST `ST-08` (1) | 0/1/0 | fix | `utils/archetypeSpellFeats.ts`, `utils/monkKiPool.ts`, `FeatBrowser.tsx` | ST | numeri* |
| N22 | Buff «ai tiri per colpire» che non arriva a incantesimi e impulsi | K10 `K10-01` (1) | 0/1/0 | fix (PC p. 402) | `components/common/GlobalDiceDisplay.tsx`, `utils/spellRollModifiers.ts`, `utils/impulseRollModifiers.ts` | K10, **OBS** | numeri* |
| N23 | Finestra dei dadi: titoli senza le spunte; incantesimi senza secondo e terzo attacco | K9P `K9-06`, `07`, `08` (3) + K10 `K10-02` (1) | 0/1/3 | fix | `components/common/GlobalDiceDisplay.tsx` | K9P, K10 | testo |
| N24 | Dadi extra di un altro tipo non nominati nel titolo e nel registro | K9P `K9-01`, `K9-09` (2) | 0/2/0 | fix | `utils/weaponStrikeView.ts`, `GlobalDiceDisplay.tsx` | K9P | testo |
| N25 | Incantesimi «concessi da oggetti»: la finestra usa numeri non scritti nella sottoscheda | K9P `K9-05` (1) | 0/0/1 | fix | `utils/innateSpellStats.ts`, `utils/spellPanelStats.ts` | K9P, **OBS** | numeri |
| N26 | Scudo: distintivo «+N CA» e Soglia di Rottura personalizzata incoerenti | K9P `K9-02`, `K9-03` (2) | 0/1/1 | fix | `utils/shieldStats.ts`, `components/desktop/DefensePanel.tsx`, `utils/printSheet.ts` | K9P | numeri |
| N27 | Uscite: stampa con taglia «Medio»; blocco statistiche senza quantità | K9P `K9-04` (1) + K9X `K9E-01` (1) | 0/1/1 | fix | `utils/printSheet.ts`, `utils/statBlock.ts` | K9P, K9X | testo |
| N28 | Arma legata per identificativo di catalogo (ikon, Armamento Benedetto); familiarità sulla copia e non sul tipo; scelte non ammesse offerte | K9X `K9E-02`, `03`, `06`, `07` (4) | 0/3/1 | fix (K9E-07: HANDOFF, vale il **tipo** scelto) | `utils/exemplarSpark.ts`, `utils/exemplarImmanence.ts`, `utils/aristocraticArms.ts`, `utils/weaponFamiliarity.ts`, `utils/grantedCritSpec.ts`, `ExemplarModal.tsx`, `ChampionModal.tsx` | K9X | numeri* |
| N29 | Tendine di Campione ed Esemplare: nome salvato o inglese | K9X `K9E-04`, `K9E-05` (2) | 0/0/2 | fix | `ChampionModal.tsx`, `ExemplarModal.tsx` | K9X | testo |
| N30 | Materiali senza prezzo applicati gratis con una runa a pagamento | TAB «Materiali applicati gratis» (6 righe) | 0/1/0 | fix | `utils/materialCost.ts`, `utils/armorMaterialOptions.ts`, `WeaponOptionsModal.tsx`, `ArmorOptionsModal.tsx`, `ShieldOptionsModal.tsx` | TAB | numeri |
| N31 | Rune: prezzi e livelli diversi dal catalogo; Glamered fuori catalogo | TAB (14 righe: prezzi 6, livelli 7, Glamered 1) | 0/1/2 | fix (GM Core). Glamered: segnarla `unsupported` non basta, `ArmorOptionsModal` non filtra, e le schede salvate possono averla | `data/weaponRunes.ts`, `data/armorRunes.ts`, `ArmorOptionsModal.tsx` | TAB | numeri |
| N32 | Finestra del Mutaforma senza il +10 di Animal Fleetness | TAB (3 righe) | 0/1/0 | fix | `components/desktop/WerecreatureArchetypeModal.tsx` | TAB | numeri |
| N33 | «Riponi» crea la voce senza `instanceId` | FL `inventario-stati` (4 voci) | 0/0/1 | fix | `components/desktop/DefensePanel.tsx` | FL | numeri |
| N34 | Riquadro dei PF del GM: il focus torna alla barra (Invio non chiude, Esc sposta la pagina) | FL `gm`, `gm-scorrimento` (2) | 0/0/2 | fix | `components/desktop/CombatantStatsEditor.tsx` | FL, **OBS** | numeri |
| N35 | Elenchi dei tipi di danno: voci di troppo e mancanti | TD `TD-01`, `02`, `03`, `05`, `06`, `07` (6) | 0/3/3 | fix (PC p. 409; TD-03 si divide, non si toglie; TD-06 cambia anche la chiave) | `utils/weaponCustomOptions.ts` (Danno extra), `CustomEffectEditor.tsx`, `DefensePanel.tsx`, `GMMonsterEditor.tsx`, `utils/customBuff.ts` | TD | testo |

## Tabella 2: testo

| ID | Causa | Elenchi e chiavi (n) | a/m/b | Esito | File dell'app probabili | Noti | Tipo |
|---|---|---|---|---|---|---|---|
| T01 | Segnaposto `{actor\|…}` e `{item\|…}` a schermo | IT 2 + EN 1 = 3 | 3/0/0 | fix | `utils/situationalEffects.ts`, `utils/rollAtomLabel.ts` | IT, EN | testo |
| T02 | Chiave mancante `esotericPolymath.inRepertoire` | IT 2 + EN 1 = 3 | 3/0/0 | fix | `i18n/it.ts`, `i18n/en.ts`, il lettore della chiave | IT, EN | testo |
| T03 | `aria-label` col nome dell'icona | IT 6 + EN 1 = 7 | 0/0/7 | fix | `components/common/Icon.tsx` | IT, EN | testo |
| T04 | Riferimento `@UUID[` non risolto (EN) | EN 1 | 1/0/0 | fix | `utils/pf2eAnnotationParser.ts`, `data/pf2e-loader.ts` | EN | testo |
| T05 | Pannello: condizioni «solo se: …» in inglese o grezze | IT 200 + EN 1 = 201 | 0/201/0 | fix (parole approvate, `proposte-nomi-fix.md` 2c) | `utils/rollAtomLabel.ts`, `utils/rollAtomTree.ts`, `utils/situationalEffects.ts` | IT, EN | testo |
| T06 | Pannello e modificatori: nomi di riga in inglese | IT 90 + BG `BE-23` = 91 | 0/89/2 | fix (nomi approvati, 2a e 2b; «etichette interne» e «Life»: manuali) | `utils/situationalEffects.ts`, `SituationalEffectsPanel.tsx` | IT, BG | testo |
| T07 | Rituali tutti in inglese: `spellToRitual` non valorizza `nameIt` e `descriptionIt` | IT 180: 171 nomi, 6 prove o costi, 3 descrizioni | 0/180/0 | fix, quasi tutto **collegamento**: i nomi hanno la resa in `translations.ts`, 171 rituali su 174 hanno la descrizione in `spells.it.json`. Da tradurre: 3 descrizioni (Mindscape Shift, Open the Wall of Ghosts, Transmigrate) e 6 stringhe di prove e costi | `utils/rituals.ts`, `data/i18n/spells.it.json` | IT | testo |
| T08 | Dettaglio dai modali di classe: nomi ed etichette brevi in inglese | IT 180 | 0/176/4 | fix: circa 6 su 10 hanno già la resa nel repo; il resto è fatto di elenchi di nomi e frasi | `components/desktop/DetailModal.tsx` e i modali che lo aprono | IT | testo |
| T09 | Dettaglio: descrizioni e frasi con inglese dentro | IT 39 | 0/39/0 | fix (è traduzione) | dati dei modali di classe | IT | testo |
| T10 | Categoria dell'arma in inglese: «Accetta (martial)» | IT 98 | 0/98/0 | fix (una causa) | `InventorModal.tsx` | IT | testo |
| T11 | Tratti e rarità grezzi nel dettaglio | IT 28 | 0/27/1 | fix (rese in `utils/traitLabel.ts`) | `DetailModal.tsx`, `FeatsPanel.tsx` | IT | testo |
| T12 | Titoli dei tiri salvezza col nome inglese del privilegio | IT 27 | 0/0/27 | fix (nomi in `classFeatureNamesIt.ts`) | `components/desktop/SurvivalHeader.tsx` | IT | testo |
| T13 | Impulsi: nomi inglesi in `aria-label` e dettaglio | IT 15 | 0/2/13 | fix | `components/desktop/impulses/ImpulseDetailModal.tsx` | IT | testo |
| T14 | «status» al posto di «stato» | IT 22 | 0/22/0 | fix (glossario). Il doppione «status» copre le quattro note per intero: la riga «Non vedi…» di `GMCheatSheetContent` è tra queste | `i18n/it.ts`, `data/gmCheatSheet.ts`, `GMCheatSheet.tsx`, `BattleFormTab.tsx`, `CustomEffectEditor.tsx`, `EffectLibraryPicker.tsx` | IT, GW, **OBS** | testo |
| T15 | Altri termini vietati dal glossario (compresa «Runa di Rinforzo», C9) | IT 9 | 0/9/0 | fix | `i18n/it.ts`, `ShieldOptionsModal.tsx`, `CustomGearModal.tsx`, `utils/championBlessingSystem.ts`, `data/classFeatureDescriptionsIt/champion.ts` | IT, GW | testo |
| T16 | «XP» al posto di «PE» | IT 5 + LL 23 = 28 | 0/23/5 | fix (D8 approvata) | `utils/encounterBudget.ts`, `GMEncounterDifficulty.tsx`, `data/gmCheatSheet.ts`, `i18n/it.ts` | IT, LL | testo |
| T17 | Sigle inglesi delle caratteristiche | IT 8 + LL 6 = 14 | 0/14/0 | fix (FOR, DES, SAG, CAR) | `components/desktop/IntBonusSkillModal.tsx` | IT, LL | testo |
| T18 | «Focus» in nomi italiani | IT 5 | 0/5/0 | fix (Focalizzazione, approvata) | `i18n/it.ts`, nomi dei privilegi | IT | testo |
| T19 | Punto decimale | IT 4 | 0/0/4 | fix | `CurrencyEditor.tsx`, `CraftingPanel.tsx`, `DetailModal.tsx`, `EquipmentBrowser.tsx` | IT | testo |
| T20 | Segnaposto in piedi | IT 2 | 0/0/2 | fix (metri) | `CustomSpellEditor.tsx` | IT | testo |
| T21 | Misto: componenti vari (finestre armi, Sfoglia, talenti, dadi…) e parole doppie | IT 56 | 0/40/16 | fix in gran parte; **triage** (nomi propri, frasi intere) | molti | IT | testo |
| T22 | Schede creatura del GM ed evocazioni in inglese | IT 32 | 0/24/8 | **utente** (nomi e testi delle creature non hanno una resa nei dati; in `testoIt.eccezioni.ts` 2 voci «da decidere»). «Cheat sheet» → «Bigino» è approvato: quelle righe sono fix | `GMMonsterStatBlock.tsx`, `SummonPickerModal.tsx`, `GMCheatSheet.tsx` | IT | testo |
| T23 | Forme: 17 Colpi e 6 parole in inglese | CMP `testo:forma-*` (23) | 0/0/23 | fix; 9 nomi hanno già la resa, **8 sono nuovi** (sotto) | `data/battleForms.ts`, `BattleFormTab.tsx` | CMP | testo |
| T24 | Evocazioni: descrizione inglese con piedi sulla carta italiana | CMP `testo:evocazione-piedi-in-italiano` (1) | 0/0/1 | **rimandato** dall'utente (testi delle evocazioni) | dati delle evocazioni | CMP | testo |
| T25 | Basi dei nomi delle rune di proprietà diverse dal catalogo (C14) | TAB (55 righe) | 0/0/1 | **utente** (una domanda, sotto) | `data/weaponRunes.ts`, `armorRunes.ts`, `shieldRunes.ts` | TAB | testo |
| T26 | Altro inglese visto dal browser (junction, Psi Cantrips, Prodigious Will…) | LL 15 | 0/15/0 | fix (rese approvate, gruppo 4); le voci sulle creature seguono T22 | i modali delle schermate | LL | testo |
| T27 | EN: «persistent, <tipo>» invece di «persistent <tipo>» | EN `persistente-virgola` (2 note, 8 righe, 243 casi) | 0/2/0 | fix. **Due percorsi:** il parser e il loader | `utils/pf2eAnnotationParser.ts`, `data/pf2e-loader.ts` | EN | testo |
| T28 | EN: tratti mostrati come slug (C2) | EN `tratto-slug` (9 righe) | 0/0/1 | fix: **il coordinatore l'ha deciso** nel report di #356 («C2: difetto basso»); la voce «da decidere» nella Coda di HANDOFF è di prima. La causa è comune: `localizeTrait` in inglese rende lo slug (`DetailModal` lo usa così) | `utils/traitLabel.ts`, `components/desktop/DetailModal.tsx` | EN | testo |
| T29 | Pantheon, patti, filosofie senza nome italiano | LL `divinita` (18 voci) | 0/0/18 | fix (14 nomi approvati, gruppo 3) | `data/deities.ts` | LL | testo |

## Tabella 3: layout (lingua e layout)

| ID | Causa | Chiavi (n) | a/m/b | Esito | File dell'app probabili | Noti | Tipo |
|---|---|---|---|---|---|---|---|
| L01 | Bersagli sotto i 44 px a 375: schermate del GM e della sessione | LL 133 voci | 0/8/125 | fix; le basse (24-43 px) in **triage** | `styles/gm-session.css` e i fogli del GM ([CSS-MAPPA](../CSS-MAPPA.md)) | LL | testo (CSS) |
| L02 | Bersagli sotto i 44 px a 375: schermate del giocatore | LL 96 voci | 0/12/84 | come L01 | fogli di modali e schede | LL | testo (CSS) |
| L03 | GM: tagli, parole spezzate, fuori schermo, scorrimento di lato | LL 14 voci | 5/4/5 | fix | fogli del GM, `GMEncounterDifficulty.tsx` | LL | testo (CSS) |
| L04 | Giocatore: tagli e parole spezzate (Pacchetto, colonna Area) | LL 9 voci | 4/4/1 | fix | fogli del Pacchetto e degli incantesimi | LL | testo (CSS) |

**L03 e L04 contengono 9 voci alte** (linguette del Pacchetto illeggibili, pagina che scorre di lato nel GM, colonna Area tagliata): propongo di **anticiparle all'ondata 2** invece di lasciarle con le basse.

## Tabella 4: campi delle regole (da verificare)

Non sono difetti provati: l'audit segna campi Foundry che nessun lettore nomina. **Tre gruppi di triage**, non 55 cause. La divisione fra V01 e V02 è mia, dal motivo scritto accanto a ogni campo.

| ID | Causa | Chiavi (n) | a/m/b | Esito | File | Noti | Tipo |
|---|---|---|---|---|---|---|---|
| V01 | Campi di forma o di Foundry (etichette, priorità, tag, dettagli) | CR 31 note, 47 righe | 0/0/31 stimata | **manuali**; probabili eccezioni | nessuno, di norma | CR | analisi |
| V02 | Campi che cambiano **quando** o **quanto** vale una regola (`alwaysActive`, `disabledValue`, `domain`, `allowDuplicate`, `removeAfterRoll`, `requiresEquipped`, `doubleVs`, `override`…) | CR 20 note, 26 righe | 0/20/0 stimata | **manuali**, uno per uno; da qui possono uscire difetti veri | `utils/activeRules.ts` e i lettori del tipo | CR | analisi |
| V03 | Spunte accese di partenza nei dati e spente nell'app | CR 4 note, 35 righe | 0/1/3 stimata | **manuali**; le 13 degli oggetti aspettavano già una scelta oggetto per oggetto | `utils/effectInstances.ts`, errata | CR | analisi |

## Termini nuovi: una sola domanda all'utente

Cercati nel glossario, in `proposte-nomi-fix.md` (approvato per intero) e nelle rese del repo (JSON di traduzione, `translations.ts`, `traitLabel.ts`, dizionari). Ho cercato **il nome inglese esatto**: una resa registrata sotto un altro nome inglese può essermi sfuggita. Nessuna proposta è stata provata a schermo.

**Colpi delle forme di battaglia (T23)**

| Inglese → proposta |
|---|
| Boot → Stivale |
| Hurled Debris → Detriti Scagliati |
| Flaming Sword → Spada Fiammeggiante |
| Metal Shard → Scheggia di Metallo |
| Sacred Armament → Armamento Sacro |
| Sunbeam → Raggio di Sole |
| Water Spout → Getto d'Acqua |
| Piercing Hymn → Inno Penetrante |

**Nomi singoli (T08, T21)**

| Inglese → proposta | Dove |
|---|---|
| (Secret-Keeper's Mask) Gray Master → Maestro Grigio | pannello e catalogo |
| Wand of Spiritual Warfare → Bacchetta della Guerra Spirituale | finestra dei dadi |
| The Dawnflower → il Fiore dell'Alba | dettaglio della divinità |

«Animate Dead», nel prerequisito di un talento, **non è un termine nuovo**: è il nome di prima del Remaster di Summon Undead (`remasterAliases.generated.ts`), che nell'app è «Evoca Non Morto». Il fix mostra il nome nuovo.

**Composti da rese che ci sono già (da confermare insieme)**

| Inglese → proposta | Base |
|---|---|
| conflux spell → incantesimo del Confluire | «Focalizzazione del Confluire» (glossario) |
| Wilderness Spotter → Avvistatore delle Terre Selvagge | «Terre Selvagge» in `translations.ts` |
| Part-Time (Dockhand) → (Guardia Portuale) a tempo parziale | italiano corrente |
| Chelish → Chelaxiano | «Chelaxiano» in `translations.ts` |

«Gold Falls» è un nome di luogo: lo lascerei.

**Basi delle rune di proprietà (T25).** Domanda: «Dove la finestra e il catalogo chiamano la stessa runa in due modi (55 casi, per esempio Fiammante / Infuocata, Impattante / Incisiva, Affilato / Affilata), quale tengo?» **Consiglio: il catalogo**, che è la fonte usata dagli altri controlli; le differenze di solo genere seguono la regola di accordo scelta. L'elenco completo è in `RUNE_BASI_DIVERSE` di `tabelleRicalcolo.known.ts`.

**Altre decisioni dell'utente:** N07 (unire i due sistemi dei compagni), T22 (nomi e testi delle creature). I nomi «Terre desolate» e «Ammortizzatore Mentale» sono già approvati (report di #356 e HANDOFF).

## Proposta di lotti

Misura di [DELEGA.md](../DELEGA.md): **al massimo 2-3 punti per sessione, nella stessa area di file; un punto che richiede prima di capire il problema vale doppio.** «Punti» = punti pesati; con ◆ i lotti in cui conviene **prima l'analisi** e poi, se non è breve, una seconda sessione.

### Ondata 1: numeri

**Come sono controllati i giri.** I lotti dello stesso giro lavorano insieme; un giro parte quando sono unite le sue attese. Uno script confronta, giro per giro, i file delle tabelle e gli elenchi noti di ogni lotto. Restano fuori dal calcolo IT e i dizionari (regole di unione sopra e sotto), LL e FL (li abbassa il coordinatore). **Quello che il calcolo non vede:** i file che un lotto toccherà senza che siano nelle tabelle, e le cause che non ne nominano (T09, T21, T24, T26, L02, L04, V01).

**Dizionari:** `i18n/it.ts` e `i18n/en.ts` li toccano quasi tutti i lotti dell'ondata 2 e molti dell'ondata 1. Regola proposta: ogni lotto aggiunge le chiavi accanto a quelle della sua area, non riordina e non riformatta; le unioni si fanno una alla volta tenendo le due parti; dopo ogni unione `i18nParity`.

| Giro | Lotto | Cause | Noti | Punti | Aspetta (e perché) |
|---|---|---|---|---|---|
| 1 | **1A** famiglio e compagni | N01, N02, N06 | CMP | 3 | — |
| 1 | **1B** tabelle | N30, N31, N32 | TAB | 3 | — |
| 1 | **1C** stirpe e privilegi ◆ | N10, N12 | K16, BG (solo BE-28), OBS | 3 | — |
| 1 | **1D** scelte dei talenti ◆ | N20 (ST-01…06), N21 | ST, IT, forse EN | 4: se l'analisi di N20 è lunga, N21 passa dopo | — |
| 2 | **1E** flussi | N33, N34 | FL, OBS | 2 | 1C (OBS) |
| 2 | **1F** background, abilità e bonus | N14, N17, BE-08 | BG | 3 | 1C (BG), 1D (`situationalEffects.ts`) |
| 2 | **1G** forme ◆ | N08, N09 | CMP, K16 | 4: dividere N08 e N09 se serve | 1A (CMP), 1C (K16) |
| 3 | **1H** stirpe situazionali | N11 | K16 | 2 | 1G (K16), 1C, 1D, 1F (file) |
| 3 | **1I** effetti d'eredità ◆ | N16 | BG | 4: due sessioni | 1F (BG), 1C (`featSupplementRules.ts`) |
| 4 | **1J** concessioni doppie ◆ | N19 | BG, ST | 2 (indagine) | 1D (ST), 1I (BG, `originGrants.ts`) |
| 5 | **1K** azioni e Beastkin ◆ | N13, N18 | BG, K16, FL | 3 | 1J (BG), 1H (K16), 1I (`grantedUnarmedStrikes.ts`) |

- **Giro 1: disgiunto** negli elenchi noti (CMP / TAB / K16 più una riga di BG / ST) e nei file delle tabelle. Due rischi che il calcolo non vede: 1C e 1D possono riscrivere tutti e due `k16Occorrenze.baseline.json` (vedi «Fotografie»): unire 1C prima di 1D.
- **Due file in comune dentro un giro:** 1F e 1G (`errataSystem.ts`: unire 1F, poi 1G); 1H e 1I (`featSupplementRules.ts`: 1H, poi 1I).
- **Profondità:** cinque giri, perché **BG è una catena** (1C → 1F → 1I → 1J → 1K). HANDOFF prevede 4 sessioni: bastano per i giri 1-3; i giri 4 e 5 hanno una sessione sola ciascuno e possono correre accanto ai primi giri dell'ondata 2, **tranne** che con 2H e 2S, che aspettano BG.
- **1D tocca anche il testo:** ST-01 comprende la riga grezza di Rapidità Animale (T01, in italiano e in inglese) e le righe «solo se» di Mutazione della Stirpe (T05): almeno 3 righe di `testoIt` scendono con N20.
- N15 (caselle) è di testo, quindi sta nell'ondata 2 (2S). Anche N35, N07 e le cause K9/K10 sono nell'ondata 2.

### Ondata 2: testo e K9/K10

| Giro | Lotto | Cause | Noti | Punti | Aspetta (e perché) |
|---|---|---|---|---|---|
| 1 | **2A** finestra dei dadi, tiri ◆ | N22, N23 | K10, K9P, OBS | 3 | 1E (OBS) |
| 1 | **2B** armi legate e blocco statistiche | N28, N29, N27 (solo `K9E-01`) | K9X | 3 | — |
| 1 | **2C** rituali | T07 | IT | 1 | — |
| 1 | **2D** catalogo del famiglio ◆ | N03 | CMP | 4: **due sessioni** (94 abilità) | 1G (CMP) |
| 2 | **2E** finestra dei dadi, tipi | N24, N25 | K9P, OBS | 2 | 2A (K9P, OBS, `GlobalDiceDisplay`) |
| 2 | **2G** pannello, condizioni ◆ | T05, T01 | IT, EN | 3: **due sessioni** per le parole | 1H (`situationalEffects.ts`) |
| 2 | **2I** `DetailModal`, meccanico | T10, T11, T12 e T13, T28 | IT, EN | 4: dividere T28 e T11 dal resto se serve | — |
| 2 | **2M** carte di famiglio ed eidolon | N04, N05 | CMP | 3 | 2D (CMP, `pets.ts`) |
| 3 | **2F** stampa e scudo | N26, N27 (solo `K9-04`) | K9P | 2 | 2E (K9P), 1E (`DefensePanel`) |
| 3 | **2H** pannello, nomi di riga | T06 | IT, BG (BE-23) | 2 | 2G (`situationalEffects.ts`), fine della catena BG (1K) |
| 3 | **2J** dettaglio, nomi e testi ◆ | T08, T09 | IT | 4: **due sessioni** | 2I (`DetailModal`) |
| 3 | **2N** nomi delle forme | T23 | CMP | 2 (servono gli 8 termini) | 2M (CMP) |
| 3 | **2O** inglese: persistente e riferimenti | T27, T04 | EN | 2 | 2G, 2I (EN) |
| 4 | **2K** glossario e sigle | T14, T15, T17, T18 | IT, GW, OBS, LL | 3 | 2E (OBS), 2N (`BattleFormTab`), 1B (`ShieldOptionsModal`) |
| 4 | **2P** pantheon e termini del browser | T29, T26 | LL | 2 | — |
| 4 | **2S** caselle delle scelte | N15 | BG | 2 | 2H (BG) |
| 5 | **2L** piccoli testi | T02, T03, T16, T19, T20 | IT, EN, LL | 3 (voci meccaniche) | 2O (EN), 2J (`DetailModal`), 2K (`gmCheatSheet.ts`) |
| 5 | **2Q** tipi di danno | N35 | TD | 2 | 2F (`DefensePanel`), 2K (`CustomEffectEditor`) |
| 6 | **2R** layout, le 9 alte | L03, L04 (solo alte) | LL | 3 | 2L (`GMEncounterDifficulty`) |

- **Giro 1: disgiunto** (K10+K9P / K9X / IT / CMP).
- **Un elenco in comune dentro un giro:** 2G e 2I scrivono tutti e due in `testoItEn` (righe distinte): unire 2G, poi 2I.
- **IT** è di 2C, 2G, 2H, 2I, 2J, 2K, 2L (e di 1D): con la regola «ognuno toglie le sue righe» si lavora in parallelo e si unisce in fila; la rigenerazione la fa il coordinatore alla fine.
- **CMP** è una catena: 2D → 2M → 2N. 2P non aspetta nessuno e si può anticipare.

### Ondata 3: basse e triage

| Lotto | Cause | Noti | Punti |
|---|---|---|---|
| **3A** bersagli del GM | L01 | LL (coordinatore) | 4: per gruppi di schermate |
| **3B** bersagli del giocatore | L02 | LL (coordinatore) | 4: idem |
| **3C** layout rimasto | L03, L04 (medie e basse) | LL | 2 |
| **3D** triage dei campi (solo analisi) | V01, V02, V03 | CR | V02 da sola vale una sessione; V01 e V03 un'altra |
| **3E** triage del testo misto | T21 | IT | 4: prima l'analisi |
| **3F** dopo le decisioni | N07, T22, T25 (T24 resta rimandato) | CMP, IT, TAB | secondo le risposte |

Giri dell'ondata 3: prima 3A, 3B, 3D, 3E; poi 3C; 3F quando ci sono le risposte (aspetta le catene CMP e TAB). 3A e 3B hanno schermate diverse ma possono toccare lo stesso foglio generale, che le tabelle non nominano: se succede, prima 3A.

## Voci della Coda (C1-C23 del confronto) e cause

| Voce | Causa | Voce | Causa |
|---|---|---|---|
| C1 «persistent, fire» | T27 | C13 rune mitiche | **non in censimento**, decisa: da mettere in un lotto (proposta: 2K) |
| C2 tratti come slug | T28 | C14 basi delle rune | T25 |
| C3, C4 punto decimale | T19 | C15 nomi salvati composti | in parte N29 |
| C5 «Sacro», «Empio» | N35 | C16 note delle armi | **non in censimento** (`weaponNotes.test.ts`) |
| C6 materiali gratis | N30 | C17, C18 righe del pannello | T06 (C18 la conta solo `situationalRowNames`) |
| C7 Animal Fleetness | N32 | C19 Child of Notoriety | N14 |
| C8 tipo personalizzato | nessuna: **voluto** (decisione utente) | C20 righe prima della scelta | N20 |
| C9 «Runa di Rinforzo» | T15 | C21 avviso del talento | N19 |
| C10 due forme ibride | N18 | C22 incantesimi del Qi | N21 |
| C11 «Riponi» | N33 | C23 barra dei PF | N34 |
| C12 «Colpitore» → «Colpo Potente» | **non in censimento**, decisa: da mettere in un lotto (proposta: 2K) | | |

**C12 e C13 sono fix già decisi che nessun elenco contiene:** senza una riga in un lotto andrebbero persi. 2K è già a 3 punti: se non ci stanno, servono un lotto proprio dopo 2K.

## Righe proposte per BUG-REGISTRO

Una per causa, nel formato del registro (`ID | Data | Fonte | Area | Sintomo | Causa | Fix | Audit | Classe | Causato da`). `N01`… al posto dell'ID: i numeri B li assegna chi le incolla, perché altre sessioni aggiungono righe. I collegamenti ai bug già registrati sono nella colonna «Sintomo»; **«famiglia» = difetto vicino già chiuso, non lo stesso**. Il registro va da B001 a B740 e **non ho trovato nessuna causa già registrata come bug aperto**; ho cercato per parole di sintomo e causa, quindi una riga scritta in altro modo può essermi sfuggita. Per **utente**, **rimandato** e V01-V03 la riga va aggiunta solo se la decisione o la verifica confermano il difetto.

```
| N01 | 2026-11-28 | audit | compagni | Carta del famiglio: CA, TS, Percezione e Furtività sbagliati a quasi tutti i livelli | formule di petStats | aperto | visto | formula | - |
| N02 | 2026-11-28 | audit | compagni | Limite delle abilità del famiglio fermo a 2 | talenti e Strega non contati | aperto | visto | regola-sbagliata | - |
| N03 | 2026-11-28 | audit | compagni | Mancano 94 abilità del famiglio, 6 inventate, Olfatto e Abile senza effetto | catalogo scritto a mano | aperto | visto | dato-a-mano | - |
| N04 | 2026-11-28 | audit | compagni | Carta del famiglio senza Acrobazia, visione crepuscolare, PF correnti | carta incompleta | aperto | visto | calcolato-non-mostrato | - |
| N05 | 2026-11-28 | audit | compagni | Eidolon: carta senza modificatori e tipo, evoluzioni e taglia non gestite | carta ed evoluzioni incomplete | aperto | visto | calcolato-non-mostrato | - |
| N06 | 2026-11-28 | audit | compagni | Compagno Reincarnato e Spirituale Specializzato non danno la specializzazione | talenti senza lettore | aperto | visto | regola-sbagliata | - |
| N07 | 2026-11-28 | audit | compagni | Il compagno di classe non compare nella scheda Compagni | due sistemi separati (da decidere) | aperto | visto | interazione-sistemi | - |
| N08 | 2026-11-28 | audit | privilegi | Forme di battaglia con danni, attacco, Velocità, PF temporanei diversi dal testo | valori errati nei JSON | aperto | visto | regola-sbagliata | - |
| N09 | 2026-11-28 | audit | privilegi | Forme: volo, bonus a TS e CA, danno extra, Colpo e taglia non applicati | regole della forma non lette | aperto | visto | calcolato-non-mostrato | - |
| N10 | 2026-11-28 | audit | privilegi | Azarketi senza Velocità di nuoto (anche l'Azarketi Respiro di Nebbia) | BaseSpeed della capacità di stirpe non letta | aperto | visto | calcolato-non-mostrato | - |
| N11 | 2026-11-28 | audit | privilegi | Privilegi di stirpe: situazionali, grado di successo, Colpi magici, Ingombro | regole non lette | aperto | visto | calcolato-non-mostrato | - |
| N12 | 2026-11-28 | audit | privilegi | Talenti concessi da privilegi di classe o stirpe assenti (famiglia: B618-B636) | concessioni mancanti | aperto | visto | regola-sbagliata | - |
| N13 | 2026-11-28 | audit | privilegi | Azioni concesse assenti dalle Azioni della scheda | lettura delle azioni parziale | aperto | visto | calcolato-non-mostrato | - |
| N14 | 2026-11-28 | audit | abilità | Background: abilità o Conoscenza non addestrata o fissa | scelte ignorate, dato BE-02 in minuscolo | aperto | visto | regola-sbagliata | - |
| N15 | 2026-11-28 | audit | builder-livelli | Background: scelta del testo senza casella | casella mancante | aperto | visto | suboptions-ui | - |
| N16 | 2026-11-28 | audit | privilegi | Eredità e background: tratti, Attacco Animale e scelte senza effetto | regole non applicate | aperto | visto | calcolato-non-mostrato | - |
| N17 | 2026-11-28 | audit | buff | Bonus sempre attivi di background ed eredità non sommati | i FlatModifier si leggono solo dai talenti | aperto | visto | regola-sbagliata | - |
| N18 | 2026-11-28 | audit | privilegi | Forma ibrida del Beastkin: fauci, comando e due forme (famiglia: B739) | un solo stato, regole non offerte | aperto | visto | interazione-sistemi | - |
| N19 | 2026-11-28 | audit | builder-livelli | Talento non ripetibile dato due volte: doppione, nessun avviso, concessione bloccata al 1° | controlli diversi per ogni fonte | aperto | visto | interazione-sistemi | - |
| N20 | 2026-11-28 | audit | talenti | Prima della scelta compaiono righe, sensi, Colpo ed effetti (famiglia: B084) | scelta mancante trattata come tutte | aperto | visto | suboptions-ui | - |
| N21 | 2026-11-28 | audit | talenti | Incantesimi del Qi esauriti: talento ancora offerto | selettore senza controllo | aperto | visto | ui-flusso | - |
| N22 | 2026-11-28 | audit | dadi | Buff ai tiri per colpire che non arriva a incantesimi e impulsi (famiglia: B051, chiuso con PR #86) | il selettore attack vale solo per le armi | aperto | visto | interazione-sistemi | - |
| N23 | 2026-11-28 | audit | dadi | Titoli dei dadi senza le spunte; incantesimi senza secondo e terzo attacco | titolo e tiro calcolati a parte | aperto | visto | interazione-sistemi | - |
| N24 | 2026-11-28 | audit | dadi | Dadi extra di un altro tipo non nominati | tipo scartato nella vista del Colpo | aperto | visto | calcolato-non-mostrato | - |
| N25 | 2026-11-28 | audit | incantesimi | Incantesimi da oggetti tirati con numeri non scritti lì. **È B032**, allora «non riprodotto»: aggiornare quella riga invece di aggiungerne una | striscia di un'altra sottoscheda | aperto | visto | calcolato-non-mostrato | - |
| N26 | 2026-11-28 | audit | difese | Distintivo «+N CA» e Soglia di Rottura dello scudo incoerenti (famiglia: B382) | due calcoli diversi | aperto | visto | interazione-sistemi | - |
| N27 | 2026-11-28 | audit | equipaggiamento | Stampa con taglia «Medio»; blocco statistiche senza quantità (famiglia: B737) | letture proprie delle uscite | aperto | visto | interazione-sistemi | - |
| N28 | 2026-11-28 | audit | armi-danni | Arma legata per catalogo, familiarità sulla copia, scelte non ammesse | identificativo di catalogo al posto della voce o del tipo | aperto | visto | id-slug | - |
| N29 | 2026-11-28 | audit | traduzioni | Tendine di Campione ed Esemplare con nome salvato o inglese (famiglia: B736) | nome salvato o di catalogo mostrato | aperto | visto | traduzione | - |
| N30 | 2026-11-28 | audit | equipaggiamento | Materiali senza prezzo applicati gratis (famiglia: B733) | price 0 segnaposto | aperto | visto | dato-a-mano | - |
| N31 | 2026-11-28 | audit | equipaggiamento | Prezzi e livelli di rune diversi dal catalogo; Glamered fuori catalogo | tabelle scritte a mano | aperto | visto | dato-a-mano | - |
| N32 | 2026-11-28 | audit | privilegi | Finestra del Mutaforma senza il +10 di Animal Fleetness (famiglia: B739) | tabella della finestra | aperto | visto | dato-a-mano | - |
| N33 | 2026-11-28 | audit | equipaggiamento | «Riponi» crea la voce senza instanceId (famiglia: B732) | voce creata senza identificativo | aperto | visto | stato-persistenza | - |
| N34 | 2026-11-28 | audit | gm-sessione | Riquadro dei PF: Invio non chiude ed Esc sposta la pagina | closeField riprende il focus senza preventScroll | aperto | visto | ui-flusso | - |
| N35 | 2026-11-28 | audit | armi-danni | Tipi di danno: voci di troppo e mancanti negli elenchi (famiglia: B733) | elenchi scritti a mano | aperto | visto | dato-a-mano | - |
| T01 | 2026-11-28 | audit | traduzioni | Segnaposto {actor} e {item} a schermo (famiglia: B307) | formula non risolta | aperto | visto | formula | - |
| T02 | 2026-11-28 | audit | traduzioni | Chiave esotericPolymath.inRepertoire a schermo | chiave mancante | aperto | visto | traduzione | - |
| T03 | 2026-11-28 | audit | traduzioni | aria-label col nome dell'icona | nome tecnico usato come etichetta | aperto | visto | traduzione | - |
| T04 | 2026-11-28 | audit | dati | Descrizione inglese con @UUID non risolto | annotazione non interpretata | aperto | visto | testo-non-regole | - |
| T05 | 2026-11-28 | audit | traduzioni | Condizioni «solo se» in inglese o grezze (famiglia: B086, B161, B439, B531) | atomi senza resa | aperto | visto | traduzione | - |
| T06 | 2026-11-28 | audit | traduzioni | Nomi di riga del pannello in inglese (famiglia: B086, B531) | nomi senza resa | aperto | visto | traduzione | - |
| T07 | 2026-11-28 | audit | traduzioni | Rituali tutti in inglese | spellToRitual senza nameIt e descriptionIt | aperto | visto | traduzione | - |
| T08 | 2026-11-28 | audit | traduzioni | Nomi inglesi nel dettaglio aperto dai modali | resa non collegata o mancante | aperto | visto | traduzione | - |
| T09 | 2026-11-28 | audit | traduzioni | Descrizioni con inglese nel dettaglio | testi non tradotti | aperto | visto | traduzione | - |
| T10 | 2026-11-28 | audit | traduzioni | Categoria dell'arma in inglese tra parentesi | valore grezzo mostrato | aperto | visto | traduzione | - |
| T11 | 2026-11-28 | audit | traduzioni | Tratti e rarità grezzi nel dettaglio | slug mostrato | aperto | visto | traduzione | - |
| T12 | 2026-11-28 | audit | traduzioni | Titoli dei tiri salvezza col privilegio in inglese | nome non tradotto nel title | aperto | visto | traduzione | - |
| T13 | 2026-11-28 | audit | impulsi | Nomi inglesi degli impulsi in aria-label e dettaglio | nome inglese usato | aperto | visto | traduzione | - |
| T14 | 2026-11-28 | audit | traduzioni | «status» al posto di «stato» | termine fuori glossario | aperto | visto | traduzione | - |
| T15 | 2026-11-28 | audit | traduzioni | Altri termini fuori glossario, «Runa di Rinforzo» | testi scritti a mano | aperto | visto | traduzione | - |
| T16 | 2026-11-28 | audit | gm-sessione | «XP» invece di «PE» | sigla inglese | aperto | visto | traduzione | - |
| T17 | 2026-11-28 | audit | traduzioni | Sigle inglesi delle caratteristiche | toUpperCase sul nome interno | aperto | visto | traduzione | - |
| T18 | 2026-11-28 | audit | traduzioni | «Focus» in nomi italiani | termine superato | aperto | visto | traduzione | - |
| T19 | 2026-11-28 | audit | traduzioni | Punto decimale in italiano (famiglia: B733, B737) | numeri non formattati | aperto | visto | traduzione | - |
| T20 | 2026-11-28 | audit | incantesimi | Segnaposto in piedi nell'editor degli incantesimi | testo fisso | aperto | visto | traduzione | - |
| T21 | 2026-11-28 | audit | traduzioni | Inglese rimasto in componenti vari | cause miste (triage) | aperto | visto | traduzione | - |
| T22 | 2026-11-28 | audit | gm-sessione | Schede creatura in inglese | dati senza resa (da decidere) | aperto | visto | traduzione | - |
| T23 | 2026-11-28 | audit | traduzioni | Colpi e parole delle forme in inglese | nomi senza resa | aperto | visto | traduzione | - |
| T24 | 2026-11-28 | audit | traduzioni | Descrizione delle evocazioni in inglese con piedi | testi rimandati | aperto | visto | traduzione | - |
| T25 | 2026-11-28 | audit | equipaggiamento | Rune chiamate in due modi tra finestre e catalogo | due tabelle di nomi (da decidere) | aperto | visto | dato-a-mano | - |
| T26 | 2026-11-28 | audit | traduzioni | Parole inglesi viste dal browser | testi non tradotti | aperto | visto | traduzione | - |
| T27 | 2026-11-28 | audit | traduzioni | EN: «persistent, <tipo>» | annotazione resa con la virgola in due percorsi | aperto | visto | testo-non-regole | - |
| T28 | 2026-11-28 | audit | traduzioni | EN: tratti come slug | localizeTrait in inglese rende lo slug | aperto | visto | traduzione | - |
| T29 | 2026-11-28 | audit | traduzioni | Pantheon, patti e filosofie senza nome italiano | nomi mancanti | aperto | visto | traduzione | - |
| L01 | 2026-11-28 | audit | layout-mobile | Bersagli sotto i 44 px nel GM a 375 | stili dei comandi | aperto | visto | layout | - |
| L02 | 2026-11-28 | audit | layout-mobile | Bersagli sotto i 44 px nella scheda del giocatore a 375 | stili dei comandi | aperto | visto | layout | - |
| L03 | 2026-11-28 | audit | gm-sessione | Tagli, fuori schermo e scorrimento di lato nel GM | larghezze non adattate | aperto | visto | layout | - |
| L04 | 2026-11-28 | audit | layout-mobile | Linguette del Pacchetto illeggibili, colonna Area tagliata | larghezze fisse | aperto | visto | layout | - |
| V01 | 2026-11-28 | audit | dati | Campi di forma delle regole non letti | da verificare | aperto | visto | altro | - |
| V02 | 2026-11-28 | audit | dati | Campi che cambiano quando vale una regola, non letti | da verificare | aperto | visto | altro | - |
| V03 | 2026-11-28 | audit | dati | Spunte accese di partenza nei dati e spente nell'app | da verificare | aperto | visto | altro | - |
```

## Che cosa il censimento non contiene

Il parsing del vault non copre tutto ciò che sta sotto `src/audit`.

| Fuori | Che cos'è | Serve ai fix? |
|---|---|---|
| `featLevelGate.known.ts`, `featSlugOnly.known.ts` | vuoti | no |
| `classIdText`, `featSlugUnknown`, `featSlugClassFeature`, `featSlugConstants` | casi di guardie sul codice, spiegati come voluti | no |
| `rangeRules.known.ts` | lacune di gittata dichiarate e decise | no |
| K16 per occorrenza: gruppi «non verificato» ed «eccezione» | restano numeri nella nota di audit, non difetti; dentro c'è almeno `stirpe:anadi-cambia-forma` (pannello che non offre la forma) | da rivedere a parte, non è nei lotti |
| `testoIt.eccezioni.ts` | casi voluti; **2 «da decidere nella fase dei fix»** (nomi delle creature) | con T22 |
| `MATERIALI_SENZA_PREZZO`, eccezioni di K9, BG, TD e rune | dichiarazioni e differenze volute | no (ma N30 nasce dai materiali senza prezzo) |
| Cricchetti fuori da `src/audit` | `situationalRowNames.test.ts` (55 righe in attesa: con T06), `weaponNotes.test.ts` (note delle armi, C16), `loader.fidelity` (`KNOWN_GAPS` con «seguito»), `situationalToggleCoverage` (`KNOWN_MISSING`) | non censiti |
| `archetype-testmatrix.audit.test.ts` | elenco `KNOWN_BUGS` vuoto | no |

## Limiti

- **Nessuna corsa:** cause, file dell'app e tocchi indiretti vengono dalle note degli elenchi, dai report e da ricerche nel codice. Dove due audit sembrano la stessa causa le ho unite solo se le note lo dicono o parlano dello stesso oggetto (N10, N18, N19, N20, T01-T03, T05, T16, T17).
- **Il testo italiano è diviso per causa con regole mie** su componente e testo (le note del vault raggruppano per componente). Le righe sono 1.010; il report dell'audit, più vecchio, ne contava 997.
- **«fix» non è una verifica sui manuali:** per ogni talento, privilegio o oggetto il brief del fix deve far leggere la description.
- **Punti dei lotti:** sono stime. 2I ne ha 4 e 2L raccoglie cinque cause piccole: oltre la misura di DELEGA, da dividere se serve.
- **File non nominati:** per T09, T21, T24, T26, L02, L04 e V01 non so indicare i file; la disgiunzione dei lotti che le contengono (2J, 2P, 2R, 3B, 3C, 3D, 3E) non è controllata per quella parte.
- Non ho cercato doppioni nuovi tra i difetti di audit diversi, oltre alle unioni dette sopra. In particolare le forme (N08, N09) guardano gli stessi effetti da due audit: chi le corregge controlli se una voce di K16 sparisce con un fix di `compagni`.

## Checklist (DELEGA)

1-9, 11, 13-16: non applicabili (nessun codice, nessuna stringa, nessun dato cambiato). 10. Il report dice quello che fa il codice: i percorsi citati esistono e i conteggi vengono dallo script; le diagnosi non sono provate. 12. Advisor: sì.

## Test visti rossi prima del fix

Nessuno: nessun fix e nessun test scritto o lanciato. `test:guardie` non lanciato: la PR è un solo report.

## Comandi eseguiti

Solo lettura: `git`, ricerche nei file, e script nello scratchpad che usano gli adattatori di `scripts/obsidian/fonti.mjs` (censimento), dividono le righe per causa, cercano le rese dei nomi, i file dell'app e i bug del registro. Nessun `vitest`, `tsc`, lint, build o browser.

## Advisor

1. **Prima di scrivere:** guardare la forma di ogni contatore (per chiave, aggregato, file riscritto); cercare apposta le cause che stanno in due elenchi; dire che cosa il parsing lascia fuori; controllare i tocchi indiretti; non segnare «fix» senza una fonte; per i campi delle regole fare pochi gruppi di triage; cercare ogni termine anche nelle rese del repo; righe del registro con segnaposto; controllare anche le collisioni sui file dell'app.
2. **A lavoro committato (`dd7e7b9be`):** il controllo provava che ogni causa ha un lotto, **non** che i lotti fossero disgiunti. Corretti dopo il rilievo: matrice calcolata dei giri (attese di 2Q e di altri lotti sbagliate o mancanti; regola per i dizionari); N15 spostata nell'ondata 2 perché è di testo; sezione sulle fotografie intere; ST-01 tocca il testo; T28 non è una decisione aperta (C2 decisa dal coordinatore) e va con `DetailModal`; «Animate Dead» non è un termine nuovo; N25 è B032; T14 aveva due righe «status» finite in T15 e T22 (chiavi tagliate); T07 verificato sulle descrizioni; voci C1-C23, con C12 e C13 fuori da ogni elenco; profondità dei giri.

## Da ricontrollare nel browser

Niente.
