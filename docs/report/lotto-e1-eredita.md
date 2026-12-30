# Lotto E1 — descrizioni italiane dei retaggi (compito del coordinatore, approvato dall'utente il 2026-11-26)

Branch `claude/lotto-e1-eredita` da `origin/lavoro/migliorie-6`, PR in bozza verso lo stesso ramo.

## Nomi senza inglese tra parentesi (confermato dal coordinatore)
Tutte le 357 voci citano talenti, incantesimi e azioni **solo col nome italiano**: tolte 97 parentesi dalle voci nuove e, dopo la revisione, 25 da quelle vecchie. `descrizioniInglesiConNomeIt` ora controlla anche i retaggi (nomi di talenti, incantesimi, azioni e privilegi con una resa italiana diversa: ovunque se lunghi almeno 6 lettere, tra parentesi qualunque lunghezza).

## Revisione di #315 (0 alte, 2 medie, 2 basse: corrette)
- **M1** Netherworld → «Oltretomba» con l'articolo (4 voci).
- **M2** Affliction → «afflizione» (2 voci nuove, 2 vecchie: Strong-Blooded Dwarf e Irongut Goblin). Avevo copiato «affezione» dalle voci vecchie invece di seguire il glossario.
- **B1** «Corona del Mondo», «Distese del Mana», «Mare Interno», «Distesa Mwangi».
- **B2** una formula sola: «rune d'armatura» (4 voci cambiate).
- **Talon** → «artiglio»: nella voce Flying Animal l'elenco inglese ha sia claw sia talon, quindi «artiglio» compare una volta sola («becco, artiglio, fauci o ala»).
- Termini vecchi: «viene potenziato a un rango» → «viene intensificato a un rango» (7 voci); «Arrampicata Rapida» → «Scalata Rapida», il nome di Quick Climb in `feats.it.json`.
- Nelle voci vecchie non è cambiato altro (confronto automatico con la versione precedente).

## Esito
- **Copertura:** prima 135 retaggi su 357 con descrizione italiana, dopo 357 su 357 (222 nuove, versatili comprese). Eccezioni: nessuna.
- **«Haunt» nelle difese:** «Danni da vuoto e spirituali da infestazione / spirito / non morto» (prima «… da haunt / spirituale / non morto»).
- **Guardia:** `src/data/heritageDescriptionsIt.test.ts`, in `test:guardie`.

## File e comportamento
- `src/data/heritageDescriptionsItParts/part1.ts` … `part4.ts` (nuovi): le 222 voci. `heritageDescriptionsIt.ts` le unisce alle 135 che c'erano (cambiate solo come detto in «Revisione di #315»).
- Distanze: nei file restano «N ft»; il barrel (`src/data/index.ts`, `convertFeetInItalianText`) le converte in metri. La guardia controlla il testo convertito.
- Testo semplice su una riga (la scheda lo mostra in un solo `<p>`): elenchi e titoli in grassetto dell'inglese sono diventati frasi («Evoluzione: …», «Forma umanoide: …», «Editto aggiuntivo: …»).
- `src/utils/defenseTypeLabel.ts`: le **origini** del danno (`origin:trait:*`) in italiano usano il nome del tratto. Corregge anche «spirituale» usato come origine (ora «spirito»). In inglese non cambia nulla.
- `src/utils/traitLabel.ts`: tratto `haunt` = «Infestazione» (termine già in `defense.custom.hauntsSpirits`). Al singolare, come le altre origini della stessa frase («spirito», «non morto»), invece del «da infestazioni» indicato nel brief.
- Guardie estese: `glossarioVietati.test.ts` **non leggeva** le descrizioni dei retaggi (le chiavi sono i nomi inglesi, non `*It`): ora sì, con la prova «negromantica» iniettata. `tipoDannoIncollatoIt.test.ts` le legge allo stesso modo.

## Metodo
Nomi di talenti, incantesimi, azioni e condizioni citati: ricavati dalle annotazioni `@UUID` con il codice dell'app (`stripHtml(…, true)`), poi dati a quattro subagenti sonnet (un lotto e un file ciascuno). Controlli miei: uno script (numeri, dadi e CD presenti in entrambe le lingue; ogni nome citato presente; rapporto di lunghezza IT/EN; parole sospette) e la rilettura delle 222 voci accanto all'inglese. Lo script non segnala numeri o nomi mancanti; le 7 parole sospette rimaste sono usi comuni («piedi», «gelo», «manipolazione», «energia del vuoto»).

