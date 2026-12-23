# Competenza senza livello

## Esito

Completato su `claude/codex-senza-livello`, base `826a090b8`. Nessun commit, push o PR.

## File e comportamento

GM Core p. 85, righe 4462–4466. La competenza perde la componente di livello. Gradi 0/2/4/6/8 per decisione utente del 23/12. I calcoli del PG passano la variante a `getProficiencyBonusForRank`. I bonus senza grado ordinario usano la stessa componente `proficiencyLevel`.

| Causa | Correzione | Prova al 10° con variante |
|---|---|---|
| Mancava la variante in `spellStats` e `innateSpellStats` | Grado effettivo invariato, bonus comune anche per dediche e innati | Int 18 esperto +8/CD 18, Colpo Magico 18, innato Car 10 +2/CD 12, Eldritch Shot addestrato 12 |
| `formulaEvaluator.classDCTotalOf` includeva il livello | Variante per classe e dediche, intatto `@actor.level` | CD 16 come sulla scheda, modificatore 10 con dedica superiore |
| `assuredKnowledge` ignorava la variante | «10 + your proficiency bonus» in Ricordare Conoscenze | 14 come Assicurazione, Arcana +8, Natura non addestrata +0 di competenza |
| `trickMagicItem` aggiungeva il livello anche al lancio | «use your level as your proficiency bonus» diventa 0, «trained proficiency bonus» +2 da maestro, «expert proficiency bonus» +4 da leggendario. Corretto anche il ripiego della prova | Int 18, CD 14/14/16/18 da addestrato a leggendario |
| Ripieghi di `alchemistPoisons` e `inventorLightMortar`, TS e costrutto | Tolto solo il livello della competenza. Mortaio «using your Intelligence modifier» e «increases to expert». Costrutto «prototype construct companion» | Senza classe CD 14 e CA 16. Mortaio esperto CA 18, TS +8, 70 PF. Prototipo CA 15, Colpo +5, 90 PF |
| `data/pets.ts` non riceveva la variante | Opzioni dal padrone in anteprima, creazione, `companionStats` e `petStats`. `petAreaDamage` usa il grado del soffio («a trained DC … or an expert DC if the drake is specialized») | Eidolon aberrante CA 16, Tempra +6, Atletica +6 una sola volta. Orso CA 14 e attacco +5, draghetto 5d6 CD 16 |
| `mythic` sommava il livello agli innati e alla cavalcatura («Strikes are made at mythic proficiency») | Resta +10 | Innato CD 20. Cavalcatura al 18° attacco +15 e cura 36 |
| `CraftingPanel` sommava metà livello al bonus mostrato | Funzione comune, conservato il mezzo livello a variante spenta (difetto separato §3.3) | Progetti in italiano, esperto +4 anziché +9 |

Altri lettori controllati: `sheetStats` → `CombatColumn`, `MobileCharacterSheet`, `PhoneVitals`, `initiativeSkill`, `defenseDCs`, `gmSessionCharacter`, `printSheet`. Colpi concessi → `pf2e-math` e `printStrikes`. Magia → `spellPanelStats`, `printSpells`, `magusSpellstrikeStrike`, `eldritchShotStrike`. Compagni → `minionView`, `printCompanions`, `ClassCompanionPanel`. Il famiglio usa già CA e TS del padrone e `familiarSkillLevel`. L'esportazione JSON conserva la variante e i dati salvati, i lettori ricalcolano alla riapertura.

**Eccezioni esplicite per non addestrati lasciate invariate.** Il GM Core non specifica sostituzioni per Untrained Improvisation (livello −2/−1/intero), Eclectic Skill e Pathfinder Agent Dedication (livello), Martial Experience (armi), Tales of the Road (Sapienza locale). Anche il Mutageno Teatrale dà il livello a chi non è addestrato. Nessun cambiamento a questi effetti o ai loro requisiti.

## Passo successivo, non modificato

- Creature GM in `data/creatureIndex.ts:loadCreature`, `foundryCreatureToGMMonster.ts:foundryCreatureToGMMonster/convertSpellcasting`, `monsterAdjustments.ts:applyAdjustment`. Distinguere il livello della creatura da quello del PG.
- Evocazioni in `summonedCreatures.ts:createSummonedPet`, `summonModifiers.ts:computeModifiedStatblock`, `minionView.ts:statblockView` e `printCompanions.ts:summonCard`.
- Forme in `data/battleForms.ts:getBattleFormAtRank` e `battleFormView.ts:computeBattleFormView`. Separare CA, attacchi e abilità della forma dai valori propri del PG già ridotti.
- Pericoli in `gmEncounterLibrary.ts:planEncounterStart` e `encounterBudget.ts:hazardXp/encounterTotal`. Hanno livello e complessità per i PE, nessun blocco di CD da ridurre. Per le carte si veda `creatureDeckAttacker.ts:creatureDeckAttacker`.
- Oggetti in `itemActivations.ts:parseChecks/parseItemActivations` e `spellPanelStats.ts:getItemRowStats` (valori stampati prima del confronto con quelli del PG).
- Tabelle in `data/gmCheatSheet.ts:dcByLevel/spellRankDc/simpleDc/earnIncome` e `GMCheatSheet.tsx:DcTable/SimpleDcTables`. La CD per ingannare l'oggetto in `trickMagicItem.ts:getTrickCheck` resta quella del suo livello.

