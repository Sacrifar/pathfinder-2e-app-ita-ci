# Banco, controlli su tutti i dati: punti 1 e 3

Base `cc2509d85`, ramo `claude/banco-dati`. Solo prove e strumenti: nessuna riga dell'app è cambiata.

## Esito

Fatti i punti 1 (testi e nomi) e 3 (danni e potenziamenti). I punti 2 (etichette col glossario) e 4 (collegamenti) restano per il lotto seguente, come chiede il brief.

Errori veri trovati: **47 voci**, elencate sotto per gravità. Nessuna corretta. Ogni voce è nel registro `eccezioni.ts` come `difetto`: quando si corregge, la prova diventa rossa e chiede di togliere la voce.

## Controlli

| Controllo | Fonte indipendente | Voci esaminate | Difetti | Eccezioni |
|---|---|---:|---:|---:|
| Nome italiano presente | JSON grezzi | 15.808 (talenti, incantesimi, oggetti, azioni, condizioni, background, abilità del famiglio) | 1 | 0 |
| Descrizione italiana presente, con gli stessi numeri, dadi, distanze, durate, CD, gradi, annotazioni, elenchi e tabelle | JSON grezzi, glossario per le unità | oltre 15.000 coppie, più 424 righe delle carte critiche | 25 | 16 |
| Retaggi e abilità del famiglio (testo in prosa: solo numeri e termini di regola) | JSON grezzi | 458 file | 6 | 1 |
| Stirpi: descrizione italiana presente | elenco dell'app | tutte (oltre 40) | 0 | 0 |
| Aree, dadi e CD delle annotazioni resi a schermo, EN e IT | contenuto dell'annotazione | ogni annotazione diversa del catalogo, oltre 400 confronti | 0 | 0 |
| Danno mostrato a ogni rango, EN e IT | `system.damage` e `system.heightening` grezzi | 547 incantesimi, oltre 3.500 confronti per lingua | 8 | 2 |
| Persistenti condizionali (tabelle dell'app) | annotazioni e testo inglese | oltre 40 incantesimi | 0 | 1 |
| Testo «Heightened» contro i dati da cui l'app calcola | testo inglese | incantesimi con danno e aumento in dadi | 7 | 0 |

Nel codice le voci dei testi sono in un solo registro (`SCARTI_TESTI`: 31 difetti, 17 eccezioni); la tabella le divide per controllo.

**Dove girano in CI**: sono `*.test.ts` normali, quindi nei lavori `suite-1` … `suite-4`. Sono anche in `test:guardie`. Durano circa 10 secondi di prove, più l'avvio.

## Errori veri dell'app, per gravità

La probabilità è una mia stima dal gioco normale (rarità, tradizione, rango), non una misura.

### Alti: il tiro è sbagliato

| Voce | Cosa succede | Probabilità | Caso minimo |
|---|---|---|---|
| Breath of Life | Cura +1d8 a ogni rango; testo e Player Core dicono ogni 2 | Media: comune, Chierico dal 9° | Slot di 6° rango: tira 6d8, atteso 5d8 |
| Wall of Ice | +1d6 a ogni rango; testo e Player Core dicono ogni 2 | Media: comune, Mago e Druido dal 9° | Slot di 6° rango: tira 3d6, atteso 2d6 |
| Dehydrate | Dal 3° rango il danno persistente diventa immediato | Media: comune, 1° rango | Slot di 3°: tira `4d6 fire`, atteso 4d6 persistenti da fuoco |
| Purging Toxins | Il pulsante tira `@item.rank poison` e dà **0** | Media per l'Oracolo del mistero Piaga (è la sua rivelazione avanzata), nulla per gli altri | Livello 5: tira 0, atteso 3 |
| Theatrical Throwdown | Focalizzato, non cresce mai; testo +1d6 a rango | Bassa-media: composizione da Bardo, non comune | Livello 11: tira 4d6, atteso 9d6 |
| Gluttonous Growth | Focalizzato, cresce ogni 2 ranghi; testo e Howl of the Wild ogni 1 | Bassa: Ranger, non comune | Rango 6: tira 4d6, atteso 6d6 |
| Elemental Annihilation Wave | I contundenti crescono di 1d6 invece di 3d6 ogni 2 ranghi | Bassa-media: comune | Slot di 5° rango |
| Lost Things Returned | Non cresce; testo +1d10 a rango | Bassa-media: comune | Slot di 5°: tira 5d10, atteso 6d10 |
| Tacky Pine Sap | Il persistente non cresce; testo +1d6 ogni 2 | Bassa-media: comune | Slot di 4°: tira 1d6, atteso 2d6 |
| Teeth to Terror, Blinding Foam, Dimensional Excision | Come Dehydrate: ai ranghi 4, 8 e 10 il persistente si somma al danno immediato | Bassa: non comuni o raro | Teeth to Terror al 5°: `4d4 mental + 2d4 mental` |
| Acid Splash, Exploding Earth, Percussive Impact | Lo spargimento è scritto come danno normale e il critico lo raddoppia (il testo dice di no) | Alta per Acid Splash (trucchetto), effetto piccolo: 1 danno in più sul critico | Acid Splash, livello 1: `1d6 acid + 1 acid` |

Cause, in tre punti soli:

1. Ramo `fixed` di `getHeightenedSpellData` ([spellHeightening.ts](../../src/utils/spellHeightening.ts)): scrive `formula + tipo` senza la categoria. Quattro incantesimi.
2. La categoria `splash` del dato non arriva nella formula. Tre incantesimi.
3. Dati di Foundry sbagliati o mancanti, da correggere con `fixKnown*`: sette incantesimi, più la formula di Purging Toxins.

### Medi: il giocatore legge una regola diversa

| Voce | Cosa dice l'italiano | Probabilità |
|---|---|---|
| Impose Order (Infernal Pactbreaker) | Tiro fermo a 2d6; in inglese sale fino a 6d6 | Bassa: archetipo, dal 10° in poi |
| Charhide Goblin | «ridotta a semplice» al posto di «CD 5» | Media: retaggio comune |
| Lightning Needles (famiglio) | Mancano 1d4 persistenti da elettricità; Maldestre finisce all'inizio del tuo turno invece che alla fine del loro | Bassa |
| Temporal Ward | Furtività invece di Furto | Bassa: raro |
| Fan Buckler | CD di Raggiro invece di Inganno | Bassa |
| Familiar of Enticing Negotiation | Immunità di 10 minuti che in inglese non c'è | Bassa |
| Absorb Familiar, Tattoo Transformation | Manca la prova di Percezione CD 20 | Bassa |
| Animate Object, Create Mycoguardian, Bacchanalia, Cloudborne Haven, Create Demiplane, Imprisonment, Raise Runelord | Migliaia all'inglese: «20,000» in italiano si legge 20 | Bassa: rituali |
| Animal Repellent (5 gradi), Instant Fortress, Miraculous Paintbrush, Quickmelt Slick (Greater), Freeze Ammunition | «10-foot-square» reso 0,9 m² invece di 9 m² (Freeze Ammunition: 0,45 invece di 2,25) | Bassa-media |

### Bassi: imprecisioni

- Cryomister (Major) «20 per 6 m» e Mat of Resilience «6 m per 5»: un lato è rimasto in piedi.
- Signal Whistle 792 m (da glossario 750) e Recall Familiar 1,6 km (da glossario 1,5).
- Massacre: «30 danni da vuoto aggiuntivi» ripetuto accanto al tiro.
- Essence Overflow: manca la frase sull'aumento ogni 2 livelli (il tiro cresce comunque).
- Whirling Throw: manca il tiro della distanza (la formula a parole c'è).
- Adopt Persona (azione): nome in inglese, benché la traduzione esista fra i talenti.

## File e comportamento

- `src/certificazione/dati/grezzi.ts`: legge i JSON grezzi, senza passare dal loader.
- `src/certificazione/dati/testi.ts`, `testi.test.ts`: confronto dei testi.
- `src/certificazione/dati/danni.ts`, `danni.test.ts`: danno atteso ricavato dai grezzi, confronto con quello mostrato.
- `src/certificazione/dati/eccezioni.ts`: registro nominale. Firma esatta dello scarto: uno scarto nuovo, cambiato o superato è rosso.
- `scripts/test-guardie.mjs`: aggiunti i due file.

Altri lettori controllati: gli incantesimi mostrati passano dalle stesse funzioni di riga, dettaglio e finestra dei dadi (`getHeightenedSpellData`, `getDisplayedSpellDamage`, `localizeSpellDamage`).

## Comandi eseguiti

- `npx vitest --run src/certificazione/dati/ --poolOptions.forks.maxForks=2`: 44 prove su 44 verdi, meno di un minuto in tutto.
- `npx eslint src/certificazione/dati`: nessun errore (`scripts/` è escluso dalla configurazione di eslint).
- Sonda temporanea, cancellata: 11 incantesimi aperti nella vera finestra dei dadi con i pulsanti premuti. Da lì vengono i tiri scritti sopra per Breath of Life, Wall of Ice, Dehydrate, Purging Toxins, Theatrical Throwdown, Teeth to Terror, Blinding Foam, Dimensional Excision, Acid Splash ed Exploding Earth.
- `npx tsc -b`: nessun errore.
- test:guardie: esito **ROSSO** alla prima corsa (1043 s, con altre sessioni sul PC): 6484 prove verdi e 2 rosse, tutte e due per i file nuovi. `distanzeInMetriIt.test.ts` leggeva un «ft» nella tabella che riconosce le unità, `tipiDanno.audit.test.ts` un elenco di categorie di danno. Corretti i file nuovi, non le guardie; rilanciate le due scansioni con le prove del banco dati: verdi (54 su 54 e 14 su 14). La corsa intera non è stata ripetuta dopo questa correzione.

## Checklist

1. Test rosso prima del fix: n.a., nessuna correzione. Ogni controllo ha prove sintetiche con un errore inserito apposta.
2. Stringhe in entrambe le lingue: n.a., nessuna stringa dell'app.
3. Nomi inglesi nell'interfaccia: n.a.; è ciò che il punto 1 controlla.
4. Slug e `_id`: sì, le voci si accoppiano per `_id` grezzo; le abilità del famiglio per nome del file.
5. Livello: sì, danni a ogni rango dal base al 10°.
6. Righe inerti nel pannello: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: n.a., nessuna schermata toccata.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi dei registri e delle voci ricavati dai file.
11. Regola dal manuale: controllati Breath of Life e Wall of Ice (Player Core) e Gluttonous Growth (Howl of the Wild). Per gli altri vale il testo completo del JSON.
12. Giro di critica: sì. Ha trovato che «un» copriva un «1d4» perso (Lightning Needles sfuggiva) e che l'intervallo sbagliato non aveva una prova sintetica.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: n.a., nessun comportamento cambiato.
15. Tutte le strade dello stesso dato: parziale, vedi «Non verificato».
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

Nessun fix. Le prove sintetiche inseriscono l'errore e pretendono lo scarto:

- `testi.test.ts`: dadi, tipo di danno, area, CD, valore di una condizione, distanza, durata, tiro salvezza, grado di successo, voce di elenco persa, etichetta di un'area, migliaia, superficie, dado perso, descrizione assente, registro nuovo, cambiato e superato.
- `danni.test.ts`: dadi, facce, tipo, persistente, parte in più, danno assente, tipo tradotto male, aumento diverso, intervallo diverso, aumento assente, rango fisso diverso, spargimento.

I controlli sull'intero catalogo sono stati rossi col registro vuoto, sugli scarti elencati sopra.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente: nessuna schermata è cambiata.

## Non verificato

- **Senso delle frasi**: il confronto vede numeri, termini e struttura. La durata sbagliata di Lightning Needles l'ho vista leggendo, non dal controllo: altre dello stesso genere possono esserci.
- **Numeri scritti in lettere** in una sola lingua: per limitare i falsi allarmi uno scarto conta solo se il numero è in cifre.
- **Varianti `system.overlays`** con danno (58 incantesimi, `spellVariants.ts`): non confrontate.
- **Incantesimi col danno solo nel testo** (105, `spellDescriptionRolls`): non confrontati.
- **Persistenti condizionali ai ranghi alti** quando l'annotazione inglese ha un numero fermo: confrontato solo il rango base.
- **Aumenti nel testo che i dati non hanno**, se i dati aumentano almeno un'altra parte: non segnalati, perché quasi sempre riguardano effetti secondari.
- **Critico dello spargimento**: letto nel codice (`planSpellDamage` moltiplica tutta la formula) e nel testo di Exploding Earth, non premuto nella sonda.
- I tiri di Gluttonous Growth, Elemental Annihilation Wave, Lost Things Returned, Tacky Pine Sap e Percussive Impact vengono dal confronto dei dati, non dalla sonda.
- `check:delegato --audit` e suite completa: non lanciati, come da regole.

## Decisioni richieste

Nessuna per questo lotto. Per il punto 2: «danni da taglio» ed «emorragia» compaiono in circa dieci testi dove il glossario ha tagliente e sanguinamento; qui sono accettati, li prenderà il controllo del glossario.

## Lezione nuova

`src/audit/formulas.audit.test.ts` dichiara Purging Toxins «voluto, gestito altrove», ma non lo gestisce nessuno e il tiro dà 0. Un'eccezione con quel motivo va provata sul tiro prima di scriverla.