Correzioni fatte in rilettura: «negromante/negromantico» → «necromante/necromantico» (4 punti), «ingombrato» → «Sovraccarico», «rango di controazione» → «rango di controbilanciamento», formula unica per le 5 armature di placche, «Conoscenza (Cucina)», due «puoi Nascondersi / Aggrapparsi», un'aggiunta tolta («si contendevano il territorio»). Dopo il parere finale: «armi marziali» (non «da guerra»), «+N» senza «di» dopo «bonus», ordinali con «°», condizione «Osservato».

«Haunt» altrove: cercato in `src/components`, `src/services`, `src/pages`, `src/data/*.ts`, `it.ts` e nei testi italiani delle creature: i testi mostrati sono già in italiano (nomi come «Haunt Ingenuity» hanno il `nameIt`). Una difesa di mostro con il solo tratto `haunt` passa dallo stesso `localizeDefenseType` e ora legge «Infestazione» dalla tabella dei tratti.

## Scelte di stile (decisioni mie, modificabili)
- Glossario sopra le voci vecchie: «retaggio», «intensificato», «Intimidazione», condizione «Occultato», «accurata».

## Nomi nuovi
**Approvati dall'utente il 2026-11-26** (riferito dal coordinatore) e segnati in `docs/GLOSSARIO-IT.md`: mille braccia, plasmatori di carne, biomanti, goblin scimmia, baniano, custode di iivlar, sventratori, cuneo da scavo, speroni magici di ancoraggio, Editto aggiuntivo, tragulo, versatile forza. «Grinfia» è diventata «artiglio».

Le altre rese della tabella non erano nell'elenco dell'approvazione: restano provvisorie.

| Inglese | Italiano |
|---|---|
| inherent animal / hybrid form | animale intrinseco / forma ibrida |
| water-dwelling | legato all'acqua |
| Inner Spheres; elemental Plane of Wood | Sfere Interne; Piano del Legno elementale |
| disguise kit | kit da travestimento |
| thousand fathoms | mille braccia |
| Ethereal Plane | Piano Etereo |
| fleshcrafters; biomancers; mutagenists | plasmatori di carne; biomanti; mutagenisti |
| monkey goblins; banyan | goblin scimmia; baniano |
| alternate form; tailless form | forma alternativa; forma senza coda |
| iivlar keeper | custode di iivlar |
| eviscerators; «hiding ones» | sventratori; «coloro che si nascondono» |
| digging wedge; grounding claw spikes; surki nodes | cuneo da scavo; speroni magici di ancoraggio; nodi |
| Evolution; Additional Edict; Humanoid / Yaoguai Form | Evoluzione; Editto aggiuntivo; Forma umanoide / yaoguai |
| mouse deer | tragulo |
| versatile force (tratto) | versatile forza |

Luoghi: le forme italiane dell'app (vedi «Revisione di #315»); First World è «Primo Mondo».

## Cose viste e non toccate (fuori ambito)
- Nomi dell'app che sembrano sbagliati, usati alla lettera in «Ambitious Human»: Raging Intimidation = «Intimidire Furiosa», Well-Versed = «Esperto Performances».
- `feats.it.json`: Greenspeaker compare come «Oratore Verde» e «Oratore del Verde».
- Fleshwarp: `translations.ts` ha anche «Carnedistorta», il tratto è «Carnedeforme».
- Nelle voci vecchie restano «Intimidire» come nome di abilità (glossario: Intimidazione) e «accurato/accurata» alternati.
- Fuori dai retaggi restano le forme scartate: «affezione» in `it.ts` (2) e in `equipment.it.json` (5); «Netherworld» in `translations.ts`, `feats.it.json`, `spells.it.json` ed `equipment.it.json` (non ho controllato quali siano testo visibile); «Mwangi Expanse» in `equipment.it.json` (1), mentre «Distesa Mwangi» nell'app compare di rado.

## Comandi eseguiti
- `npm run test:guardie`, dopo la revisione: esito verde (48 file e 3400 test, 11 saltati; poi 9 file e 78 test; poi 1 file e 2 test).
- Dopo la revisione, test pertinenti: 15 file, 217 test verdi (descrizioni e nomi dei retaggi, glossario, tipi di danno, metri, articoli, difese e i test che citano un retaggio).
- Test pertinenti (`--poolOptions.forks.maxForks=2`): `heritageDescriptionsIt`, `glossarioVietati`, `tipoDannoIncollatoIt`, `distanzeInMetriIt`, `scansioneArticoliIt`, `defenseTypeLabel`, `recalcDefenses`, `startupClosure`: 8 file, 97 test verdi; `archetypeLabels` e `traitLabel` con `defenseTypeLabel`: 52 verdi.
- ESLint sui file cambiati: pulito.
- Nell'app (server `dev`, 1440×900, personaggio di prova poi cancellato): le 28 voci offerte a un Coboldo (kobold e versatili) sono in italiano, con le distanze in metri; nessun errore in console.

