## 2026-11-05 (delega sonnet: slot abilità extra per addestramento duplicato)
- **Obiettivo**: se più fonti (classe, background, scelte, eredità, stile/specializzazione) addestrano la stessa abilità, al livello 1 compare 1 slot libero in più (caso: Raider + Braggart → Intimidazione doppia). Pathbuilder lo mostra, noi no: `getSkillTrainingSlots` non conta i doppioni e `SkillOverlapBonusModal` non è collegato.
- **Responsabile**: subagente sonnet (unico scrittore); coordinatore per la revisione. Codex non usato: `~/.codex/config.toml` contiene `service_tier = "default"` (regola AGENTS.md: non lanciare), alternanza da riprendere con la prossima delega.
- **File assegnati**: `src/utils/skillTrainingSlots.ts` (+test), `SkillTrainingModal.tsx`, `featurePlanChoices.ts` (se necessario), `src/i18n/en.ts`/`it.ts`.
- **Modifiche non committate presenti (di chi)**: `.claude/skills/`, `docs/ux-reports/` (altri, non toccare).
- **Stato**: delega in corso. Nessun commit.
- **Baseline**: 2026-11-05, branch main, HEAD `dc68a936`; suite non rieseguita.
- **Prossimo passo**: rivedere diff e report, poi suite completa, tsc, lint.
- **Esito (2026-11-05)**: sonnet ha finito. `getSkillOverlapSlots` in `skillTrainingSlots.ts` (+1 slot per fonte ridondante), `SkillTrainingModal` mostra "+N", stile/lignaggio gratuiti nei pick, chiave i18n `builder.skillOverlapSlots`. Test mirati 48/48, tsc e eslint sui file toccati ok. Suite completa/tsc/lint integrati affidati a pf2e-checker. Branch `fix/skill-training-overlap-slots`. Non verificato nel browser; `skillIncreases[0]` legacy fuori dal conteggio; `heritageSkillChoice` non applicato in `recalculateSkills`; `SkillOverlapBonusModal` ancora inutilizzato.

## 2026-11-05 (delega sonnet: pannello armature Defense + prereq competenze armatura/arma)
- **Obiettivo**: (A) riga competenze armature (Unarmored/Light/Medium/Heavy, T/E/M/L + bonus) in `DefensePanel.tsx` come quella delle armi; (B) `prereqValidator` non valuta "trained in light armor and simple weapons" (Duelist Dedication risultava non disponibile).
- **Responsabile**: subagente sonnet (unico scrittore). Codex non usato: `service_tier = "default"` in `~/.codex/config.toml`.
- **File assegnati**: `DefensePanel.tsx`, `desktop.css` (aggiunte), `en.ts`/`it.ts`, `prereqValidator.ts`, `unmetFeatPrereqs.ts` + test.
- **Modifiche non committate presenti (di chi)**: `.claude/skills/`, `docs/ux-reports/` (altri). Branch `fix/skill-training-overlap-slots`, PR 54 già aperta e deployata: questo lavoro NON è in quella PR.
- **Stato**: delega in corso, nessun commit.
- **Esito (2026-11-05)**: sonnet ha finito. Riga competenze armature in `DefensePanel.tsx` (stili armi riusati, chiavi `armorProficiency.*`); `checkGearProficiencyPrereq` in `prereqValidator.ts` (+7 test) per "trained in light armor and simple weapons". Controlli integrati: tsc ok, lint 0 errori, suite 176 file / 2032 test verdi. Branch `fix/armor-proficiency-prereqs` (sopra quello della PR 54). Non verificato nel browser; causa di "Quick Drawfeat" nel dettaglio talento non trovata (sospetto componente chip GrantItem).

