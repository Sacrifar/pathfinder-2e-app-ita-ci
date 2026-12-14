# Fix: talenti che danno un incantesimo innato e non erano nel registro

## Esito

Mancavano **96 talenti**, non solo i 10 nominati. Ne sono registrati **94** (9 dei 10 nominati più 85 altri); **2** restano fuori con il motivo scritto nella guardia.
Dei 10 nominati, Trickster Tengu era già registrato (`innateSpellSourcesAncestry.ts`) e funziona: serve solo fare la scelta nel Piano.
Corretto anche un difetto che c'era già: **una riga innata a rango fisso sopra quello base mostrava e tirava il danno base** (Palla di Fuoco di 5°: 6d6 invece di 10d6).

## Decisioni del coordinatore

- Dragon Prince entra in questa PR (cambio di `getInnateDamageRank`, motivato sotto).
- La linguetta Forma che offre ranghi oltre quello dell'innato va alla sessione S: non toccata.
- L'audit `ruleFields` lo controlla il coordinatore sullo stato integrato: non toccato.

## Dragon Prince e il rango delle righe innate

**La regola.** *Player Core* p. 299: gli incantesimi innati non si possono potenziare, ma la capacità che li dà può darli a un rango più alto di quello base o cambiare il rango a cui si lanciano. Dragon Prince (*Character Guide*): Dragon Breath come innato arcano una volta al giorno, e dal 12° ogni 3 livelli un rango in più. Quindi 3° al 9°-11°, 4° al 12°, 5° al 15°, 6° al 18° (5d6, 7d6, 9d6, 11d6). L'aumento automatico a metà livello, proprio degli incantesimi di focalizzazione, renderebbe la scaletta senza senso.

**Test cambiato: `innateSpellStats.test.ts`.** Diceva che per un incantesimo di focalizzazione il rango della riga è sempre ignorato. Requisito nuovo: se la fonte dà un rango, vale quello; se non lo dà, il focus segue ancora il livello (riga aggiunta al test). I trucchetti non cambiano. La riga vecchia nasce col commit 2784625db, che voleva «riga = tiro» su un trucchetto da oggetto: l'esclusione dei focus era ripresa dalla condizione scritta nel pannello, non da una regola sul rango delle fonti.

**Chi cambia per questo.** Nel registro due sole concessioni sono di focalizzazione: Final Union (10°, al 20° è lo stesso numero di prima) e Astral Blink (senza rango, invariato). Un focus da oggetto a rango fisso mostra gli stessi numeri di prima.

**Il danno al rango.** La copia potenziata dell'incantesimo si faceva solo per le righe degli oggetti (commit 116cbb0bf, nato per gli oggetti). Ora la fa `getInnateRowSpell` anche per le righe di talenti, retaggi e background. Toccava 16 concessioni con danno (per esempio Breath of Calamity, Hurricane Swing, Reclaimant Plea, Vigilant Benediction). Prova in `spells/innateRowRank.test.ts`: riga e finestra dei dadi, 8 casi rossi prima della correzione.

**Test cambiato: `spellSources.test.ts`.** Aspettava «addestrato» al 12° per Delay Consequence di un Guerriero con Time Mage Dedication. Requisito (*Player Core* p. 299): chi ottiene un incantesimo innato è addestrato in attacco e CD degli incantesimi, ed **esperto dal 12°**. Time Mage Dedication dà un incantesimo innato (Time Sense) che prima non era registrato, quindi il PG ora ha davvero quel grado; la regola in `spellSources.ts` c'era già. Il test controlla addestrato all'11° ed esperto al 12°.

## Dopo la revisione (`revisione-698.md`, 2 basse)

- **B1, Mortal Herald:** «half your level» senza altro si arrotonda per difetto (*Player Core*, «Rounding»): Guarigione di 6° al 12°-13°, 7° al 14°-15°, fino al 10° al 20°.
- **B2, Merge with the Source:** un Faithspeaker vede le quattro forme divine, un Greenspeaker le due primeve (la scelta di Speaker in Training decide); senza quel talento la tradizione si chiede, come per Speaker's Defense. Una forma salvata prima, senza Speaker in Training, resta e dice la tradizione finché non se ne sceglie un'altra. `traditionBySpell` non serve più ed è stato tolto.
- Due test di questo stesso branch cambiati di conseguenza (davano un solo riquadro con sei forme).

## Cosa cambia

