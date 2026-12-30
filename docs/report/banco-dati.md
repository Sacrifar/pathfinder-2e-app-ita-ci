# Banco, controlli su tutti i dati

Base `cc2509d85`, ramo `claude/banco-dati`. Solo prove e strumenti: nessuna riga dell'app è cambiata. Primo lotto (`d428e82b5`): punti 1 e 3. Secondo lotto, sopra il primo: punti 2 e 4, danni scritti solo nel testo, versioni a più azioni.

## Esito

Fatti tutti e quattro i punti del brief. Dei due buchi in più, i danni solo nel testo sono coperti; delle varianti di danno solo tre incantesimi su 58 (vedi «Non verificato»).

Errori veri trovati, nessuno corretto:

- **Primo lotto: 47 voci**, nel registro `eccezioni.ts`.
- **Secondo lotto: 141 voci**, nei registri `eccezioniEtichette.ts`, `eccezioniLegami.ts` ed `eccezioniDanniTesto.ts`. Due (Temporal Ward e Fan Buckler) sono le stesse del primo lotto, quindi 139 nuove. Quasi tutte sono parole diverse dal glossario; quelle che cambiano un tiro o fanno leggere un'altra regola sono una trentina.

Ogni voce è un `difetto`: quando si corregge, la prova diventa rossa e chiede di togliere la voce.

**All'unione con `claude/codex-dati47`**: se Codex corregge Temporal Ward e Fan Buckler, `etichette.test.ts` diventa rosso per quelle due voci. Vanno tolte da `SCARTI_TERMINI_TESTI`.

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

Secondo lotto:

| Controllo | Fonte indipendente | Voci esaminate | Difetti | Eccezioni |
|---|---|---:|---:|---:|
| Etichette dell'interfaccia: ogni termine di regola usa la parola del glossario | `docs/GLOSSARIO-IT.md` (123 termini) | 14.346 coppie inglese/italiano nei dizionari e nei sorgenti, 13.090 confrontabili, 4.287 termini | 45 | 20 |
| Descrizioni del catalogo: stessa cosa, coi soli 77 termini che non sono anche parole comuni | glossario e JSON grezzi | 15.504 descrizioni, 22.835 termini | 83 | 10 |
| Lettere accentate diventate «?» | testo stesso | etichette e descrizioni | 2 | 0 |
| Regole e dati citano voci esistenti | JSON grezzi | oltre 4.000 riferimenti | 1 | 4 |
| La voce citata è caricata dall'app | JSON grezzi | oltre 2.500 riferimenti | 0 | 0 |
| Al posto di un collegamento si legge un nome, mai un codice, EN e IT | JSON grezzi | oltre 5.000 testi per lingua | 0 | 0 |
| L'etichetta italiana di un collegamento nomina la voce puntata | nome della voce | oltre 1.000 etichette | 3 | 7 |
| Tabelle a mano degli incantesimi innati e di devozione: fonte e incantesimo esistono | catalogo | tutte le voci | 0 | 0 |
| Danni scritti solo nel testo, a ogni rango | testo inglese grezzo | oltre 90 incantesimi, oltre 400 confronti | 7 | 2 |
| Heal, Harm, Heal Animal a 2 azioni, a ogni rango | `system.overlays` grezzi | 30 confronti | 0 | 0 |

**Dove girano in CI**: sono `*.test.ts` normali, quindi nei lavori `suite-1` … `suite-4`. Sono anche in `test:guardie`. Il primo lotto dura circa 10 secondi di prove, il secondo circa 20, più l'avvio.

## Errori veri del secondo lotto, per gravità

La probabilità, qui e sotto, è una mia stima dal gioco normale (rarità, tradizione, rango), non una misura.

### Alti: il tiro è sbagliato

| Voce | Cosa succede | Probabilità | Caso minimo |
|---|---|---|---|
| Illusory Creature | Il danno dei Colpi non cresce; testo +1d4 a rango | Alta: comune, arcano e occulto, 2° rango, si lancia spesso potenziato | Slot di 5°: offre 3d4, atteso 6d4 |
| Elemental Breath | Non cresce; testo +1d10 a rango | Media-bassa: comune, 5° rango | Slot di 6°, aria: offre 6d10, atteso 7d10 |
| Psychic Outburst | Non cresce; testo +1d10 a rango | Media-bassa: comune, 5° rango | Slot di 6°: offre 6d10, atteso 7d10 |
| Life's Flowing River | Non cresce; testo +1d6 a rango | Bassa: non comune | Slot di 5°: offre 4d6, atteso 5d6 |
| Forceful Hand | Offre 6d8 e 7d8 già al 5° rango; Punch arriva all'8°, Crush al 9° | Bassa-media: comune, 5° rango | Slot di 5°: due tiri che non esistono |
| Fungal Hyphae | Offre 3d8 contundenti già al 2° rango; i Colpi arrivano al 4° | Bassa-media: comune | Slot di 2° |
| Concealment's Curtain | Offre 6d6 mentali già al 4° rango; valgono dall'8° | Bassa: rituale non comune | Rituale di 4° |