## 2026-11-05 (delega sonnet: etichetta modificatori opzionali con predicati grezzi)
- **Obiettivo**: il modificatore opzionale di You're Next mostra "(You're Next: Action: Demoralize, Youre Next)" (predicati Foundry grezzi); renderlo leggibile e localizzato.
- **Responsabile**: subagente sonnet (unico scrittore). Codex non usato (`service_tier` nel config).
- **Stato**: delega in corso, nessun commit. Branch attuale `fix/armor-proficiency-prereqs` (PR 55 aperta, stacked su PR 54): questo lavoro va su un branch nuovo.
- **Aperto non assegnato**: testo "Quick Drawfeat"/"Duelist" nel dettaglio di Duelist Dedication.
- **Esito subagente etichetta (2026-11-05)**: `rollAtomLabel.ts`/`useRollAtomFormatter.ts`/`OptionalModifierTicks.tsx`/`SituationalEffectsPanel.tsx` + i18n ("Solo con azione") + test; tsc/eslint/test mirati ok; diff NON ancora rivisto dal coordinatore, suite completa non eseguita, non committato.
- **Audit prerequisiti spezzati (2026-11-05, sola lettura, file temporaneo rimosso)**: `parseAndCheckPrereq` spezza su " and " senza propagare il rank: ~25 talenti con "trained/expert in X and Y" restano non soddisfatti (Vicious Critique, Alter Ego, Archaeologist, Bellflower Tiller, Eagle Knight, Field Propagandist, Guerrilla, Half-Truths, Rivethun x3, Scout, Ulfen Guard, Tumbling Theft/Diversion, Threatening Pursuit, Terrain Ghost, Prophet of Kalistrade, Farabellus Flip, Master's Counterspell, Jalmeri Heavenseeker); frasi non supportate (master at Deception, legendary Stealth, expert strikes, expert/master proficiency in a weapon...). Nessuna correzione applicata.

## 2026-11-05 (checkpoint a fine budget)
- **Obiettivo**: (1) slot abilità extra per doppioni; (2) competenze armatura in Defense; (3) prerequisiti "rank in lista"; (4) etichetta modificatori opzionali; (5) Finisher sulla scheda arma, tipo Precision, righe Precise Strike tolte dal pannello situazionale, audit regole.
- **Stato git**: PR 54 MERGIATA in `main` (`a95047be`, solo slot abilità). PR 55 (competenze armatura + prereq + etichetta) mergiata alle 01:07 nel branch `fix/skill-training-overlap-slots` DOPO che la 54 era già in `main`: il suo contenuto (commit `18d11ce8`, `02a5f633`) NON è in `main`. Branch `fix/armor-proficiency-prereqs` contiene tutto fino a `02a5f633`. Hosting pubblicato fino a `02a5f633` (contiene 1-4, non 5).
- **NON committato (verificato: tsc ok, lint 0 errori, suite 177 file / 2095 test verdi, NON nel browser)**: `GlobalDiceDisplay.tsx`, `WeaponsPanel.tsx`, `SituationalEffectsPanel.tsx`, `types/dice.ts`, `optionalRollStore.ts` (scope per arma), `situationalEffects.ts` (+test; precision/persistent/splash, `groupsForPanel`), `en.ts`/`it.ts`, nuovi `weaponOptionalModifiers.ts` (+test). Estranei, non toccare: `.claude/skills/`, `docs/ux-reports/`.
- **Prossimo passo**: (a) nuovo branch da `origin/main`, portarci `18d11ce8` e `02a5f633` (cherry-pick) più il lavoro non committato, PR verso `main`, poi deploy; (b) aperti: modificatori `critical: true` (27 regole) applicati sempre, `downgrade` su `dying.recoveryDC`, `multiply` snare, refuso `diceSize` Dwarven Thrower, Finisher ancora nella sezione "optional" del pannello situazionale, testo "Quick Drawfeat"/"Duelist" nel dettaglio di Duelist Dedication (probabile componente chip GrantItem); (c) approssimazioni prereq da confermare (Jalmeri sempre soddisfatto, rank incantesimo unico, rank arma massimo).
- **Codex**: non usato per `service_tier = "default"` in `~/.codex/config.toml`.

## 2026-11-05 — portare il lavoro in main (sessione delegata)
- Branch locale `fix/finisher-precision-armor-defense` creato da `fix/armor-proficiency-prereqs` (contiene già `18d11ce8` e `02a5f633` sopra `ceee0e05`, il cui albero è identico a `origin/main` `a95047be`: nessun cherry-pick necessario). Modifiche non committate portate con sé (Finisher per arma, Precision, stringhe, HANDOFF). `.claude/skills/` e `docs/ux-reports/` non toccati.
- Baseline: `tsc -b` ok; lint 0 errori (115 warning); test 177 file / 2095 verdi.
- QA browser delegata a sonnet (in corso). Commit/PR/deploy in attesa di conferma utente.
- Lavori separati da proporre: `critical: true` sempre applicato (27 regole), `downgrade` su `dying.recoveryDC`, `multiply` sugli snare, refuso `diceSize` Dwarven Thrower, Finisher ancora in "optional", testo "Quick Drawfeat"/"Duelist", approssimazioni prerequisiti.

