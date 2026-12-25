# fix-qa265-f: tre voci del QA n265

## Esito

Fatto. Branch `claude/fix-qa265-f`, base `origin/lavoro/migliorie-6` @`19f08b2a3`.

1. **Media (FL-1)**: l'Ammaliatore offriva incantesimi di 1° rango come trucchetti. Ora solo trucchetti.
2. **Bassa (KO-1)**: nei Talenti «(Diavolo)» invece di «(Diavoli)».
3. **Bassa (FL-2)**: nel piano «Warfare Lore» non tradotto.

## Regole e casi limite

- Manuale, `PF 2e - Impossible Magic.txt` righe 6336-6352 (Captivator Dedication, talento 2): si scelgono due **trucchetti** dalla lista occulta, ciascuno con il tratto illusione o mentale, lanciati come innati occulti. La `description` del JSON dice lo stesso («Choose two cantrips from the occult list»). Il filtro Foundry del ChoiceSet chiede solo `item:level:1`: la correzione sta in `FEAT_RULE_SHAPE_FIXES['captivator-dedication']`, `src/data/pf2e/` non è toccato.
- La Conoscenza Aggiuntiva ha per soggetto il nome della Conoscenza, non il tratto omonimo.

| Caso | Atteso | Rosso prima |
|---|---|---|
| Caselle 1 e 2 dell'Ammaliatore | solo trucchetti occulti illusione/mentali | sì (2) |
| Lancio Base (1° rango) | invariato, offre Paura | no (guardia) |
| Scheda salvata con Paura come trucchetto | non concessa | sì |
| Stessa scheda: scelta | resta salvata, casella vuota «Salvato: Paura, non valido», si può rifare | sì |
| Trucchetto valido dopo ricarica e livello giù/su | resta | no (guardia) |
| Conoscenza Aggiuntiva Devil, Dragon, Demon, devil | Diavoli, Draghi, Demoni, Diavoli | sì (4) |
| Hellknight, Warfare Lore | invariati | no (guardia, 2) |
| Stessa scelta in EN | Devil | no (guardia) |
| Spezzainferno preso dal selettore | Diavoli e Cavalieri Infernali | sì |
| «devil» fuori dalle Conoscenze | Diavolo (tratto) | no (guardia) |
| Aumento di livello IT / EN | Conoscenza (Guerra) / Warfare Lore | sì (IT) / no |
| Aumento personalizzato, abilità da Intelligenza | Conoscenza (Guerra) | sì (2) |
| Lore scelta nella casella di una concessione (Lama del Leone, «Dragon») | Draghi | sì (rosso dopo la prima correzione: «Drago») |
| Fixture Q33 | Diavoli e Cavalieri Infernali | no (aggiunto a fix fatto) |