## Test visti rossi prima del fix

18 rossi su 88 test in 6 file, guardia inclusa. Confronto di partenza su sette classi al 10°. Aggiunta prima della correzione dei compagni la prova rossa dei dati di creazione. Le prove del PG sono già verdi a quel punto.

- `proficiencyBonus.test.ts` copre le prime sette righe e il Magus 10 → 20 → 10. Gli altri rossi erano in `eldritchShotStrike` (dedica), `soulVesselMount` (mitica), `petAreaDamage` (soffio), `CraftingPanel` (Progetti) e `proficiencyBonus.scan` (13 omissioni oltre a quella motivata di `proficiencyTicks.ts`). Tutti verdi dopo. I controlli già corretti sono prove di non regressione.

## Comandi eseguiti

- Vitest, due fork al massimo. Sonda temporanea rimossa, 1.432 valori numerici e testi con numeri identici a variante spenta per Evocatore con eidolon, Ranger con orso, Inventore con costrutto, Magus, Mago con famiglio, Alchimista e Bardo. Confrontati dopo ricalcolo i dati di stampa, la sessione GM e i calcoli toccati.
- `vitest.audit.config.ts` su K9 Stats, Spells, Minions, compagni e compagniCarte, 41 prove verdi.
- Audit `formulas.audit.test.ts`, 15 prove verdi.
- Vitest mirato su 115 file inclusi `importCycles` e `qaFixtures`. 7.585 verdi al primo giro, 32 salti condizionali delle fixture e un errore nella nuova prova DOM (cercava i due punti tra etichetta e valore). Corretta la lettura del valore nella carta. Ripetuti 8 file, 103 prove verdi inclusa CA 14 → 24 → 14. Totale al netto delle ripetizioni, 7.586 superate.
- `npx.cmd tsc -b` verde dopo aver gestito il campo facoltativo `breakdown` nel test. ESLint pulito sui file TS/TSX, anche sullo script con `--no-ignore`. Verdi `node --check scripts/test-guardie.mjs` e `git diff --check`.
- Banco `vitest.cert.config.ts`, un fork, parte 56/57 (`bard-20`), livelli 1–20. Numeri 6.357 confronti, situazioni 41.069, zero scarti. Il banco segnala 3 attesi mancanti sui numeri e 45 sulle situazioni. Nessuna eccezione aggiunta.
- test:guardie: non eseguito come da brief. Registrata la guardia per i prossimi giri.
- Contratto K7 sullo stesso `bard-20`, 80 armature e 120 confronti di attacco senza errori. Lezione nuova in `docs/lezioni/test-tipi-lint.md` — dopo numeri, la raccolta del contratto nello stesso fork è fallita per `fetch is not defined` di Firebase Auth. Passato da solo.

## Checklist

1. Rosso prima della correzione, sì per i difetti. Stampa dell'eidolon, DOM della carta e Colpo concesso aggiunti durante la revisione.
2. Stringhe bilingui, n.a. Nessun testo nuovo.
3. Inglese in interfaccia, n.a.
4. Slug e ID, n.a. Rilevatori invariati.
5. Livello, sì. Magus 10 → 20 → 10.
6. Righe situazionali, n.a.
7. Inventario, sì. Nessun dato aggiunto.
8. Desktop e mobile, sì tramite calcoli comuni e audit K9.
9. Doppia applicazione, sì. Atletica dell'eidolon e CA del mortaio.
10. Riscontro sul diff, sì.
11. Manuale, sì. GM Core p. 85 e descrizioni sopra.
12. Giro di critica, sì. Cambio della variante su carte esistenti, nuova carta, ritorno di livello e stampa.
13. Estensioni, sì. Competenza mitica e soffio del draghetto.
14. Test di area, mirati come da brief.
15. Lettori, sì. Elenco sopra.
16. Collisioni, n.a. Nessuna chiave cambiata.

## Da ricontrollare nel browser

Nessuna modifica di aspetto. Prove di interfaccia in DOM simulato.

## Non verificato

Niente suite completa, build, CI, giro intero del banco o browser reale. `check:delegato` imposta tre fork per i test vicini. Per rispettare il tetto di due ho eseguito direttamente i test, comprese le fixture QA, e i controlli del brief.

## Decisioni richieste

Nessuna.
