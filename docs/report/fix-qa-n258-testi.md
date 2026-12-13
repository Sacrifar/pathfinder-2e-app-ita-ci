# Fix QA n258: testi

## Esito
Fatto, tranne «Da decidere» 3 (lasciato com'è, motivo sotto). Branch `claude/fix-qa-n258-testi` da `bb842e644`.
`test:guardie` e orfani delle creature verdi.

## File e comportamento
- **Basso 6** (`pf2eAnnotationParser.ts`, `pf2e-loader.ts`): in inglese, dopo «persistent poison damage equal to » la formula non ripete «persistent poison», nei due percorsi (parser ricco e `stripHtml`). Nei dati la frase c'è solo nei tre Fucili Ragno. Italiano già giusto (provato).
  `description`: «they take persistent poison damage equal to @Damage[(1d4+@item.system.damage.dice)[persistent,poison]]».
- **Basso 8** (`spells.it.json`): «Volume» → «Ingombro» in 10 incantesimi, non 3: `5MTabjj3t9ctdJi2`, `ET2BYfeNaHqfZIWs`, `kcYCWMd1NVCJ5Zbu`, `IhwREVWG0OzzrbWA`, `7dKtMehJ6YrXwJLR`, `cf7Jkm39uEjUFtHt`, `RqUpZmKtfnDEKkcf`, `0fYE64odlKqISzft`, `f9duI5d8xNYqxI8d`, `89Hj5QuqvcwVXcqj`. Gli altri «volume» sono suono, libri o capienza fisica.
- **Basso 9**: «primale/i» → «primordiale/i» in `feats.it.json`, `equipment.it.json`, `equipment-combat.it.json` e anche in `eidolonTemplates.ts`, `druidGaps.ts`, `it.ts` (2 etichette). Guardia nuova in `seguiti3ItalianResidue.test.ts`.
- **Basso 14**: il tiro pubblicava già `{en, it}`, ma il giocatore in inglese non carica i nomi italiani, quindi `it` = `en`. Ora chi legge in italiano cerca il nome (oggetti, poi incantesimi) in `SessionPanel.tsx` (`rollLabel.ts`, `resolveNameIt`). Vale anche per i tiri già nel registro. Payload invariato; i nomi personalizzati restano com'erano.
- **Da decidere 3, Dead Vault**: non tradotto. `translations.ts` lo tiene tra i nomi propri che «restano uguali» (con Abaddon, Axis, Maelstrom, Nirvana) nel blocco delle Conoscenze N4, approvato dall'utente il 2026-12-03. Per cambiarlo serve una sua decisione; resa proposta: «Cripta dei Morti» (tocca `creatures-summon.json`, nomi delle capacità, testi e descrizioni delle creature).

## Comandi eseguiti
- vitest mirati (`maxForks=2`): rollLabel, rollLabelViewerNames, weaponDiceAnnotation, parser, loader, seguiti3, SessionPanel*: verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (3 avvisi `any` preesistenti nel loader).
- test:guardie: tutto verde in 705 s. Orfani delle creature (evocazioni, bestiario, descrizioni): 3 file, 5 test verdi.
- Rilievo della revisione #596: atteso di `defenseTypeLabel.test.ts` aggiornato a «primordiali» (12 test verdi). Mancava dai miei test mirati (checklist 14).

## Checklist
1. Sì (vedi sotto). 2. Sì. 3. Sì. 4. N.a. 5. N.a. 6. N.a. 7. N.a. 8. Sì: il registro è lo stesso `SessionPanel`. 9. N.a. 10. Sì. 11. Sì per il basso 6. 12. Advisor: vedi report finale. 13. Sì: i 7 incantesimi in più sono tutti «Bulk» nel contesto. 14. Sì, test dell'area. 15. Sì: due percorsi della descrizione; unico lettore delle etichette è `SessionPanel`. 16. Sì: nessuna chiave cambiata.

## Test visti rossi prima del fix
- `weaponDiceAnnotation.test.ts` › la frase inglese non ripete «persistent poison».
- `seguiti3ItalianResidue.test.ts` › primal non si dice «primale/primali» (rosso sui file ancora da correggere).
- `rollLabelViewerNames.test.ts`: nato insieme al codice, mai visto rosso.

## Inglese delle sostituzioni (letto dalla `description` o dai tratti)
- Ingombro: Dome of Tranquility «larger than 1 Bulk»; Instant Pottery «up to light Bulk»; Helpful Wood Spirits «greater than 2 Bulk»; Iron Gut «light or negligible Bulk»; Magnetic Attraction «three times the total Bulk»; Sea Surge «objects of 1 Bulk or less»; Still Life Storage «up to 3 Bulk»; Rusting Grasp «its Bulk is 1 higher»; Magic Mailbox «no more than 3 Bulk»; Ferrous Form «Your Bulk doubles».
- primordiale (tutti «primal»): Wintershot, Satchel of Numberless Seeds, Wandering Pipe (tratto primal); Heart of the Kaiju (tratto); Verdant Presence «cast a primal spell»; Natural Magnetism, Horn and Bone Incantation, World-Protector's Hospitality «primal innate spells»; Witness of Earth «primal magic»; Miraculous Medic, Violent Vines, Arboreal Conversationalist, Kijimuna Whistle, Venomous Touch «innate primal spell»; Draconic Acolyte, Hedge Mage «primal for Nature»; Magaambyan Attendant «arcane or primal cantrip»; Halcyon Speaker «primal spell slots»; Tap Vitality «primal for a fey»; Rain-Scribe Sustenance «primal power»; Spellmaster's Resilience, Interfering Surge (elenco delle tradizioni).
- Nei file a mano (`eidolonTemplates.ts`, `druidGaps.ts`, `it.ts`) il testo inglese accanto dice «primal».

## Altri lettori controllati
Etichette dei tiri: `SessionPanel` (unico che mostra tiri altrui); `sessionNames.ts` (riscrive i nomi dei mostri, parti `{en,it}` intatte), `GMMonsterStatBlock` (tiri del GM stesso), `gmRollSecrets`, `useDiceRoller` (solo trasporto). Frase del basso 6: in tutto `src/data/pf2e` solo i tre Fucili Ragno hanno quella forma, quindi nessuna chiave dei testi creatura cambia.

## Test: note
Aspettative riscritte in `weaponDiceAnnotation.test.ts`: da «<formula> persistent» a «damage equal to <formula>.»; tolta quella su `description` con «persistent poison» ripetuto (sostituita). Le prove sul parser del basso 6 sono girate solo dopo il fix (vista rossa solo quella sul loader). Il test del pannello per il basso 14 è nato dopo il codice.

## Decisioni richieste
Dead Vault: resta, perché approvato dall'utente (`docs/GLOSSARIO-IT.md` righe 171, 2026-12-03, e 479; commento in `translations.ts`). Il coordinatore conferma: resta in originale. Nessuna decisione aperta.

## Advisor
Una consultazione prima della PR: aggiunti il test sul pannello, i talenti nella ricerca del nome, l'inglese delle sostituzioni e queste sezioni.

## Da ricontrollare nel browser
- Fucile Ragno (6): scheda in inglese, fixture con un guerriero qualsiasi; Inventario → aggiungi «Spider Gun» → apri il dettaglio: «they take persistent poison damage equal to 1d4+2.» senza ripetizione.
- Incantesimi (8): Sfoglia in italiano → incantesimo «Dome of Tranquility»: «qualcosa di Ingombro superiore a 1».
- Talenti (9): Sfoglia in italiano → talento «Verdant Presence»: «lanci un incantesimo primordiale».
- Registro (14): 5181 GM in italiano, 5182 giocatore (Horatio) in inglese; tira l'attacco con lo Shortbow: il GM legge «Attacco: Arco Corto».

## Non verificato
Browser.
