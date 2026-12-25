# Conoscenza Esoterica (Esoteric Lore) che non sale di grado

Branch `claude/fix-esoteric-lore`, base `origin/lavoro/migliorie-6` (623c75041). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/645

## Esito

**Per il Taumaturgo come prima classe il difetto non c'è**: Esoteric Lore saliva già (addestrata al 1°, esperta al 3°, maestra al 7°, leggendaria al 15°, su Carisma). La nota della revisione 644 guardava solo `classLoreRank`, che fa salire la sola Warfare Lore; il passo che fa salire Esoteric Lore è più avanti (`applyFeatSkillGrants`).

**Il difetto vero era nella Doppia Classe**: quel passo guardava solo la prima classe. Con il Taumaturgo come seconda classe la scheda non faceva salire la Lore (su questa base non la mostrava affatto). Stesso passo, stesso buco per la Conoscenza dei Non Morti (Undead Lore) del Necromante. Corretti entrambi in `src/utils/featSkillEffects.ts`.

## Regola

- Dark Archive (Remastered), Thaumaturge, «Esoteric Lore» (txt, righe ~1988-1994 e 2051): coincide con la description del privilegio: «At 3rd level, you become an expert in Esoteric Lore; at 7th level, you become a master in Esoteric Lore; and at 15th level, you become legendary in Esoteric Lore.» Usa il Carisma.
- Undead Lore (Impossible Magic), description del privilegio: «At 3rd level, you become an expert in Undead Lore; at 7th level, you become a master in Undead Lore; and at 15th level, you become legendary in Undead Lore.» Usa l'Intelligenza.
- Doppia Classe: per ogni statistica vale il grado più alto delle due classi.

## File

- `src/utils/featSkillEffects.ts`
- `src/utils/classLoreProgression.test.ts` (nuovo): tabella livello → grado per le due Lore, prima e seconda classe.

## Verifiche

- `classLoreProgression.test.ts`: 34 test verdi.
- `importCycles`, `featSkillGrantWalk`, `thaumaturgeExtras`, `existingLores`, `initiativeSkill`: 87 test verdi; lint dei file toccati pulito.
- test:guardie: esito verde (su 88c727f1e; 82 + 12 + 2 file).
- `check:delegato -- --base origin/lavoro/migliorie-6` senza `--audit`: ESITO VERDE (`tsc -b` 0 errori, eslint pulito, fixture QA verdi).
- Unione di prova con `claude/seconda-classe-competenze` (#644), poi annullata: senza conflitti. **Con** la correzione i 34 test sono verdi (una voce per Lore, caratteristica giusta, grado a 3, 7 e 15). **Senza** (il `featSkillEffects.ts` della #644) 18 rossi: la Conoscenza Esoterica della seconda classe resta «addestrata» e su Intelligenza.

## Checklist

1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: non applicabile, nessuna stringa nuova.
3. Nomi inglesi nell'interfaccia italiana: nessuno nuovo; le due Lore hanno già il nome italiano.
4. Slug e `_id`: non applicabile (si guarda il nome della classe).
5. Livello: sì, tabella 1-20 e discesa di livello.
6. Righe inerti nel pannello situazionale: non applicabile.
7. Dati calcolati non salvati: sì, le abilità si ricalcolano da zero.
8. Desktop e mobile: sì, stesso elenco delle abilità.
9. Doppia applicazione: sì, una sola voce per Lore (il test conta le voci); `raiseSkill` non abbassa mai.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, sopra.
12. Advisor: sì, una consultazione (ha chiesto la prova sull'unione con la #644).
13. Estensione ad altri oggetti: Undead Lore (vedi «Regola»), coperta dalla stessa tabella.
14. Test di tutta l'area: sì, i file che citano le due Lore.
15. Tutte le strade dello stesso dato: abilità, iniziativa (Paragon del Tomo) e stampa leggono `character.skills`.
16. Collisioni e doppioni: sì, vedi 9.

## Test visti rossi prima del fix

`classLoreProgression.test.ts`: tutte le righe «seconda classe (Doppia Classe)» e «con la variante spenta…» delle due Lore (18 rossi su 34); le 16 della prima classe erano già verdi.

## Da ricontrollare nel browser

A 1440 e 375 px, italiano.

| Passi | Atteso |
|---|---|
| Guerriero L7, accendere Doppia Classe e scegliere il Taumaturgo come seconda classe; linguetta Abilità | «Conoscenza Esoterica» maestro, su Carisma, una volta sola |
| Scendere al livello 2 | «Conoscenza Esoterica» addestrata |
| Spegnere Doppia Classe | «Conoscenza Esoterica» sparisce |
| Taumaturgo L15 senza Doppia Classe | «Conoscenza Esoterica» leggendaria, come prima |

## Non verificato

- Aspetto nel browser.
- Gli altri privilegi della seconda classe (per esempio Conoscenza Dubbia al Taumaturgo) sono dei lotti sulla seconda classe, non toccati.
