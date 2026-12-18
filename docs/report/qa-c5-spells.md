# QA tab Incantesimi dopo la divisione di SpellsPanel (lotto C5)

Ricontrollo nel browser sul codice di `origin/main` (a47651fcb, PR 122): worktree `qa-c5-spells`, dev server avviato da quel worktree sulla porta 5291. Verificato che sia il codice nuovo: `curl -sI .../src/components/desktop/spells/SpellBrowserModal.tsx` → `Content-Type: text/javascript`. Playwright 1.64.1, kit `scripts/qa/lib.mjs`, larghezze 1440 e 375, lingua IT. Solo verifica: nessuna modifica al codice dell'app.

Fixture: Mago L20 (Q10), Stregone L20 (Q11, Q11b con innato), Magus L5 (Q22p), Chierico L12 con oggetti (Q13c), Mago L10 con oggetti (Q10o). Nessun fixture con riti: il rito è stato imparato dal browser.

## Esito per riga

| # | Riga | 1440 | 375 | Note |
|---|---|---|---|---|
| 1 | Tab Incantesimi e sotto-tab (Classe / Focalizzazione / Rituali / Innati) si aprono, nessun overflow orizzontale | OK | OK | scrollWidth = innerWidth per ogni sotto-tab, 5 fixture |
| 2 | Preparare uno slot dal browser (Mago, rango 4, Palla di Fuoco di rango 3 = intensificato) | OK | OK | riga mostra 8d6 (6d6 + 2d6), modale si chiude |
| 3 | Lancio da slot: slot 3/3 → 2/3, nessun errore in console | OK | OK | |
| 4 | Finestra dadi dalla cella Azioni (Palla di Fuoco R4) | OK | OK | titolo «(RANGO 4)», CD 44, sezione Danno |
| 5 | «Ripeti ultima preparazione» dopo riposo lungo | OK | OK* | con preparazione identica il pulsante non c'è (voluto: serve solo se differisce); dopo aver tolto lo spell compare e ripristina Palla di Fuoco R4 intensificata, nessun «saltato». *Su mobile il riposo lungo non è stato provato (pulsante «Riposo» non trovato nella barra mobile): usato «Ripristina tutti gli slot incantesimo», stesso esito |
| 6 | Incantesimo con tiro per colpire (Raggio di Gelo): Attacco, Danno, Critico, Triplo (×3) | OK | OK | 1440: attacco 52, danno 27, critico 65, triplo 88; 375: 43 / 18 / 53 / 85 (importi coerenti con 11d4, ×2, ×3) |
| 7 | Freccia Acida (tiro per colpire + persistente a ogni colpo) | OK | OK | pulsanti Critico e Triplo presenti, «5d8 acido + 2d6 acido persistente» al rango 4 |
| 8 | Persistente «solo su fallimento» (Dolore Fantasma R4): pulsante separato | **KO** | **KO** | il pulsante c'è, ma il valore è 1d4 al rango 4 (atteso 4d4: «rango d4», vedi KO1) |
| 9 | Stregone: repertorio (impara incantesimo, lancio che consuma lo slot) | OK | OK | |
| 10 | Stregone: incantesimo di firma (casella, comparsa ai ranghi superiori, lancio da rango 5, rimozione) | OK | OK | slot rango 3 e 5 consumati correttamente |
| 11 | Focus: lancio spende il Punto Focalizzazione (1/1 → 0/1), riposo lungo lo ripristina | OK | OK* | Stregone (Lancia Uncinata) e Magus (Assalto Dimensionale); *riposo lungo non provato su mobile |
| 12 | Innati dal retaggio (∞ usi) con pannello dadi | OK | OK | |
| 13 | Innati da oggetti: lancio consuma l'uso (1/1 → 0/1), si apre la finestra dei dadi giusta (Guarigione R3, Palla di Fuoco, Frustata di Vitalità) | OK | OK | |
| 14 | Rituali: aggiungere un rito, compare in elenco | OK | OK | |
| 15 | Chierico preparato (Guarigione) e Magus preparato (Armatura Mistica): prepara, dadi, lancio, slot consumato | OK | OK | |
| 16 | Console | OK | OK | nessun errore; solo avvisi noti (meta apple-mobile, `[proficiency]` del Barbaro) |