Causa delle prime quattro: `SPELL_DESCRIPTION_DAMAGE_HEIGHTENING` in [spellPersistentFromText.ts](../../src/data/spellPersistentFromText.ts) ha due voci sole. Causa delle altre tre: `tagsAtRank` in [spellDescriptionDamage.ts](../../src/utils/spellDescriptionDamage.ts) offre tutti i tiri quando il testo base non ne ha.

Vista leggendo, fuori dal controllo: **Rusting Grasp** (comune, primevo, 4° rango) ha gli 8d6 iniziali scritti a parole, e nel codice non trovo nulla che li offra. Da provare nella finestra dei dadi.

### Medi: si legge un'altra regola

| Voce | Cosa dice l'italiano | Probabilità |
|---|---|---|
| Area Armor, Virtuosic Performer, Armored Stealth, Fiddle of the Maestro | «se sei esperto» dove la regola chiede maestro | Media: Virtuosic Performer e Armored Stealth sono talenti ordinari |
| Occultato reso «nascosto» in 4 etichette: Barbaro (furia elementale), Druido, azioni e potenziamenti dello Psichico | Nascosto è un'altra condizione | Media per chi gioca quelle classi |
| Privo di Sensi reso «Inconscio», «svenute», «incosciente» (Psichico, epiteti dell'Esemplare, aure) | Nome di condizione che non esiste | Media |
| Impreparato reso «fuori guardia», «sprovvisto», «colto di sorpresa» (6 etichette) | Come sopra | Media |
| Colpo Reattivo reso «Reazione Aggressiva», «Attacco di Opportunità», «Reazione Rapida» (3 talenti) | Reazione non riconoscibile | Bassa |
| Analyze Weakness, Twist the Knife | «danni furtivi» al posto dell'Attacco Furtivo | Bassa-media: Ladro |
| Temporal Ward, Fan Buckler | Già nel primo lotto | Bassa |
| Nymph (stirpe) | Cita «Bonded Item» (Feybound), che non è nel catalogo e non si può leggere nell'app | Bassa |
| Morente reso «stai morendo» (Licantropo); «prove di Creazione» per Artigianato; «trucco» per trucchetto (Animista) | Termine di regola perso | Bassa |

### Bassi: parola diversa dal glossario, regola riconoscibile

- «circostanziale» o «+2 circostanza» per «di circostanza»: 15 etichette e 25 descrizioni.
- «dedica» per Dedizione (2 e 9), «tiro di attacco» per tiro per colpire (2 e 10), «da taglio» per taglienti (2 e 7), «emorragia» per sanguinamento (7), «focale» per di focalizzazione (6), «prova schietta» e simili per prova semplice (5).
- «Colpire Reattivo» (3), «ira» per Furia (2), «Attacchi a Mani Nude», «ti muovi» per Avanzare, «aura» per emanazione, «vitali» per vitalità, «animale compagno» (2), Rifocalizzare (2).
- Rune Bloodbane e Serrating: «capacit?» e «velocit?», accento rovinato nel sorgente, visibile nella finestra dell'arma.
- Etichette di collegamento: Mighty Wings dice «Artigli di Drago» (nome di prima del Remaster), Ongoing Strategy ed Establish Nexus un nome diverso da quello della voce.

L'elenco voce per voce è nei registri.

## Errori veri del primo lotto, per gravità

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
- `src/certificazione/dati/etichette.ts`, `etichette.test.ts`: termini del glossario nelle etichette e nelle descrizioni. Le coppie inglese/italiano dei sorgenti si estraggono dall'albero sintattico.
- `src/certificazione/dati/collegamenti.ts`, `collegamenti.test.ts`: riferimenti fra le voci.
- `src/certificazione/dati/danniTesto.ts`, `danniTesto.test.ts`: danni scritti solo nel testo e versioni a 2 azioni.
- `eccezioniEtichette.ts`, `eccezioniLegami.ts`, `eccezioniDanniTesto.ts`: registri del secondo lotto, separati da `eccezioni.ts` (non toccato).
- `scripts/test-guardie.mjs`: aggiunti i cinque file di prove.

Altri lettori controllati: gli incantesimi mostrati passano dalle stesse funzioni di riga, dettaglio e finestra dei dadi (`getHeightenedSpellData`, `getDisplayedSpellDamage`, `localizeSpellDamage`).

## Comandi eseguiti

Secondo lotto:

- test:guardie: esito **VERDE**, corsa intera sullo stato finale del codice, 17 minuti a PC libero: 6514 prove verdi, 36 saltate, 122 file. Comprende i cinque file del banco dati.
- `npx vitest --run` sui tre file nuovi: 27 prove su 27 verdi (danni del testo 9, etichette 8, collegamenti 10).
- `distanzeInMetriIt.test.ts` (10 su 10) e `tipiDanno.audit.test.ts` (14 su 14), le due scansioni che leggono anche questi file: verdi.
- `npx tsc -b` e `npx eslint src/certificazione/dati`: nessun errore.

Primo lotto:

- `npx vitest --run src/certificazione/dati/ --poolOptions.forks.maxForks=2`: 44 prove su 44 verdi, meno di un minuto in tutto.
- `npx eslint src/certificazione/dati`: nessun errore (`scripts/` è escluso dalla configurazione di eslint).
- Sonda temporanea, cancellata: 11 incantesimi aperti nella vera finestra dei dadi con i pulsanti premuti. Da lì vengono i tiri scritti sopra per Breath of Life, Wall of Ice, Dehydrate, Purging Toxins, Theatrical Throwdown, Teeth to Terror, Blinding Foam, Dimensional Excision, Acid Splash ed Exploding Earth.
- `npx tsc -b`: nessun errore.
- Guardie del primo lotto: rosse alla prima corsa (1043 s, con altre sessioni sul PC): 6484 prove verdi e 2 rosse, tutte e due per i file nuovi. `distanzeInMetriIt.test.ts` leggeva un «ft» nella tabella che riconosce le unità, `tipiDanno.audit.test.ts` un elenco di categorie di danno. Corretti i file nuovi, non le guardie; rilanciate le due scansioni con le prove del banco dati: verdi (54 su 54 e 14 su 14). La corsa intera del secondo lotto le comprende.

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

- `etichette.test.ts`: termine sbagliato, grado sbagliato, abilità scambiata, accento rovinato.
- `collegamenti.test.ts`: voce inesistente, codice al posto del nome, etichetta che nomina un'altra voce.
- `danniTesto.test.ts`: dadi, tipo, persistente, danno assente, rango fisso, aumento.

I controlli sull'intero catalogo sono stati rossi col registro vuoto, sugli scarti elencati sopra.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente: nessuna schermata è cambiata.

## Non verificato

- **Senso delle frasi**: il confronto vede numeri, termini e struttura. La durata sbagliata di Lightning Needles l'ho vista leggendo, non dal controllo: altre dello stesso genere possono esserci.
- **Numeri scritti in lettere** in una sola lingua: per limitare i falsi allarmi uno scarto conta solo se il numero è in cifre.
- **Varianti `system.overlays`** con danno: coperte solo Heal, Harm e Heal Animal, che l'app sceglie con le azioni. Per le altre 55 l'app non ha una scelta generale della variante (il dato viene tolto alla build), quindi non c'è un valore mostrato da confrontare. Non ho controllato una per una quelle gestite altrove (Qi Blast, potenziamenti dello Psichico).
- **Danni scritti a parole**, senza `@Damage`: il controllo dei danni nel testo non li vede (Rusting Grasp).
- **Danni nel testo che dipendono dal personaggio** (livello, attributi): saltati.
- **Descrizioni del catalogo**: 46 termini che sono anche parole comuni (Forza, Colpo, Velocità, quasi tutte le condizioni) si cercano solo nelle etichette, perché lì davano soprattutto falsi allarmi.
- **Glossario incompleto**: Controllato, Assordato, In Fuga, Invisibile, Paralizzato e Pietrificato non hanno una riga nel glossario; la parola attesa è scritta nella prova.
- **Etichette riassunte** (italiano sotto il 65% dell'inglese): escluse dal confronto.
- **«Si apre»**: per i collegamenti ho provato che la voce esiste, è caricata e ha un nome leggibile, non l'apertura a schermo. Nelle descrizioni i collegamenti sono testo, non si cliccano.
- **Persistenti condizionali ai ranghi alti** quando l'annotazione inglese ha un numero fermo: confrontato solo il rango base.
- **Aumenti nel testo che i dati non hanno**, se i dati aumentano almeno un'altra parte: non segnalati, perché quasi sempre riguardano effetti secondari.
- **Critico dello spargimento**: letto nel codice (`planSpellDamage` moltiplica tutta la formula) e nel testo di Exploding Earth, non premuto nella sonda.
- I tiri di Gluttonous Growth, Elemental Annihilation Wave, Lost Things Returned, Tacky Pine Sap e Percussive Impact vengono dal confronto dei dati, non dalla sonda.
- `check:delegato --audit` e suite completa: non lanciati, come da regole.

## Decisioni richieste

Nessuna che blocchi. «Circostanziale» compare in 40 punti: se all'utente va bene come sinonimo basta ammetterlo nel controllo, altrimenti si corregge in un colpo solo.

## Lezione nuova

`src/audit/formulas.audit.test.ts` dichiara Purging Toxins «voluto, gestito altrove», ma non lo gestisce nessuno e il tiro dà 0. Un'eccezione con quel motivo va provata sul tiro prima di scriverla.
