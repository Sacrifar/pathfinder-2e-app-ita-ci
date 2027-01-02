# QA archetipi v6 — QA-H (punti 1, 4, 8) — REPORT PARZIALE

Data: 2026-11-09. Stato sotto test: branch `integrazione/fix-classi`, modifiche non committate. Dev server proprio su 5262 (fermato a fine lavoro). Playwright + Chromium unico, desktop 1366x768. Seed: `make()` crea il personaggio (Fighter L10, tutte le abilità addestrate, caratteristiche base); talenti e scelte con clic reali. Le armi del punto 4 sono aggiunte per seed in localStorage (l'aggiunta arma via UI non è raggiungibile con lo script).

Esito: **0 HIGH, 0 MEDIUM, 2 LOW**. Console: 0 errori in tutte le run. Il punto 8 è **non eseguito** per fine budget.

## Punto 1 — Dedizioni con Additional Lore a Lore fisso: OK (IT + EN)

| Caso | Esito |
|---|---|
| Eagle Knight (IT, background Brevic Noble) | OK. Riga libera "Conoscenza Aggiuntiva" senza figlio vuoto/[INCOMPLETO]. Riga skill "Conoscenza (Politica)" M +19. Lo storage ha `additional-lore` con scelta `Politics`, `grantedBy` eagle-knight-dedication. |
| Eagle Knight (IT, background Thuvian Unifier, già addestrato in Politics Lore) | OK. Compare il figlio "Conoscenza a tua scelta (es. Guerra)", vuoto, come da brief. Riga Politica unica M +19. |
| Eagle Knight (EN, stessi due casi) | OK. Figlio "Lore of your choice" solo con Politics già addestrato; assente con Brevic Noble. |
| Draconic Acolyte | OK. "Conoscenza (Draghi)", nessun figlio vuoto. |
| War Mage, Blackjacket, Golden Legionnaire | OK. "Conoscenza (Guerra)", nessun figlio vuoto. Golden Legionnaire si colloca al L4. |
| Wylderheart | OK. "Conoscenza (Demoni)", nessun figlio vuoto. |
| Twilight Talon, Ulfen Guard | Non verificati: bloccati dal prerequisito reale (Esperto in Inganno / Addestrato in Atletica e Intimidazione) sul personaggio di prova, comportamento corretto. Non riprovati con le abilità giuste. |
| Final Union | Non esiste come Dedizione nel dataset (cercato `final`/`union`: solo Final Rest, Final Spite). Non verificabile. |

## Punto 4 — Crescita Terribile (Tigre Mannara + Dire Growth): OK in IT; EN quasi completo

- Dedizione Werecreature scelta con "Tigre Mannara"; Crescita Terribile come talento L10.
- Pannello situazionale: Forma animale, Forma ibrida (solo velocità), Crescita Terribile una sola volta (Taglia Grande + "+2 Stato danni dei Colpi in mischia", prima "dipende anche dal tiro").
- Toggle ON: header TAGLIA Medio→Grande. Forma animale passa a ATTIVO. Toggle OFF (IT): TAGLIA Medio, Crescita spento; la forma animale resta ATTIVA, accettabile.
- Armi: compare il tick "+2 Crescita Terribile" su Pugno, Fauci, Artiglio, Spadone (Longsword), Pugnale (mischia). **Nessun tick sull'Arco Lungo** (distanza). OK.
- Dialog dadi (Longsword, tick spuntato): titolo "Tiro del danno: Longsword (+2 Crescita Terribile)", modificatore mostrato +7 (5+2), TOTALE coerente (d8 + 7). Il tick viene consumato dopo il tiro. OK.
- EN: pannello "Dire Growth", "Size: Large", "+2 Status – Melee Strike damage", tick "+2 Dire Growth" sulle armi in mischia, non sull'arco, tiro con tick OK. Il toggle OFF in EN non è stato confermato (lo script è andato in timeout per carico; la run IT è verde).

## Punto 8 — Stringhe IT: NON ESEGUITO

Da fare: modale Dottrina "Credo della Battaglia" in italiano; FeatBrowser plurale "richiede ancora 1 talento" / "N talenti"; dettaglio Dedizione Palatino "Talenti concessi" = "Egida Mistica" senza "ITEM"; "Cavaliere Infernale" coerente (titolo e descrizione Hellknight Dedication); prerequisiti Eagle Knight "Addestrato in Diplomazia e Società" e Red Mantis "Membro degli assassini della Mantide Rossa" in IT, in inglese in EN.

Dato parziale raccolto: nel selettore, la riga bloccata "Dedizione della Guardia Ulfen" mostra ancora il prerequisito in inglese ("member of the Ulfen Guard, trained in Athletics and Intimidation") sotto UI italiana (vedi LOW 1).

## Bug

| # | Sev. | Descrizione | Passi | Atteso / ottenuto | File sospetto |
|---|---|---|---|---|---|
| 1 | LOW | Prerequisito di Ulfen Guard Dedication non tradotto in IT | IT, Fighter L10, slot Talento di classe L2, cerca "Guardia Ulfen", apri il dettaglio | Atteso testo IT. Ottenuto "Prerequisiti: member of the Ulfen Guard, trained in Athletics and Intimidation". | prerequisiti non riconosciuti in `src/data/translations.ts` / `featSupplementRules.ts` (le traduzioni dedicate esistono solo per Eagle Knight e Red Mantis) |
| 2 | LOW | Il dialog dadi mostra il nome inglese dell'arma sotto UI IT | IT, Spadone, tick Crescita Terribile, Danno | Atteso "Spadone". Ottenuto "Tiro del danno: Longsword" e titolo "LONGSWORD" (la scheda mostra "Spadone"). Probabilmente preesistente. | dialog dadi / `useDiceRoller` (nome non localizzato) |

## NON verificato

Punto 8 (tutto). Twilight Talon e Ulfen Guard con abilità adeguate. Il toggle OFF di Crescita Terribile in EN. Tiro d'attacco con il tick (solo il danno). Reload dopo la scelta del Lore. Mobile (fuori da QA-H).

## Ripresa

Per completare QA-H: riusare gli script nello scratchpad `qa` (p10/p11 Eagle Knight, p12/p12c/p12d Crescita Terribile), avviare `npx vite --port 5262 --strictPort` e verificare il punto 8, poi aggiornare questo report.