Secondo giro (rilievi del revisore e di Gemini; la stampa, voce A1, è della #782 ed è esclusa da questa PR):

| Caso | Atteso | Rosso prima |
|---|---|---|
| Trucchetti dell'Ammaliatore con Intensità Ammaliante | a volontà (`maxUses` -1) | sì |
| Correzione dei dati applicata due volte | stesse regole | sì |
| «absalom», «pirates», «absalom lore» | maiuscola | sì (3) |
| Concessione rimasta senza casella: Dragon, Devil / Medicine | Draghi, Diavoli / Medicina, non attiva | sì (2) / no |
| Piano EN: «Plane of Earth Lore», «Creation's Forge Lore» | invariati | sì (2) |
| Intelligenza salvata «Warfare» IT / EN | Conoscenza (Guerra) / Warfare | sì / no |
| «Spirit» | Spiriti (non il tipo di danno) | no, visto rosso col guasto |
| Scelte salvate con lo slug | come con l'id | no, visto rosso col guasto |
| Lancio Base | 1° rango occulto illusione/mentale ancora offerto | no, visto rosso col guasto |

Prove di guasto (un guasto alla volta, poi tolto): nome non tradotto della scelta rifiutata; incantesimo rifiutato rimesso fra le opzioni; slug non risolto nella casella; vincolo «trucchetto» esteso a ogni scelta; tipo di danno che vince sul soggetto. Ognuno ha reso rosso il test che lo copre.

Primo giro: 21 casi; 12 visti rossi: 11 del primo giro più la casella della concessione. Il caso dello Spezzainferno è stato riscritto dopo il primo giro (le copie nascono solo alla selezione) e non è stato rivisto rosso con la forma finale. Doppia Classe e archetipo libero non cambiano il percorso: nessun caso dedicato.

## File e comportamento

- `src/data/errataSystem.ts`: le due scelte di incantesimo dell'Ammaliatore richiedono `item:trait:cantrip`.
- `src/utils/featChoiceParsing.ts`: nuovo `fitsCantripChoice`.
- `src/utils/featChoiceOptions.ts`: «cantrip» è obbligatorio e non un'alternativa agli altri tratti (vale per ogni scelta di incantesimo che lo chiede).
- `src/utils/featSkillEffects.ts`: un non-trucchetto salvato in una casella da trucchetto non diventa innato.
- `src/utils/featPlanChoices.ts`: la casella lo dice non valido (nome localizzato) e si richiede.
- `src/utils/featChoiceDisplay.ts`: nelle domande a testo libero (Conoscenze, anche quelle date da una concessione) il soggetto è tradotto come Conoscenza, prima che come tratto o danno.
- `docs/MAPPA-APP.md`: riga ChoiceSet con i lettori delle scelte di incantesimo.
- `src/components/desktop/levelSections.ts`: aumento di livello, aumento personalizzato e abilità da Intelligenza mostrano la Conoscenza in italiano.
- Secondo giro: i trucchetti concessi da una scelta sono a volontà (`featSkillEffects`); `savedLoreLabel` (`knownLore.ts`) è usato dal piano e non tocca il nome in inglese; l'errata dell'Ammaliatore è idempotente.
- `src/utils/fixQaN265F.test.ts`: le tabelle sopra.

Altri lettori controllati: opzioni della finestra (`getChoiceOptions`), casella del piano (`featPlanChoices`), concessione degli innati (`featSkillEffects`), etichette dei Talenti (`featChoiceDisplay`; le scelte di incantesimo salvate come id lì non compaiono, come prima).

## Comandi eseguiti

- `npx vitest run src/utils/fixQaN265F.test.ts`: primo giro 12 rossi su 19; alla fine 21 verdi (tolta un'attesa sui Talenti, vedi «Decisioni»).
- File di test collegati, `tsc -b`, `npm run lint`, dopo il secondo giro: 153 file, 3586 test verdi; `tsc -b` pulito; lint 0 errori (avvisi preesistenti).
- `test:guardie` e `check:delegato`: non lanciati, per il brief (li fa la CI).

## Checklist

1. Test rosso prima del fix: sì (12).
2. Stringhe EN/IT: n.a., nessuna stringa nuova (`featChoice.staleUnavailable` esiste nelle due lingue).
3. Nomi inglesi in IT: sì, è il difetto 2 e 3.
4. Slug e `_id`: sì per le scelte salvate (id e slug di incantesimo).
5. Livello: sì (giù e su).
6. Righe inerti: n.a.
7. Dati calcolati salvati: no, nulla di nuovo nel salvataggio.
8. Desktop e mobile: piano condiviso; da verificare a 1440 e 375.
9. Doppia applicazione: n.a.
10. Report e codice: sì.
11. Regola dal manuale: sì.
12. Advisor: sì, vedi «Advisor».
13. Estensione: nessuna. Scansionati i ChoiceSet di incantesimi di talenti, stirpi e privilegi: nessun JSON chiede `item:trait:cantrip` (nemmeno in un gruppo `or`), quindi il nuovo filtro cambia solo le due scelte dell'Ammaliatore, che lo ricevono dall'errata («Choose two cantrips from the occult list»).
14. Test di tutta l'area: sì, vedi «Comandi».
15. Strade dello stesso dato: sì, vedi «Altri lettori».
16. Collisioni: n.a.

## Test visti rossi prima del fix

`src/utils/fixQaN265F.test.ts`: «casella 0/1», «scheda vecchia non è concesso», «la scelta salvata resta», «Devil», «Dragon», «Demon», «devil», «Dedizione dello Spezzainferno», «aumento di livello (it)», «aumento personalizzato», «abilità da Intelligenza».

## Da ricontrollare nel browser

A 1440 e 375, IT ed EN. Nessuna ricetta provata da me.

1. **Ammaliatore**: fixture `O3S2-comandante-stendardo-L5` (Carisma 18). Scheda Creazione, Livello 3, aumento di abilità: Diplomazia. Livello 4, talento di classe: «Dedizione dell'Ammaliatore», abilità Diplomazia. Aprire il primo e il secondo trucchetto: ci sono «Stordimento» e «Parvenza» (EN Daze, Figment); non ci sono «Paura», Benedire, Comando, Sonno. Scelto Stordimento, in Incantesimi è innato ∞.
2. **Diavoli**: fixture `Q33-guerriero-hellbreaker-L10`, IT, linguetta Talenti: le due Conoscenze Aggiuntive dicono «(Diavoli)» e «(Cavalieri Infernali)»; in EN «(Devil)» e «(Hellknight)».
3. **Conoscenza nel piano**: fixture `O3S2-comandante-stendardo-L5`, scheda Creazione, Livello 5, aumento di abilità: «Conoscenza (Scrittura)» (già addestrata; Guerra al 5° è già esperta e non si sceglie). A 375 IT la riga dell'aumento dice «Conoscenza (Scrittura)» (EN «Scribing Lore»).

La scheda vecchia con Paura salvata come trucchetto («Salvato: Paura, non valido») non si ricrea dall'interfaccia: la copre il test.

## Non verificato

- Nessun browser. Audit, suite completa, build: in CI.
- Una scheda con un incantesimo di 1° rango salvato come trucchetto perde quell'innato al ricalcolo (voluto): la scelta resta nel salvataggio.

- Lancio Base dell'Ammaliatore (scelta di 1° rango) elenca anche i trucchetti (`featChoiceOptions`, comportamento di prima): il manuale chiede un incantesimo di 1° rango.
- Skill `diagnosing-bugs` non usata (i tre difetti avevano già causa indicata dal QA, riprodotta con test rossi). Di `MAPPA-APP.md` letta solo la riga ChoiceSet.

## Advisor

Una consultazione riuscita (un tentativo prima del codice era limitato): filtro «cantrip» tolto dalle alternative solo quando è richiesto, caso della Lore da concessione (era ancora rotto), test sulla fixture Q33, ricette con fixture e passi esatti, mappa aggiornata.

## Visto di passaggio

- Dal QA n265, fuori da questo lotto: KO-2 (Conoscenza scritta in italiano a mano non riconosciuta) e KO-3 (Potenziamento di Conoscenza Automa non alza il grado).
- Le domande dei trucchetti dell'Ammaliatore sono in inglese anche in IT («Choose first cantrip…», testo scritto nel JSON).

## Decisioni

- Scheda vecchia con Paura: non concessa e richiesta di nuovo, come per le scelte non più valide, invece di lasciare un innato che la regola non dà.
- I Talenti non elencano le scelte di incantesimo salvate come id (comportamento di prima): tolta l'attesa relativa dal test.
