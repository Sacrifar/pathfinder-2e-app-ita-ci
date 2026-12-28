# Distintivi, Provocazione e Dedizione

## Esito
Quattro correzioni e due prove di conservazione su `claude/codex-z2u`, senza commit, push o PR. Aggiornata `MAPPA-APP.md`.

## File e comportamento
- `spellHeightening.ts` e `SpellRow.tsx` distinguono i gradi accessibili dagli incrementi calcolabili. Player Core pp. 99 e 297, Signature Spells «you can heighten these spells freely». Anche senza incrementi il grado segue lo slot. Le soglie fisse riguardano il beneficio, non l'apprendimento. Nessuna tabella nuova.
- Altri lettori controllati: `getEffectiveCastLevel`, `mainSpellRepertoire`, `SpellsPanel`, `printSpells`, `summonSources`, `restrictedSlotSpells`, `eldritchShotStrike`, `spellsPanelState`, `signatureSpellRules`, `prereqValidator`, `characterSpellIds`. Le firme gratuite non occupano posti né aggiungono ID. Le versioni apprese contano una volta. Calcolo del danno e testo invariati.
- `turnEffects.ts`, `RestModal.tsx` e `guardianTaunt.ts` condividono la scadenza. Taunt «Your enemy remains taunted until the start of your next turn» (Battlecry! p. 38). Group Taunt «up to three taunted enemies at a time» (p. 45) cambia il limite, Long-Distance Taunt la distanza. Nessuno dei talenti letti prolunga la durata. Fine turno conserva i nemici, inizio turno, fine incontro e riposo lungo svuotano solo l'elenco. Controllati anche `TurnControls` e il reset dell'iniziativa.
- `GuardianModal.tsx`, `en.ts` e `it.ts` mostrano entrambe le penalità tramite `getTauntPenalty`. Bodyguard «the penalty your taunted enemy takes increases to –2 against your charge» (Battlecry! p. 40). Vale al posto del −1 contro il protetto. A parità di ID vince l'ultimo nome scritto. Un rinnovo senza nome conserva quello già dato.
- `CharacterSheetPage.cambioClasse.dom.test.tsx` copre le due sequenze del brief, entrambe già verdi. Player Core pp. 215 e 217, Cleric Dedication «You can prepare two common cantrips each day», Basic Cleric Spellcasting concede uno slot per grado fino al 3° all'8°. Un primo controllo aggiuntivo su `preparedSlots.expended` era fuori percorso. La Dedizione usa `spellSlots.used` e il test lo verifica insieme al contatore dopo il lancio, il cambio e la riapertura.

## Comandi eseguiti
- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache` (EPERM su `node_modules/.vite/vitest/results.json` al primo giro). Potenziamenti 48/48. Su 24 file, 304 verdi e un rosso preesistente. Su 29 file, 3.995 verdi, 32 già escluse nelle fixture e l'aspettativa superata su Pietra Magica.
- `tsc -p <scratchpad>/tsconfig-z2-potenziati-codex.json` ed ESLint sui 15 file TS/TSX verdi. `git diff --check` verde.
- Giro finale senza cache, **500/500 in 30 file** (107 s), compresi Pietra Magica e tutti i 23 file vicini di `check:delegato`. Anche `qaFixtures.test.ts` verde in esecuzione diretta, 3.479 superate e 32 già escluse.
- `npm.cmd run check:delegato -- --no-tsc --allow <17 percorsi>` con `VITEST_MAX_FORKS=2` e minimo 1. Verdi area, residui, stili, report, parità EN/IT, dati e lint. Rossi i due avvii di Vitest (fixture e 23 file). Il log troncato non consente di confermare se sia lo stesso EPERM della cache. Richiesta di autorizzazione per ripetere il comando fallita.
- test:guardie: non avviato. Accesso negato a `Get-CimInstance` per il controllo richiesto sui processi attivi. Richiesta di autorizzazione fallita.

## Test visti rossi prima del fix
- `SpellsPanel.summonerSignature.dom.test.tsx` › Bardo 11 con Eroismo e Lenire, Eroismo appreso al 5°, Benedizione senza Heightened, grado intermedio riservato. Il selettore dei gruppi usa ora il test ID anche da chiusi.
- `spellHeightening.test.ts` › gradi intermedi con soglie fisse e incantesimi senza dati.
- `CharacterSheetPage.provocazione.dom.test.tsx` › tre scadenze con tre bersagli, penalità in italiano e inglese, Orco → Goblin. Tutti verdi dopo la modifica. In `guardianTaunt.test.ts` adeguata al brief la sola aspettativa sul nome nel rinnovo a elenco pieno, mantenendo la prova sull'originale.
- `CharacterSheetPage.libroBardo.dom.test.tsx` › distintivi ordinari senza preparazione. Sulla scheda vera al 6° mancavano Sonno, Invisibilità, Eroismo e Volare. Ora tornano anche dopo ricarica e 11° → 10° → 11°, con lo slot speso.
- `SpellsPanel.sacredSpells.dom.test.tsx` era rosso dopo il fix. Aspettava una riga di Pietra Magica perché manca il dato. Sacred Spells «They are signature spells for you». Il nuovo controllo richiede una riga per ciascun grado da 1 a 4, come per Infondere Vitalità.

## Checklist
1. Sì, rossi sopra. Dedizione già verde.
2. Sì, penalità IT ed EN.
3. Sì, nomi italiani nel DOM.
4. Sì, slug e ID nelle prove Guardiano.
5. Sì, cambi di livello e ritorno.
6. N.a., nessuna spunta situazionale.
7. N.a., inventario invariato.
8. Parziale, componenti condivisi, viste non misurate.
9. Sì, versione appresa e firma sovrapposte.
10. Sì, confronto con diff e risultati.
11. Sì, manuali e description sopra.
12. Sì, rinnovo vuoto, cambio del protetto, gruppo, riapertura, slot riservato e confronto con la base.
13. N.a., regola generale senza correzioni per nome.
14. Sì, mirati e vicini, eccezioni dichiarate.
15. Sì, lettori sopra.
16. Sì, una riga per grado e una per bersaglio.

## Da ricontrollare nel browser
Nessun CSS modificato. A 1440 e 375 px controllare questi casi.
- `SS1-bardo-incantesimi-sacri-L8.json`, Incantesimi, aprire i gradi 1–4. Pietra Magica e Infondere Vitalità una volta per grado, con stella e lucchetto.
- `QLV-01-guardiano-L4.json`, Creazione, scegliere Guardia del Corpo nello spazio di classe di 1°. Aprire Guardiano, Provocazione, provocare Orco con ID 1 e selezionare Kyra come protetto. Attesi −1 e −2 contro Kyra leggibili accanto al nemico. Ripetere con Goblin e ID 1. Resta Goblin. Chiudere e premere Inizio turno, riaprire Provocazione. Elenco vuoto e Kyra ancora selezionata.

## Non verificato
Nessun browser, suite completa, build, audit, banco o `tsc -b` completo.

## Decisioni richieste
`spellcastingInitializer.test.ts:131` › C1 ritrova il libro occulto. Riprodotto anche con tutti i file applicativi originali di `f0cbb6402`. La stampa dà [1, 1, 1] e il test attende [0, 1, 1]. Lenire distintivo appreso al 2° è lanciabile gratis al 1° secondo Signature Spells e la mappa. Lasciata invariata questa aspettativa preesistente, da allineare in coordinamento.
