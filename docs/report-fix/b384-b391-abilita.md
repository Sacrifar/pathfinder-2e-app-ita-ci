# B384 + B391: abilità iniziali di Taumaturgo e Animista

## Esito
- **B384 (Taumaturgo)**: tolto il ramo `raw.name === 'Thaumaturge'` da `transformClass` ([pf2e-loader.ts](../../src/data/pf2e-loader.ts)). Le quattro abilità (Arcano, Natura, Occultismo, Religione) restano in `trainedSkills`, senza `skillChoices`. Corretti i commenti del loader (blocco r. 1279 e doc di `LoadedClass.skillChoices`).
- **B391 (Animista)**: aggiunto il caso `raw.name === 'Animist'`: `skillChoices = { flag: 'animistSkill', options: ['nature', 'occultism'] }`, Religione resta fissa da `trainedSkills`. Scelta caso nel loader (come per Commander/Warfare Lore) e non errata: il sistema errata non ha target `class` con campi di questo tipo e il dato Foundry non ha una regola ChoiceSet da correggere.
- Il flusso di scelta è già generico: `featurePlanChoices.ts:107` costruisce la voce `class-skill` da `classData.skillChoices.options` e `recalcAbilitiesSkills.ts:216` applica `classSkillChoice`, quindi l'Animista ottiene la scelta come il Guerriero senza altre modifiche.

## File cambiati
- `src/data/pf2e-loader.ts` (solo il blocco skill di `transformClass` e il commento del tipo)
- `src/data/pf2e-loader.classSkills.test.ts` (nuovo)
- `src/utils/__reference__/specs/thaumaturge.ts`: tolte le 16 known `cand-taumaturgo-abilita` e il commento
- `src/utils/__reference__/specs/animist.ts`: tolte le 4 known `skill:nature` (L5-7b-5)
- `docs/BUG-REGISTRO.md`: B384 e B391 `corretto`

## Prove
- Test unitari su `getClasses()`: Taumaturgo `trainedSkills` = le 4 abilità e `skillChoices` assente; Animista `trainedSkills` = `['religion']` e `skillChoices.options` = `['nature','occultism']`; Guerriero invariato (Acrobatica/Atletica).
- `src/utils/__reference__`: le spec ora passano senza le known (la scheda attesa dal manuale coincide con il calcolo).

## Da notare
- Il commento di `src/utils/recalcAbilitiesSkills.ts:215` cita ancora "Thaumturge: one of four" (file fuori dall'elenco consentito, non toccato): da correggere dal coordinatore o da chi lo possiede.
- Personaggi Taumaturgo salvati con `classSkillChoice` valorizzato: per il ricalcolo è ignorato (le quattro sono addestrate comunque), ma `skillTrainingSlots.ts:36` lo conta ancora come fonte di addestramento, quindi su quei salvataggi può dare uno slot di sovrapposizione in più. Caso limite di salvataggi vecchi, non corretto qui (servirebbe una pulizia in `migrateCharacter`, fuori dai file assegnati).