## KO

**KO1 — Danno persistente «solo su fallimento» non intensificato al rango di lancio** (gravità media)
- Passi: Mago L20, impara Dolore Fantasma (filtro «Tutte le tradizioni»), preparalo in uno slot di rango 4, apri la finestra dei dadi.
- Atteso: il dato (`spellPersistentFromText.ts`: «rank d4 persistent mental, +1d4 per rank») dà 4d4 a rango 4 (come il danno iniziale, 8d4).
- Osservato: pulsante «Danno persistente (solo su fallimento): 1d4 mentale persistente»; il danno iniziale è giusto (8d4). Screenshot: `qa-c5-spells/KO1-persistente-1d4-rango4-desktop.png` e `...-mobile.png`.
- Verificato: `getFailurePersistentDamage(spell, 4)` da solo restituisce 4d4 (prova con un test temporaneo, poi cancellato), quindi il difetto è nel valore che gli arriva.
- File sospetto (letto, non provato): `src/utils/spellFailurePersistent.ts:17` usa `spell.rank` come rango base; la riga di uno slot è una copia «intensificata» con `rank` = rango dello slot (`SpellsPanel.tsx:455`, `rank: level`), quindi i passi diventano 0. Servirebbe `spell.baseRank ?? spell.rank`. Lo stesso valore probabilmente sbaglia nel dettaglio (`SpellsPanel.tsx:1209`, `SpellBrowserModal.tsx:207`). Non verificato se è anteriore alla divisione di SpellsPanel (il codice del persistente è del lotto B6).

## Seguito (stesso branch)
- **KO1 corretto**: causa = `getFailurePersistentDamage` prendeva `spell.rank` come rango base, ma la copia dello slot ha `rank` = rango dello slot e `baseRank` = rango originale (mancava il rango base; il rango di lancio arrivava giusto). Ora usa `spell.baseRank ?? spell.rank` (`src/utils/spellFailurePersistent.ts`). Test nuovo `src/utils/spellFailurePersistent.test.ts` (Dolore Fantasma R1/R4, Acid Grip R2/R4 con intervallo 2, Combustion R3/R5). Nel browser: Dolore Fantasma R4 ora «4d4 persistente» a 1440 e 375; Freccia Acida invariata. Il test DOM puro non è stato scritto: la prova è la verifica nel browser.
- **«Patto Demoniaco» doppio**: non è un inserimento doppio. Sono due rituali diversi dei dati Foundry: `daemonic-pact` (legacy, Bestiary 2, richiama daemon) e `demonic-pact` (remaster, Monster Core), entrambi di rango 1, tradotti allo stesso modo. È già una coppia nota e accettata in `src/data/i18n/nomi-duplicati-whitelist.json` (stato `coppia-legacy-remaster`, una delle 6). Nessuna modifica; se si vuole distinguerli serve una decisione sul nome italiano.
- **Riposo lungo su mobile**: c'è, nella tab Difesa («Riposo e recupero degli slot», apre lo stesso RestModal; `MobileCharacterSheet.tsx:412`). Provato: Stregone con focus speso 0/1 → riposo lungo → 1/1.

## Fuori lista (annotate, non indagate)
- Nell'elenco dei riti compaiono due voci «Patto Demoniaco» (e un «Patto Diabolico»): da controllare nei dati se sono doppioni o due riti diversi.
- Nella riga di uno slot dopo il lancio il pulsante resta «Lancia» (lo stato «consumato» si legge solo dal contatore 2/3 e dal salvataggio); non guardato a colpo d'occhio se la riga è atenuata.
- Su mobile il pulsante «Riposo» non è nella barra della tab Incantesimi: non è stato cercato altrove.

## Non provato
- Triplo con tiro per colpire provato solo su Raggio di Gelo e Freccia Acida (pulsanti presenti; valori controllati solo su Raggio di Gelo).
- Persistente su fallimento dopo il lancio vero (tiro del pulsante) e uso a rango diverso da 4.
- Rituali con fixture che li abbia già; riposo lungo su mobile.