- `src/data/innateSpellSourcesFeats.ts` (nuovo): le 94 voci, chiave = `_id`, slug nel commento. `innateSpellSources.ts` lo unisce.
- La linguetta Forma segue da sola l'incantesimo innato: `battleFormTab` non è stato toccato.
- Registro, cose che mancavano:
  - `spellsByTradition`: Speaker's Defense dà due incantesimi diversi per divino o primevo;
  - `traditionFromFeat`: Speaker's Defense segue la scelta di Speaker in Training (la chiede solo a chi non ha quel talento); Speaker in Training dà il suo incantesimo dalla domanda che aveva già;
  - `keyAbility` della fonte: Soul Warden, Dream Magic e Accursed Magic usano Saggezza, Entities From Afar Intelligenza (le altre Carisma);
  - `variants`: Unfettered Growth chiede nel Piano «Beneficio» (Ingrandire 2° due volte al giorno, oppure 4° una volta);
  - `choiceFromFeat`: Fey Ascension segue la creatura scelta in Fey Influence.
- Schede già salvate: le scelte fatte con la vecchia domanda generica (slug dell'incantesimo, o chiavi `dracomancer_rank1_0`) valgono ancora, nella scheda e nel Piano.
- Arcane Tattoos, Dragon Spit, Dracomancer e Merge with the Source qualcosa lo davano già (percorso dinamico dalla domanda del talento), ma con 1 uso al giorno anche per i trucchetti e senza tradizione. Arcane Tattoos e Dragon Spit tengono la stessa domanda; il percorso dinamico (`featSkillEffects.ts`) ora passa lo slug a `_id`, così non nasce una voce doppia.
- Effetto voluto sul grado: un talento che ora dà il suo incantesimo innato porta il grado a esperto dal 12° (vedi sopra).
- Nuove stringhe (it/en): `featChoice.innateVariant`, `featChoice.enlargeRank2`, `featChoice.enlargeRank4`.

## Guardia

`src/data/innateSpellFeatsCoverage.test.ts`: ogni talento che nel testo ha «innate» e un collegamento a un incantesimo deve essere nel registro, oppure avere un motivo in `NOT_REGISTERED`. Controlla anche che i motivi non restino superati, che le chiavi corrispondano al talento giusto, che gli incantesimi esistano, che al livello del talento nessun rango sia sotto quello base, che ogni incantesimo scritto a mano sia nominato nel testo e che la tradizione sia quella scritta accanto a «innate».
Rosso senza le nuove voci (17 test su 22 al momento della prima prova), verde con.

## Rimasti fuori

| Talento | Motivo |
|---|---|
| Greenwatcher | Non è un lancio: Faerie Fire è l'effetto di un colpo critico. |
| Imbue Mindlessness | Non dà incantesimi: cambia l'Harm innato che il PG ha già. |

## Limiti noti (il registro non li modella, resta la description)

- **Forma ammessa**: Form of the Sea, Stone Form, Storm Form (un solo elemento), Beloved Mother (serpente), Cloud Dragon, Phoenix's Flight (fenice): la linguetta Forma offre tutte le varianti della famiglia.
- **Skeletal Transformation**: il rango 3°-5° si sceglie al lancio; la riga mostra 5°.
- «Scegli a ogni lancio» è salvato come una scelta fissa che si può cambiare.
- «Ogni 10 minuti» è mostrato come 1 all'ora.
- Celestial Rebirth: Raise Dead costa un Punto Mitico ma la riga risulta senza limite.
- Dracomancer: la lista del drago non è modellata (si sceglie un incantesimo del rango, e la tradizione).
- Avenging Runelord: mancano gli incantesimi «del peccato». Mortal Herald: Harm per chi ha la guarigione dal vuoto non c'è. Arcane Sense: il rango per grado in Arcano non c'è. Hurricane Swing: l'innesco (dopo un critico) non è controllato.
- Nodal Regeneration non dice la tradizione: primevo, come gli altri talenti surki.
- Dragon Prince: il tipo di danno resta «senza tipo» (dovrebbe seguire l'energia di Dragon Spit), e la forma del soffio non segue il retaggio. I bonus che dipendono dal rango (`getSpellDamageRank`) per un focus usano ancora metà livello: non l'ho cambiato perché lo usano le righe di classe, e per Dragon Breath non c'è un bonus del genere nei casi provati.
- Due fonti dello stesso incantesimo diventano una riga sola con gli usi di una (comportamento di `processInnateSpells`, preesistente; ora capita più spesso, per esempio Stone Form + Storm Form).

## Sovrapposizione con la linguetta Forma (passata alla sessione S)

La linguetta, per la fonte «incantesimo», offre i ranghi fino a metà livello (`maxBattleFormRank`) e non fino al rango dell'innato: con Form of the Sea al 17° si può scegliere il 9° anche se il talento dà il 7°; con Skeletal Transformation al 13° il 7° anziché il 5°. La correzione sta in `battleFormTab` / `battleFormState`, che non ho toccato.

## Da ricontrollare nel browser

Ricette per il QA, a 1440 e 375, in italiano e in inglese.

1. PG Oread livello 17, talento di stirpe «Forma di Pietra» (Stone Form). Atteso: Incantesimi > Innati, riga «Forma Elementale (7)» con 1 uso; la linguetta Forma c'è e offre la famiglia Forma Elementale.
2. PG livello 14 con «Shape of the Dragon». Atteso: «Forma di Drago (7)»; portato al 16° diventa (8), al 18° (9).
3. PG centauro livello 17 con «Speaker in Training» (divino) e «Fondersi con la Fonte»: nel Piano il riquadro dell'incantesimo ha 4 opzioni (nessuna domanda sulla tradizione); scelta Forma Angelica. Atteso: riga innata (7), 1 uso, tradizione divina; linguetta Forma con la forma angelica. Con Speaker primevo le opzioni sono 2 (Forma Elementale, Forma Vegetale; nomi come in app). Senza «Speaker in Training» compare anche il riquadro della tradizione.
3b. PG con Dedizione Araldo Mortale (nome italiano come in app) al 13°: riga Guarigione (6); al 14° (7).
4. PG livello 13, «Crescita Senza Freni»: nel Piano il riquadro «Beneficio» con due opzioni. Atteso: con «Ingrandire di 2° rango, due volte al giorno» la riga ha 2 usi; con il 4° rango ha 1 uso e (4).
5. PG con «Influenza Fatata» (Fauno) e al 9° «Ascensione Fatata». Atteso: Passo Rapido, Ammaliamento, Sonno, Tempo Triplo.
6. PG livello 1 con «Tatuaggi Arcani»: scelto Scudo nel Piano, c'è UNA sola riga innata «Scudo», senza limite di usi.
7. PG livello 8 con «Dracomante»: scelti un incantesimo di 1° e uno di 2°. Atteso: due righe innate, 1 uso ciascuna, nessuna doppia; nel Piano c'è anche il riquadro della tradizione.
8. PG centauro livello 9, talento «Speaker in Training» (nome italiano come in app) con scelta primevo, poi «Speaker's Defense». Atteso: Passo Rapido, Flora Intrappolante e Sopportazione Ambientale primevi (nomi come in app), 1 uso ciascuno; su Speaker's Defense non compare la domanda sulla tradizione.
9. PG con Dedizione Guardiano delle Anime e Saggezza diversa da Carisma: nella riga innata attacco e CD usano Saggezza.
10. PG umano con «Dragon Prince» (nome italiano come in app) ai livelli 11, 12, 15 e 18. Atteso: riga «Soffio del Drago» con (3), (4), (5), (6) e danno 5d6, 7d6, 9d6, 11d6, uguale nella finestra dei dadi (clic sulla riga); 1 uso.
11. PG livello 12 con «Hurricane Swing» (nome italiano come in app). Atteso: nella riga di Fulmine (6) il danno è 7d12, non 4d12, e la finestra dei dadi tira lo stesso; nel dettaglio lo stesso numero.

## Concessioni toccate dalla correzione del danno

Righe a rango fisso sopra quello base e con danno nei dati (senza varianti di azioni), che ora mostrano il danno del rango: Impaling Bone (Impaling Spike 7°), Breath of Calamity (Chain Lightning 7°), Symphony of Blood (Vampiric Exsanguination 7°), Djinni Magic (Gust of Wind 2°), Marid Magic (Hydraulic Push 2°), Wall of Roses (Wall of Thorns 4°), Rivethun Devotion (Spirit Link 2°), Nocturnal Kindred (Animal Allies 9°), Reclaimant Plea (Holy Light 6°), Vigilant Benediction (Fire Shield e Wall of Fire 6°), Boneyard Acquaintance (Spiritual Guardian 9°), Reprisal of the Fallen (Invoke Spirits 9°), Spiritual Echo (Blood Vendetta 4°), Hurricane Swing (Lightning Bolt e Gust of Wind 6°). Il comportamento è uno solo (il rango scritto nella voce del registro); le voci già registrate prima di questo branch non le ho rilette una per una sulla description.

## Test visti rossi prima del fix

- `src/data/innateSpellFeatsCoverage.test.ts`: 17 test su 22 rossi senza le nuove voci; dopo la revisione 8 rossi su Mortal Herald e Merge with the Source prima della correzione.
- `src/components/desktop/spells/innateRowRank.test.ts`: 8 casi rossi prima della correzione del danno e di Dragon Prince.
- `src/utils/spellSources.test.ts` › «senza fonte di classe né di dedica…»: rosso con le nuove voci, attesa riscritta sulla regola (sopra).
- Non visti rossi: l'attesa cambiata in `innateSpellStats.test.ts` (cambiata insieme al codice; il rosso del comportamento è in `innateRowRank`) e i test su Speaker's Defense, caratteristica chiave, Fey Ascension e «nome e tradizione nel testo», scritti insieme alla correzione.
- Guardie diventate rosse sul mio codice e risolte: `rawFeatsReads`, `featLevelReaders`, `qaFixtures` (la fixture `Q23a` rigenerata con `QA_FIXTURES_WRITE=1`: due righe innate in più, Fey Influence e Fey Ascension).

## Checklist

1. Test rosso prima del fix: **parziale**, vedi sopra.
2. Stringhe in entrambe le lingue: **sì**, tre chiavi nuove in `en.ts` e `it.ts`.
3. Nomi inglesi nell'interfaccia italiana: **sì** per le chiavi nuove; i nomi di incantesimi e talenti vengono dal catalogo. Non verificato a schermo.
4. Slug e `_id`: **sì**, chiavi `_id`, test con gli slug, la guardia controlla che chiave e talento corrispondano.
5. Livello: **sì** (Dragon Prince 9°-20°, Mortal Herald 12°-20°, Accursed Magic, Speaker).
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati nell'inventario: **n.a.**
8. Desktop e mobile: **non verificato** nel browser; ricette a 1440 e 375.
9. Doppia applicazione: **sì** (nessuna riga doppia dal percorso dinamico dei talenti; Guarigione potenziata una volta sola).
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì** (*Player Core* p. 299 e «Rounding», *Character Guide* per Dragon Prince, description dei talenti).
12. Advisor: **sì**, due consultazioni.
13. Estensione ad altri oggetti: **parziale**, elenco sopra senza una frase di description per ciascuna voce vecchia.
14. Test di tutta l'area: **sì** (240 file prima dei rilievi della revisione, poi quelli toccati).
15. Tutte le strade dello stesso dato: **sì** per riga, finestra dei dadi, dettaglio e varianti di Guarigione; `getSpellDamageRank` per i focus è un limite scritto sopra.
16. Collisioni e doppioni: **sì**; stesso incantesimo da due talenti resta una riga (preesistente).

## Comandi e verifiche

- `npm test -- --run src/data/innateSpellFeatsCoverage.test.ts --poolOptions.forks.maxForks=2`
- I 240 file di test che citano innati, scelte dei talenti, righe degli incantesimi o finestra dei dadi: 5248 verdi su 5249. L'unico rosso (`featLevelReaders`) è risolto: il lettore della scheda ora filtra il livello quando cerca Speaker in Training; la lettura del Piano, voluta, è scritta con il motivo nella lista della guardia. Guardie e test degli innati rilanciati: 76 verdi.
- Audit `k9Spells`: 5 verdi su 5.
- ESLint sui file cambiati: pulito.

- Sei audit che leggono il registro o citano un talento registrato (`ancestry`, `archetype-testmatrix`, `textchoices`, `rangeRules`, `ruleCoverage`, `ruleFields`): 73 verdi su 77. I 4 rossi sono tutti in `ruleFields` e contano regole dei dati (`GrantItem.allowDuplicate`, già corretto nella #696; `ChoiceSet.priority`, `EphemeralEffect.*`, `RollOption.domain`, `adjustName`, `hideIfDisabled` con casi in più). Non vengono da questo branch, che non tocca regole, errata né dati: la base ha ricevuto errata ed effetti delle forme dopo `f89320fa3`. Non l'ho rilanciato sulla base per confermarlo.

### Controlli col via del coordinatore (sopra 1bc16c4cc)

Rifatti entrambi dopo l'unione di `origin/lavoro/migliorie-6` (`4a7592481`, merge `c23efda22`): `check:delegato` **verde** e `test:guardie` **verde** (principale 91 file, 5134 test e 30 saltati; audit 12 file, 160; isolati 3 file, 14). I numeri qui sotto sono del primo giro, prima dell'unione. Le due righe nuove di `Q23a` corrispondono al testo dei talenti (formichiere: Grim Tendrils da Fey Influence, Slow da Fey Ascension, innati primevi una volta al giorno, senza rango indicato).

- `check:delegato --base origin/lavoro/migliorie-6`: **verde** (area, residui, i18n, `tsc -b` 0 errori, eslint, test dei file cambiati, fixture QA, sezioni di consegna). Al primo giro era rosso per le sezioni mancanti nel report e per la fixture `Q23a`.
- test:guardie: esito **verde**, senza `--skip-audit`: principale 90 file (5041 test, 30 saltati), audit 12 file (160), isolati 3 file (14), circa 8 minuti.

Non verificato: gli audit fuori dall'elenco di `test:guardie` (fra cui `ruleFields`, che controlla il coordinatore), la build, il resto di `test:isolated` e la suite completa; nessuna prova nel browser.
