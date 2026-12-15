# Fix: limiti degli incantesimi innati e guardia ruleFields

## Esito

Fatti i dieci punti del brief e i due aggiunti dopo (11 e 12), con **una parte non modellata**: nel punto 8 la forma del soffio resta il cono di 30 piedi (motivo sotto, con test «lista nota»). Branch `claude/fix-innati-limiti` (base `origin/lavoro/migliorie-6`, unita dopo la #700, la #701 e la #702). `check:delegato` e `test:guardie` lanciati a revisione approvata: esito sotto, tra i comandi.

| # | Punto | Esito |
|---|---|---|
| 1 | Due fonti, una riga | Due righe, ognuna con fonte e usi propri; le schede salvate con la riga fusa tengono l'uso speso |
| 2 | Forma ammessa | La linguetta Forma offre solo la variante del talento (anche Shape of the Dragon: il drago di Dragon Disciple) |
| 3 | Skeletal Transformation | 3°, 4° o 5° scelto sulla riga e nella linguetta Forma |
| 4 | «Scegli a ogni lancio» | Una riga per incantesimo, un uso in comune; nessuna scelta nel Piano |
| 5 | Celestial Rebirth | Costo scritto, spende il contatore (Punti Eroe / Mitici), a zero non si lancia |
| 6 | Dracomancer | Domanda «Benefattore draconico», incantesimi del drago per rango, tradizione del drago |
| 7 | Runelord, Mortal Herald, Arcane Sense, Hurricane Swing | Peccato con i suoi incantesimi; Harm con guarigione dal vuoto; rango 1/3/4 per grado; innesco scritto sulla riga |
| 8 | Dragon Prince | Energia di Dragon Spit sul soffio (riga, dettaglio, tiro, stampa); forma: solo cono |
| 9 | «Ogni 10 minuti» | Un uso col periodo scritto e il pulsante «Disponibile di nuovo», anche per «1 all'ora» (prima 24/24) |
| 10 | Guardia | `src/audit/ruleFields.audit.test.ts` in `GUARDIE_AUDIT` |
| 11 | Stampa del periodo (aggiunto dal coordinatore) | Innati settimanali «1/settimana» e «2/settimana», orari «1/ora», da 10 minuti «1/10 min»; prima i settimanali uscivano come giornalieri. A schermo il settimanale è nel suggerimento sugli usi, come per gli oggetti |
| 12 | Riposo lungo e usi settimanali (aggiunto dal coordinatore) | Il riposo lungo non ridà più gli incantesimi settimanali (innati e oggetti): tornano con la spunta «È passata una settimana» |

## File e comportamento

- **Righe e usi**: `utils/innateRows.ts` (nuovo: chiave di riga, conservazione, spesa e ripristino degli usi), `utils/innateSourceLabel.ts` (nuovo: nome della fonte quando due righe hanno lo stesso incantesimo o l'uso è condiviso), `utils/recalcSpells.ts`, `utils/featSkillEffects.ts`, `utils/spellListData.ts`, `components/desktop/SpellsPanel.tsx`, `components/desktop/spells/InnateSpellsTab.tsx`.
- **Registro**: `data/innateSpellSources.ts` (campi `castRanks`, `castCost`, `conditionKey`, `voidHealing`, `rankBySkill`, `formOnly`, `sharedUse`, `pool`, frequenza `once-per-10-minutes`), `data/innateSpellSourcesFeats.ts`, `…Archetype2.ts`, `…Ancestry.ts`, `…Feybound.ts`; `types/character.ts` (`InnateSpell`: `sourceKey`, `usesGroup`, `castRanks`, `castCost`, `conditionKey`, `period`, `formOnly`).
- **Elenchi**: `data/innateSpellPools.ts` (nuovo: peccato e drago), `data/dragonSpellcasterSpells.ts` (nuovo: le liste dei 40 draghi benefattori), `utils/featPlanChoices.ts`.
- **Dragon Prince**: `utils/elementalWrath.ts`.
- **Forme**: `utils/battleFormTab.ts` (`innateOnlyRows`: ranghi e varianti quando la forma si ha solo come innato).
- **Stampa**: `utils/printSpells.ts`, `utils/printSpellPage.ts` (fonte, ranghi, costo, innesco, periodo).
- **Altro**: `audit/visibleSheet.ts` (i campi nuovi visibili), `scripts/test-guardie.mjs`, `i18n/en.ts` e `it.ts`, `docs/MAPPA-APP.md` (riga «Innati»).

## Comandi eseguiti (con risultato)

- `npx tsc -b` sullo stato finale: 0 errori.
- `npx eslint <tutti i file del branch>`: 0 errori (`scripts/test-guardie.mjs` è fuori dalla configurazione di ESLint).
- `npx vitest run <67 file che nominano innati, talenti e funzioni toccati> --poolOptions.forks.maxForks=2`: 67/67 file, 1423/1423 test.
- Test delle aree (innati, incantesimi, stampa, forme, Piano): verdi dopo ogni commit.
- `node scripts/generate-pf2e-data.mjs` dopo l'unione della base (blob dei dati vecchio).
- Unione della #702: un conflitto in `getBattleFormChoices` (`battleFormTab.ts`), tenuti tutti e due i filtri (opzioni dei talenti e forme ammesse dagli innati); `tsc -b` 0 errori, 34 file di forme e riposo verdi (394 test).
- `check:delegato --base origin/lavoro/migliorie-6`: **rosso su un controllo**, le fixture QA (8 PG con innati senza il campo nuovo `sourceKey`); tutti gli altri OK (tsc, eslint, i18n, 61 file di test). Fixture rigenerate con `QA_FIXTURES_WRITE=1` (nel diff solo `sourceKey`), `qaFixtures.test.ts` verde (2832); `check:delegato` non rilanciato per intero, le fixture rigirano in `test:guardie`. Resta l'avviso sullo `style={{` in `InnateSpellsTab.tsx`.
- **test:guardie: esito**: verde, 544 s, con audit (`ruleFields.audit.test.ts` 25 test): 5189 test verdi e 30 saltati nel primo gruppo, 185 e 14 negli altri due; `gameDataModuleScan` verde.

## Checklist

1. Test rosso prima del fix: **sì**, salvo il test di stampa del periodo (nato dopo il codice).
2. Stringhe in entrambe le lingue: **sì** (chiavi nuove in `en.ts` e `it.ts`; per il periodo si riusano quelle esistenti); righe provate in italiano.
3. Nomi inglesi nell'interfaccia italiana: **sì**, nessuno slug a schermo; fonti col nome italiano del talento.
4. Slug e `_id`: **sì** (registro per `_id` risolto anche dallo slug; Phoenix's Flight provato con entrambi, apostrofo compreso).
5. Livello: **sì** per ranghi che salgono, talenti seguaci (Elite Dracomancer, Expanded Runelord Magic); le righe sopra il livello non esistono (ricalcolo).
6. Righe inerti nel pannello situazionale: **n.a.**, il pannello non è toccato.
7. Dati calcolati non salvati nell'inventario: **n.a.**; il rango scelto per Skeletal non si salva.
8. Desktop e mobile: **sì**, `DesktopCharacterLayout` dà alla scheda del telefono gli stessi `SpellsPanel` e `BattleFormTab`; ricette sotto a 1440 e 375, non provate nel browser.
9. Doppia applicazione: **sì**, l'energia di Dragon Prince passa dall'unico punto delle alterazioni innate (`withInnateFeatAlteration`).
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì**, sezione «Regole».
12. Advisor: **sì** (vedi «Advisor»).
13. Estensione ad altri oggetti: **sì**, in «Regole» Shape of the Dragon e, uno per riga, i tredici talenti con uso orario o da 10 minuti; i «X o Y» sono i sedici casi di `SpellsPanel.innateSources.dom.test.tsx`.
14. Test di tutta l'area: **sì** (67 file, sopra). Aspettative riscritte sulla regola, vedi sotto.
15. Tutte le strade dello stesso dato: **sì**, «Altri lettori controllati».
16. Collisioni e doppioni: **sì**, è il punto 1: chiave di riga per fonte in elenco, usi, tendine di rango e di azioni, stampa.

Test con aspettativa cambiata (la regola dice «una volta al giorno lancia uno fra X, Y, Z», scelto al lancio): `utils/feybound.test.ts` (Neighborly Graces, Entrancing Magic, Fey Illusions), `data/innateSpellSourcesArchetype2.test.ts` (Words of Unraveling).

## Test visti rossi prima del fix

- `SpellsPanel.innateSources.dom.test.tsx` › «due fonti dello stesso incantesimo» (3), «X o Y» (16 talenti, «uso condiviso», scelta del vecchio registro), Skeletal (rango sulla riga), Celestial Rebirth (2), Mortal Herald / Arcane Sense / Hurricane Swing (3), «usi che tornano col tempo» (5).
- `printSpellPage.test.ts` › «due fonti dello stesso incantesimo e l'uso condiviso». «Il periodo accanto alle caselle» è nato dopo il codice (il suo unico rosso era l'ordine atteso delle righe).
- `featPlanChoices.innatePools.test.ts` › Dracomancer e Avenging Runelord (11).
- `dragonPrince.test.ts` › le cinque energie e la lista nota (6 su 7).
- `printSpellPage.test.ts` › «innati dei talenti: 2/settimana, 1/ora…» (punto 11). «Innato una volta alla settimana» passava già (riga costruita a mano) e il caso a schermo del settimanale è nato col codice.
- `RestModal.weekly.dom.test.tsx` › innati senza e con la spunta, oggetto settimanale (3, punto 12).
- `featPlanChoices.innatePools.test.ts` › due incantesimi per rango, Teletrasporto nell'Accidia, guardia sui dati (revisione, B1).
- `battleFormInnateLimits.test.ts` › tre elementi, due talenti, Beloved Mother, Skeletal, Cloud Dragon, Shape of the Dragon, Phoenix's Flight (9). La variante con lo slug di Phoenix's Flight è stata aggiunta dopo.

## Regole

| Talento | Frase della description (o regola) | Scelta |
|---|---|---|
| Due fonti | Player Core, incantesimi innati: la frequenza la dà la capacità che concede l'incantesimo | usi distinti per fonte |
| Form of The Sea / Stone Form / Storm Form | «you can only choose the water / earth / air elemental form» | un solo elemento |
| Form of the Beloved Mother | «you can choose only snake form» | solo serpente |
| Shape of the Cloud Dragon | «transforming into a cloud dragon» | solo `cloud` |
| Shape of the Dragon | «transforming into your chosen type of dragon» | il drago di Dragon Disciple; senza scelta, tutti |
| Phoenix's Flight | «you can transform only into a phoenix» | solo fenice |
| Skeletal Transformation | «you choose the spell's rank: 3rd, 4th, or 5th» | tre ranghi al lancio |
| Arcane Sense | «If you're a master in Arcana … 3rd rank; if you're legendary … 4th rank» | rango per grado |
| Mortal Herald | «If you have void healing, you instead cast Harm» | Harm |
| Terrorize | «once per hour» (Fear 3°) | un uso all'ora, ripristino a mano |
| Violent Vines | «Once per hour, you can cast …» | idem |
| Ghoran's Wrath | «Nature's Reprisal once per hour» | idem |
| Necromantic Heir | «Once per hour, you can cast …» | idem |
| Invisible Trickster | «Invisibility … once per hour» | idem |
| Pact of Fey Glamour | «Illusory Disguise … once per hour» | idem |
| Pact of Eldritch Eyes | «Scouting Eye … once per hour» | idem |
| Call Ursine Ally | «Frequency once per hour» | idem |
| Cloud Walk | «Once per hour, you can cast Air Walk» | idem |
| Fade Presence | «Once per hour each» | idem, un uso per ciascun incantesimo |
| Strident Command | «Command once every 10 minutes» | un uso ogni 10 minuti, ripristino a mano |
| Primal Proportions | «once per 10 minutes» | idem |
| Azarketi Purification | «once every 10 minutes» | idem |
| Dracomancer | «from those listed for a dragon spellcaster of your draconic benefactor's type» | solo gli incantesimi preparati e spontanei delle schede «dragon spellcaster» (la colonna Spellcasters del Monster Core), non gli innati del drago base |
| Avenging Runelord | «any spell of 6th rank or lower from the sin spells listed for your chosen sin» | ranghi 1-6 (7 con Expanded Runelord Magic), trucchetti esclusi |

Se un incantesimo si ha anche da un'altra fonte (conosciuto, preparato, focus) o da un innato senza limiti (Merge with the Source), la linguetta Forma riapre tutte le varianti e i ranghi.

## Da ricontrollare nel browser

A 1440 e 375, in italiano e in inglese. Nomi di talenti e incantesimi qui in inglese (nella UI italiana quelli tradotti).

**Fixture**: crea un Guerriero del livello indicato, esporta il JSON, aggiungi in `feats` una voce per ogni talento della ricetta e reimporta. Voce: `{"featId":"<slug>","level":<livello>,"source":"ancestry","slotType":"ancestry","choices":[]}` (i prerequisiti di ascendenza o dedica non servono alla prova).

1. 17°, `stone-form` + `storm-form` → Incantesimi › Innati: due righe «Elemental Form (7)», ognuna col nome del talento e 1/1. Lancia la prima: 0/1, l'altra resta 1/1.
2. Stesso PG → linguetta Forma › Elemental Form: l'elemento offre solo aria e terra. Con solo `stone-form`: solo terra.
3. 17°, `form-of-the-beloved-mother` → linguetta Forma › Animal Form: solo il serpente.
4. 13°, `skeletal-transformation` → riga innata con tendina «Rango 3/4/5»; scegliendo 3 la riga dice (3). Linguetta Forma: tutti gli animali, ranghi 3, 4, 5.
5. 18°, `shape-of-the-cloud-dragon` → linguetta Forma › Dragon Form: tipo di drago, solo le nuvole.
6. 18°, `dragon-disciple-dedication` con in più `"choiceMap":{"dragonType":"omen"}` + `shape-of-the-dragon` → Dragon Form: solo il drago dei presagi (`omen`).
7. 16°, `phoenix's-flight` → linguetta Forma › Monstrosity Form: solo la fenice, nessuna variante Kaiju.
8. 5°, `empathic-calm` → due righe con «uso condiviso»; lanciando una, entrambe 0/1.
9. 17°, `hurricane-swing` → due righe (Lightning Bolt, Gust of Wind) con «uso condiviso» e «dopo un colpo critico con un'arma tagliente»; «Lancia» resta attivo.
10. 20°, `celestial-rebirth`, 1 Punto Eroe → riga Raise Dead «costa 1 Punto Mitico»; il lancio porta il contatore in testata a 0; con 0 il pulsante è spento (titolo «Nessun Punto Mitico rimasto»).
11. 14°, `mortal-herald-dedication` → riga innata Heal (7). Poi nel Piano scegli il background Revenant: la riga diventa Harm (7).
12. 15°, `arcane-sense`, aumenti di Arcano dal Piano → Detect Magic (1) da addestrato o esperto, (3) da maestro, (4) da leggendario.
13. 9°, `dracomancer` → Piano: domanda «Benefattore draconico», poi le due tendine (1° e 2° rango) con i soli incantesimi del drago. Drago cospiratore: Fear e Invisibility presenti.
14. 12°, `avenging-runelord-dedication` → Piano: domanda «Peccato», poi l'incantesimo con i sette fissi più quelli del peccato.
15. 9°, `dragon-spit` (nel Piano scegli Ray of Frost) + `dragon-prince` → riga Dragon Breath: danni da freddo in riga, dettaglio e tiro.
16. 10°, `strident-command` + `cloud-walk` → «Una volta ogni 10 minuti» e «Una volta all'ora», 1/1 ciascuna; dopo il lancio 0/1 e compare «Disponibile di nuovo», che riporta 1/1. A 375 controlla che i due pulsanti stiano nella riga.
17. Scheda salvata col contatore vecchio: esporta il PG con solo `cloud-walk`, porta nel JSON la riga di `spellcasting.innateSpells` a `"uses":23,"maxUses":24` e togli `period`, reimporta → 1/1.
18. Stampa della scheda (pagina incantesimi) per i PG delle ricette 1, 4, 8 e 16: nome della fonte, ranghi di Skeletal, «uso condiviso», «1/10 min» e «1/ora».
19. 17°, `azaersi's-roads` → riga Interplanar Teleport 2/2, passando sugli usi «Due volte alla settimana», nessun «Disponibile di nuovo» dopo due lanci; in stampa «2/settimana» accanto alle caselle («2/week» in inglese).
20. Stesso PG della 19 con `stone-form`, tutto speso → Riposo › Riposo lungo: la spunta «È passata una settimana…» dice «(2 speso/i)». Senza spunta «Esegui Riposo Lungo»: Elemental Form 1/1, Interplanar Teleport resta 0/2. Riaperta con la spunta: 2/2.

## Misure CSS

Nessun CSS toccato.

## Non verificato

- Suite completa, `test:isolated` per intero (solo i file compresi in `test:guardie`) e audit degli effetti.
- Nessuna prova nel browser (da brief).
- Shape of the Dragon senza drago scelto in Dragon Disciple, o con un drago che Dragon Form non ha: offre tutti i tipi.
- La forma del soffio di Dragon Prince: il Soffio del Drago Remaster ha solo il cono di 30 piedi (Player Core 2); il brief chiedeva la forma secondo il retaggio, che nei dati e nel manuale Remaster non c'è.

## Visto di passaggio

- Gli incantesimi «una volta all'ora» degli **oggetti creati dal giocatore** (`customItems`) tornano solo col riposo: nessun «Disponibile di nuovo» (la #700 lo dà agli oggetti ufficiali).
- Form of the Beloved Mother: l'azione in più che lancia anche Slither (5°) non è nel registro.
- Shape of the Cloud Dragon elenca attacchi e soffio propri del talento; la linguetta Forma usa quelli di Dragon Form «cloud».
- `DRAGON_TYPES` (`dragonDisciple.ts`) usa nomi italiani di drago diversi da `dragonKinds` (Sbarramento, Diletto, Runa, Nuvola).
- Per i PG mitici il contatore in testata si chiama ancora «Punti Eroe».
- La competenza mitica di Avenging Runelord non è modellata.
- I dati Foundry (e il testo italiano) del privilegio «Accidia» non elencano Teleport al 6° rango, che il manuale ha (Rival Academies p. 115): corretto nell'elenco da cui si sceglie, non nella descrizione del privilegio.
- Condizioni di lancio solo nella description: Fade Presence, Mortal Herald, Azarketi Purification, Cloud Walk, Linguistic Revival, Receive Prayers, Jotun's Transposition, Nodal Regeneration, Pierce the Light, Avatar's Audience, Accursed Magic, Dream Magic, Light-Bending Jewel, Seat of Power, Unfettered Growth, Phoenix's Flight (famiglio adiacente), Strident Command (identità).

## Decisioni

- Due fonti = due righe (non usi sommati): ogni fonte ha frequenza, rango e tradizione propri.
- «X o Y» = una riga per incantesimo con un uso in comune; le vecchie scelte salvate restano ma non limitano più l'elenco. **Scelte fisse lasciate come scelte** (il testo dice di scegliere una volta): Extraplanar Supplication, Summon Nephilim Kin, Cycle Spell, Determined Lore Seeker, Dream Magic, Spiritual Echo, Font of Life or Death, Touch of the Sea, Merge with the Source, Hag Magic, trucchetti dei retaggi. **Scelte alla preparazione giornaliera**, modificabili nel Piano: Kitsune / Nagaji Spell Familiarity, Mysteries, Expertise; Mask of Power.
- Punti Mitici = contatore `heroPoints` (li sostituiscono).
- Il rango di Skeletal Transformation non si salva: si sceglie a ogni lancio.
- Senza peccato o drago scelto resta il comportamento di prima (le scelte salvate valgono). Il drago decide la tradizione. I talenti seguaci usano la risposta del talento base.
- Testi italiani nuovi: «Peccato», «Benefattore draconico», «Drago <nome da dragonKinds>», «uso condiviso», «costa 1 Punto Mitico», «dopo un colpo critico con un'arma tagliente».
- Punto 12: gli usi settimanali tornano con la spunta **già esistente** nella finestra del riposo («È passata una settimana», finora solo per gli oggetti creati dal giocatore), invece di un pulsante per riga: è un gesto solo per tutto, e l'app non ha un calendario. Il testo della spunta ora nomina incantesimi e attivazioni (EN e IT). Oggetti ufficiali: **nessuno dei 183 ha oggi un incantesimo settimanale**; il riposo lo avrebbe comunque ridato, quindi è corretto anche quel percorso (provato rendendo settimanale l'Amuleto del Passaggio solo nel test).
- La base è stata unita senza aspettare il messaggio sulla #700: la #700 e la #701 risultavano unite in `origin/lavoro/migliorie-6`.
- Punto 9: `InnateSpell.period` deriva dal tipo `ItemFrequency` della #700 (`'hour' | '10min'`), e riga, pulsante e stampa usano le stesse chiavi di testo. Il registro innato tiene i suoi nomi di frequenza (`once-per-10-minutes`).

## Altri lettori controllati

`InnateSpellsTab`, `RestModal` (riporta `uses` al massimo), `spellListData`, `printSpells` → `printSpellPage`, `battleFormTab` (`getBattleFormFamilyOptions`, `getBattleFormRankOptions`, `getBattleFormChoices`), `featPlanChoices`, `featSkillEffects`, `captivatorFeats.getEffectiveInnateSpellMaxUses`, `ZodiacSignModal` (`getFrequencyText`), `audit/visibleSheet`.

## Advisor

Consultato sulla tabella dei draghi (la prima versione includeva gli incantesimi innati e il test era circolare: corretti) e a lavoro finito. Alla chiusura: filtro delle forme limitato alla scelta che nomina la forma, `period` derivato dal tipo della #700, `tsc` ed eslint rilanciati sullo stato finale, ricette con fixture esplicite e talenti orari elencati uno per uno.

## Lezione nuova / Candidato hook / Candidato strumento

Nessuna.
