# Creature D1: descrizioni del primo blocco di animali, e le tre creature fuori tranche

## Esito

Scritti `creatures-descriptions/d01.it.json` (**74 descrizioni**, circa 54.000 caratteri inglesi: ratto gigante, aquila, anguilla elettrica, bisonte, cave fisher, deinonychus e le altre degli animali evocabili fino al livello 3) e `creatures-extra-texts/x01.it.json` (3 testi di capacità: Adept, Abberton Ruffian, Abyssal Drool). Distanze in metri, pesi in chili (1 lb = 0,5 kg), nomi propri di Golarion in originale (`docs/GLOSSARIO-IT.md`, riga sui nomi propri: Avistan, Garund, Casmaron, Taldor, Karazh, Numeria, Sarkoris, Geb, Druman, Nivi Rhombodazzle, Rummbrrlar, e i luoghi composti «Whistling Plains», «River Kingdoms», «Realm of the Mammoth Lords», «Shackles»). «Terre Oscure» per Darklands (come «Luce delle Terre Oscure»), nomi di creatura come in `creatures-summon.json` (compresi quelli approvati con N1).

Righe note chiuse: `testo:evocazione-piedi-in-italiano` (3 casi: Bison, Cave Fisher, Deinonychus) in `compagni.known.ts`; 8 righe di `testoIt.known.ts` (descrizioni di ratto gigante, aquila, anguilla elettrica variante, le due righe dell'Adept, il testo del furfante, il critico della bava, e «Conoscenza (Gambling)» con il nome approvato: `loreSubtypeTranslations`).

## Termini nuovi: tabella «inglese → proposta» (approvati dall'utente 2026-12-02, tutti e 6 come proposti, e scritti)

| Inglese | Proposta | Dove | Nota |
|---|---|---|---|
| Gambling (Lore) | Conoscenza (Gioco d'Azzardo) | `loreSubtypeTranslations` in `translations.ts` | chiude l'ultima riga nota «Conoscenza (Gambling)» |
| Adept (creatura) | Adepto | `creatures-summon.json` | usato già nel testo «L'adepto si concentra…» di `x01` e nella descrizione |
| Abberton Ruffian | Furfante di Abberton | `creatures-summon.json` | «Abberton» in originale (luogo); «il furfante» è già nel testo di `x01` («Il furfante usa un'azione Interagire…») |
| Abyssal Drool | Bava Abissale | `creatures-summon.json` | «la bava abissale» è già nel testo di `x01` |
| Journal (Colpo dell'Adept) | Diario | `creatures-summon.json`, `strikes` | |
| Splorch (Colpo di Abyssal Drool) | resta in originale | `creatures-original.json`, `strikes` | onomatopea |

Se una proposta viene cambiata, si aggiornano i due testi di `x01` e la tabella; la parola «adepto/furfante/bava abissale» nei testi è l'unico uso già presente.

## Come sono state fatte

Estrazione con `scripts/extract-creature-descriptions.mjs` (nuova opzione `--animals`: solo gli animali evocabili): prima le nove creature richieste per nome, poi gli animali fino al livello 3, fino a 55.000 caratteri. Le traduzioni sono state scritte in file di appoggio fuori dal repo e unite nel file `d01` per `id` con uno script a una passata (entrambi nello scratchpad; nessun testo inglese toccato). Testi ripetuti tra creature (ratti giganti, dinosauri, ragni, scarabei, mosche giganti, centopiedi) tradotti allo stesso modo ovunque. Una descrizione del bisonte porta un refuso dei dati («upwards1»): tradotta come «oltre». «Frog Swarm» ha nei dati la descrizione degli sciami di centopiedi: tradotta com'è.

## Comandi eseguiti (con risultato)

- `npx tsc -b`: 0 errori.
- `creatureTextGuards` (unità non metriche, misure convertite, dadi, resti di annotazioni, nessuna copia dall'inglese, nessuna descrizione in due file) sui 74 + 3 testi nuovi: verde. Un controllo vero emerso con l'audit dei compagni: «sfreccia tra i piedi» (idioma di «underfoot») contava come «piedi»: riscritto «sfreccia per terra».
- Test nuovi `creatureD1.test.ts` (4 test: nomi e termini approvati, 74 voci tutte trovate alla resa dal testo inglese, misure del bisonte/cave fisher/deinonico, i tre testi): verdi. Test dell'area (`creatureN1`, `creatureOriginal`, `creatureNames.unique`): verdi.
- Audit `testoIt` a campione e `compagni`: verdi dopo aver tolto 8 righe note e la riga di T24 e abbassato la soglia di sicurezza da `> 5` a `> 1` (restano 2 righe viste).
- `npm run test:guardie`: primo giro con 1 rosso vero (`glossarioVietati`: «segno di status» nella descrizione del canguro, termine vietato), corretto in «segno di prestigio»; il test rilanciato da solo è verde, il resto del giro era verde (principale 62 su 63 file; audit 12 file, 160; isolati 2). Scansione isolata delle chiavi orfane (`creatureDescriptions.orphans`, ora con 74 voci): verde. `check:delegato` (base N1): verde.

test:guardie: esito verde dopo la correzione del termine vietato (giro intero non ripetuto: il solo test rosso e le sue vicine rilanciati).
- Non lanciati: `AUDIT_FULL=1`, QA `qa:lingua-layout` e flussi (prima del deploy).

## Test visti rossi prima del fix

- L'audit dei compagni era rosso con la descrizione del ratto («tra i piedi»): corretto nel testo. Gli altri test (`creatureD1`) provano i dati nuovi e non potevano essere rossi prima del file.

## Checklist

1. Test rosso prima del fix: **parziale**. 2. Stringhe UI in due lingue: **n.a.** 3. Nomi inglesi nell'interfaccia: **sì**, chiusi i casi noti di descrizione/testo. 4. Slug e `_id`: **sì** (l'`id` di ogni voce è lo slug dell'indice; lo controlla l'orfano isolato). 5. Livello: **n.a.** 6. Pannello situazionale: **n.a.** 7. Dati calcolati non salvati: **sì**, descrizioni solo alla resa. 8. Desktop e mobile: **n.a.** 9. Doppia applicazione: **n.a.** 10. Il report dice quello che fa il codice: **sì**. 11. Regola dal manuale: **n.a.** 12. Advisor: **no** (lotto di dati). 13. Estensione ad altri oggetti: **sì**: stesso file per D2-D5. 14. Test di tutta l'area: **sì**. 15. Tutte le strade dello stesso dato: **sì**: descrizioni lette solo da `creatureDescriptionIt` in `GMMonsterStatBlock`. 16. Collisioni: **sì**: nessuna descrizione in due file, impronte senza collisioni.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Archivio creature in italiano: aprire Adept, Abberton Ruffian, Abyssal Drool (descrizione, testo della capacità, Colpo «Diario», Conoscenza «Gioco d'Azzardo»); evocazione di un cammello, un bisonte, un cane da guardia: descrizione in italiano con misure in metri e chili.

## Non verificato

`AUDIT_FULL=1`, QA e flussi; la qualità delle traduzioni è di una sola mano: serve la revisione di un'altra sessione (descrizioni lunghe come il canguro, la talpa testadura, il bisonte).

## Decisioni richieste

Nessuna.