## Checklist
1. **Test rosso prima del fix**: sì per copertura e «haunt»; gli altri sotto.
2. **Stringhe in entrambe le lingue**: sì: solo testi italiani, l'inglese viene dai dati; nessuna chiave UI nuova.
3. **Nomi inglesi nell'interfaccia italiana**: sì: nessun nome inglese con una resa italiana (ora lo controlla un test); distanze in metri.
4. **Slug e `_id`**: n.a. (tabella per nome inglese, come prima).
5. **Livello**: n.a.
6. **Righe inerti nel pannello situazionale**: n.a.
7. **Dati calcolati non salvati**: sì: nessun dato salvato.
8. **Desktop e mobile**: sì solo testi; mobile non provato.
9. **Doppia applicazione**: n.a.
10. **Il report dice quello che fa il codice**: sì: conteggi dallo script e dalla guardia.
11. **Regola dal manuale**: n.a.: nessuna regola cambiata; testi dalla `description` completa dei JSON.
12. **Advisor**: sì: prima di scrivere (guardia del glossario cieca su questo file, controlli di completezza, formato) e a lavoro finito.
13. **Estensione ad altri oggetti**: sì: le origini in `defenseTypeLabel` valgono per tutte le frasi «danni da …»; provate quella con haunt e «all damage from fire/undead». Nei dati controllati l'unica regola con haunt che crea una riga di difesa con la frase composta è The Dead Tell Tales.
14. **Test di tutta l'area**: sì per difese, tratti e testi (elenco sopra) e le guardie; suite completa non eseguita.
15. **Tutte le strade dello stesso dato**: sì: l'unico lettore delle descrizioni è `src/data/index.ts` (`descriptionIt`).
16. **Collisioni e doppioni**: sì: la guardia verifica che nessun nome stia in due tabelle.

test:guardie: esito verde (circa 3 minuti).

## Test visti rossi prima del fix
- `src/data/heritageDescriptionsIt.test.ts` › «ogni eredità del gioco ha una descrizione italiana» (222 mancanti).
- `src/utils/defenseTypeLabel.test.ts` › «in italiano l’infestazione non resta in inglese, al singolare come le altre origini».
- `src/data/i18n/descrizioniInglesiConNomeIt.test.ts` › «nessun nome inglese con resa italiana nelle descrizioni dei retaggi, nemmeno tra parentesi» (27 segnalazioni, tutte nelle voci vecchie: le 25 parentesi più «Battle» e «Squeeze» dentro due di esse).
- Non visti rossi: gli altri casi della guardia (orfani, doppi, testo su una riga, metri: sono limiti per le voci future) e le due guardie estese (il caso «negromantica» è una prova per iniezione).

## Da ricontrollare nel browser
- Scelta del retaggio a 375 px con una descrizione lunga (per esempio Tiny: «Toy Poppet», o «Dragonet Perla»): lo scorrimento arriva in fondo.
- Qualche retaggio fuori dal Coboldo: Surki (testi con «Evoluzione:»), Yaoguai («Forma umanoide / yaoguai»), Vishkanya.
- Personaggio con il talento The Dead Tell Tales (9º livello), scheda Difesa: «… da infestazione / spirito / non morto».

## Non verificato
- Suite completa, build, CI (li fa il coordinatore); `tsc -b` è passato dentro `check:delegato`.
- Mobile e retaggi diversi da quelli del Coboldo nell'app; nel browser non ho ricontrollato i testi cambiati dopo la prima prova.
- Il peso: `src/data/index.ts` importa queste descrizioni, quindi il codice caricato con i dati cresce di circa 125 KB di testo; build non eseguita (`startupClosure.test.ts` è verde).
- La fedeltà è controllata da me su tutte le voci, ma non da un secondo revisore.

## Lezione nuova
- `docs/lezioni/test-tipi-lint.md`: la guardia del glossario non legge le tabelle di testi con chiavi diverse da `*It`.
- `docs/lezioni/shell-comandi.md`: il hook B5 non segue il `cd`.
