# Revisione limitata PR #781 (f4ed8e22f..5db1e4e8e, branch claude/fix-qa265-c)

Solo l'elenco chiuso A1-A9 e i difetti nuovi delle righe cambiate. Sola lettura, nessun test lanciato.

| Voce | Chiusa | Prova |
|---|---|---|
| A1 | sì | `ensureVerdantSeed` tolto da `ensureDruidGrants` e messo a `characterRecalculator.ts:212`, dopo `initializeWeaponProficiency`/`applySubfeaturesProficiencies`/`applyCustomProficiencies`; `verdantSeed.test.ts` `sheet()` ora fa UN ricalcolo con `weaponProficiencies: []`, più il caso «senza competenze (JSON importato)» |
| A2 | sì | `legacyVerdantPick`: «existing» + arma nello zaino (non `VERDANT_WEAPON_INSTANCE`) → `''`; `adoptLegacyVerdantPick` lo scrive una volta; test «con l'arma nello zaino» (seme vuoto, un solo Bastone con la runa, anche togliendo lo zaino) |
| A3 | sì | `legacyVerdantPick` legge `character.feats` grezzo; la casella ripiega su `legacyVerdantPick`; test Archetipo Libero / Doppia Classe spenti: nome accanto al talento, seme che torna riaccendendo |
| A4 | sì | `strikesMinMm` usa `strikeRowHeight(list[0])` + `PRINT_MORE_LINE_MM` se ci sono altre righe; test `it.each([1, 3])` con 24 Sapienze e critico di 150 caratteri |
| A5 | sì | `saved()` accetta anche `key.endsWith('_' + flag)`; caso «choiceMap senza indice» nel test (nessuna collisione: `_existingVerdantWeapon` non finisce con `_verdantWeapon`, maiuscola) |
| A6 | sì | `choiceMenuLabels.test.ts:96` passa per `recalculateCharacter`, cerca la casella per `parentId` e controlla l'elenco (Bastone, Clava, Falcetto, Lancia) |
| A7 | sì | opzione «Nessun seme»/«No seed» (valore `none` → `''`) solo con casella piena; test IT/EN: seme tolto, casella vuota, risposta vecchia che non torna |
| A8 | sì | prompt `druid.verdantWeapon` = «Arma del seme»/«Seed weapon» (unico uso: `featPlanChoices.ts:593`); l62 «falce verdeggiante» |
| A9 | sì | `descriptionIt` di Pristine Weapon senza «+1» (ferro freddo/argento, 1d6 sanguinamento, conforme al promemoria); «Riposo Verdeggiante»; due test |

## Limiti dichiarati

- **A2 (scegliere nella casella la stessa arma dello zaino crea una seconda voce): accettabile.** È lo stesso comportamento di ogni scelta fatta nella casella, la scheda resta com'era prima della PR, e marcare la voce dello zaino come seme richiederebbe un meccanismo nuovo. Scheda: copia di Q16 con `verdant-weapon` `["existing","","staff"]` e `+1 Staff` nello zaino; scegliere «Bastone» nella casella → due Bastoni, quello del seme senza runa.
- **A4 (con molte armi e Sapienze una Sapienza in più finisce in «+N»): accettabile.** Il posto riservato prima era sottostimato; le Sapienze sono per regola le prime a cadere e restano contate in «+N». Scheda: `stampa-molte-righe-L5.json` con più armi in mischia e a distanza.

## Difetti nuovi

Nessuno.

ESITO: 9 voci chiuse su 9, 0 difetti nuovi
