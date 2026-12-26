# Nomi italiani ufficiali, lotto 3b: tratti e termini del personaggio (applicazione)

Applica i gruppi 3 (tratti) e 6 (termini del personaggio) della tabella in [nomi-lotto3.md](nomi-lotto3.md). Decisione dell'utente: «Allinea tutto». I nomi dei mostri non cambiano; i loro tratti e testi sì.

Tre commit: i tratti (`5250c1403`), i termini (`e9bb81bbd`), il correttivo dopo la revisione.

## Quanto è cambiato

| | Tratti | Termini |
|---|---|---|
| Nomi nei JSON i18n | 62 | 265 (198 oggetti: «Rango / rango» → «Grado / grado») |
| Testi nei JSON i18n | 6143 | circa 5200 |
| Tratti in `TRAIT_IT` | 55 | – |
| Moduli `.ts` / `.tsx` (senza i test) | circa 93 | 133 |

Etichette dell'interfaccia (`it.ts`) cambiate nei due commit: 394.

Occorrenze sostituite nei JSON per i termini: grado 3170, status 2069, contrastare 1651, attributo 1179, Volume 612, lignaggio 162, senza addestramento 86, libro degli incantesimi 22.

## Tratti cambiati

| Tratto | Prima | Ora |
|---|---|---|
| manipulate, flourish, downtime, general | Manipolare, Sfoggio, Intermezzo, Generale | Maneggiare, Ostentazione, Pausa, Generico |
| scrying, polymorph, morph, subtle | Scrutamento, Polimorfismo, Trasformazione, Celato | Scrutare, Metamorfosi, Morfosi, Inavvertibile |
| spellshape, focus, focused | Plasmaggio, Focalizzazione, Focalizzato | Magimorfico, Focalizzato, Focalizzante |
| primal, unholy | Primordiale, Empio | Primevo, Sacrilego |
| fey, fiend, monitor, plant, daemon | Fata, Immondo, Monitor, Pianta, Daemon | Fatato, Nefando, Osservatore, Vegetale, Dàimon |
| heritage, lineage | Retaggio, Lignaggio | Lignaggio, Retaggio |
| mindless, minion, incarnate, reckless | Privo di mente, Tirapiedi, Incarnato, Temerario | Privo di intelletto, Servitore, Incarnazione, Spericolato |
| consumable, apex, concealable, comfort | Consumabile, Apice, Occultabile, Comoda | Monouso, Apex, Nascondibile, Confortevole |
| splash, thrown, deadly, forceful, sweep | Schizzo, Da lancio, Letale, Vigorosa, Spazzata | Spargimento, Lancio, Micidiale, Impeto, Spazzare |
| trip, disarm, shove, ranged-trip | Sgambetto, Disarmo, Spinta, Sgambetto a distanza | Sbilanciare, Disarmare, Spingere, Sbilanciare a distanza |
| backswing, recovery, backstabber | Colpo di ritorno, Recupero, Pugnalata alle spalle | Recupero, Ripresa, Vile |
| propulsive, razing, unarmed | Propulsiva, Demolizione, Senz'armi | Propulsivo, Demolitrice, Disarmato |
| injury, contact | Da ferita, Da contatto | Ferimento, Contatto |
| attached e i dieci `attached-to-*` | Attaccato … | Unita … |

## Termini cambiati

| Inglese | Prima | Ora |
|---|---|---|
| spell rank, counteract rank | rango | grado |
| status bonus / penalty | bonus / penalità di stato | bonus / penalità di status |
| counteract; counteract check | controbilanciare; prova di controbilanciamento | contrastare; prova di contrasto |
| attribute | caratteristica | attributo |
| Bulk | Ingombro | Volume |
| untrained | non addestrato, inesperto | senza addestramento |
| heritage / lineage | retaggio / lignaggio | lignaggio / retaggio |
| spellbook | grimorio | libro degli incantesimi |
| divine font | Fonte Divina | Sorgente Divina |

Dove spell rank e proficiency rank stanno nella stessa frase (7 testi) il testo dice «grado dell'incantesimo» e «grado di competenza».

## Codice che legge parole italiane

| Punto | Che cosa fa | Ora |
|---|---|---|
| `src/utils/formerItalianItemNames.ts` (nuovo) | Un progetto di artigianato e il Potenziamento Offensivo dell'Inventore salvano il **nome italiano** dell'oggetto | Riconosce i nomi di prima: 32 scritti uno per uno (anche dei lotti 1-3a, che mancavano) e «rango» per bacchette e pergamene |
| `traitLabel.ts` (`FORMER_TRAIT_IT`), `customPets.ts` | Tratti scritti a mano in schede e contenuti personalizzati | Riconosce i nomi di prima; «recupero», «retaggio» e «lignaggio» si leggono col significato di oggi |
| `loreTranslations` (`FORMER_LORE_SUBTYPES_IT`) | Sapienze salvate in italiano | Riconosce i nomi di prima |
| `gmCheatCounteract.ts` | Ricerca nella guida rapida del GM | Trova «contrasto» e «contrastare», e ancora «controbilanciare» |
| `monsterTextIt.ts`, `bestiaryFamilies.ts`, `damageBreakdown.ts`, `pf2eAnnotationParser.ts` | Riconoscono «di stato» nei testi e nei tiri | «di status» |
| `prerequisitePhrasesIt.ts`, `prerequisiteFixedIt.ts`, `hellknightOrderBenefits.ts`, `printSpellPage.ts` | Frasi composte | Termini nuovi |
| `localizedTextAst.ts`, `testoIt.eccezioni.ts` | Scanner: «status» era una parola inglese | Vietato solo senza «di» |

## Guardie

- `glossario-vietati.json`: nuove `tratti-nomi-precedenti`, `tratti-forme-precedenti`, `bonus-di-stato`, `termini-forme-precedenti`; `grado-incantesimo` è diventata `rango-incantesimo` (rovesciata). Provate: rosse sui testi di prima, verdi su quelli di adesso.
- `glossarioControbilanciare.test.ts`: rovesciato. In più controlla che dove l'inglese dice «counteract» l'italiano dica «contrast…»: ha trovato tre errori veri (sotto).
- `glossarioVietati.test.ts` legge anche `rollAtomWordsIt*.ts`; nuovi test sui doppioni fra tratti e sui nomi salvati nelle schede.

## Scelte da confermare all'utente

Il testo dell'app usa già la forma indicata qui; se l'utente preferisce l'altra si cambia.

1. **Libro degli Incantesimi dell'Incantesimo Ridondante** (Spellbook of Redundant Enchantment): segue la regola, ma suona male. Alternativa: «Libro dell'Incantesimo Ridondante».
2. **Etichetta «Status»** da sola nei menu del tipo di bonus (prima «Stato»), accanto a «Circostanza» e «Oggetto».
3. **«G» al posto di «R»** nella stampa per il grado dell'incantesimo (`G3`, `↑G1`).
4. **Grimorio** resta per grimoire (tratto e oggetti del 2023 in poi) e nel talento Esoteric Polymath, dove l'inglese dice «book of occult spells».
5. **«Oggetto monouso / Oggetti monouso»** nelle categorie dell'inventario, dove prima c'era «Consumabile / Consumabili».
6. **Selezione Magimorfica Giornaliera**, **Talento Magimorfico Iniziale**: forme derivate da «Magimorfico», la wiki non le ha.
7. **Eidolon Vegetale** (Plant Eidolon) e **Spargimento Calcolato** (Calculated Splash): derivati dai tratti.
8. **Attributi dell'Eidolon** e **Aumento di attributo** nelle finestre.

Dal correttivo (2026-12-23):

9. **Daimonico** per la lingua Daemonic (prima «Demoniaco», che si legge come lingua dei demoni). La lingua dei demoni è Chthonian, «Ctonio».
10. **Crescita Terribile** per Dire Growth: è il nome di prima del lotto, coerente con «Forma Terribile».
11. I nomi con Fiend: **Forma Nefanda** (già nelle tabelle), **Dedizione dell'Arcinefando**, **Nefando Eterno**, **Signore dei Nefandi**, **Comandare le Forze Nefande**, **Harrow contro il Nefando**, **Pellegrino Spezzanefandi**, **Squarcio Nefando**, **Colpi Nefandi** (già nelle tabelle), **Statura che Calpesta i Nefandi**, **Adoratore dei Nefandi**, **Armi Nefande**, **Marchio Nefando**, **Tatuaggio Protettivo (Nefando)**.
12. **Fuga Metamorfica** (Polymorphic Escape) e **Posizione Magimorfica Spirituale** (Spiritual Spellshape Stance).
13. **Risorto dalla Morfosi** (Morph-Risen) e **Morfosi Mobile** (Mobile Morph, capacità del Mimic): morph, non polymorph.

## Rimandati al lotto 5 (oggetti)

Chi li rinomina aggiunge il nome di prima a `FORMER_ITALIAN_ITEM_NAMES`.

| Inglese | Oggi | Motivo |
|---|---|---|
| Fiend's Hunger | Fame del Demone | fiend = nefando |
| Fiendbreaker, Fiendbreaker (Heroic) | Spezzademoni | fiend = nefando |
| Fiendsbane Shield | Scudo Spezzademoni | fiend = nefando |
| Fiendish Teleportation | Teletrasporto Infernale | fiendish = nefando |
| The Fiend | Il Demone | fiend = nefando; il nome è anche nel testo `IfOwz6UoG7pnfbur` e in `src/data/situationRowNamesIt.ts` («Azione ripetuta (Il Demone)») |
| Primeval Mistletoe, Primeval Mistletoe (Greater) | Vischio Primevo | primeval = primordiale |
| Standard of the Primeval Howl | Stendardo dell'Ululato Primevo | primeval = primordiale |

## Correttivo dopo la revisione (2026-12-23)

- Applicati i 22 rilievi del revisore; i nomi degli oggetti dei punti 7 e 22 sono nella tabella qui sopra.
- Corretti in più, stesso genere: «splash» in altri due campi di ricerca dell'Alchimista, tre nomi con Fiend in `translations.ts`, l'aggettivo fiendish in altri testi, «Generale» come categoria di talento nella stampa e nei contenuti personalizzati (ora «Generico»), tre frasi delle creature uguali in inglese e diverse in italiano.
- Guardia nuova `tratti-parole-rimaste`, estesa ai testi scritti nel codice da `src/utils/seguiti3ItalianResidue.test.ts`. Senza regola, perché altrove sono giuste: «folletto» (sprite), «ad area», «metamorfosi» al posto di «morfosi».
- Ritocco dopo la verifica: archfiend = «arcinefando» anche nei testi (Fiend Eternal, Radiant Spark), «creatura non fatata» (Arrogant Preen), i due nomi con morph, la frase della Sfera Spione (Pietra di Luna). «Arcidiavolo» è giusto per archdevil: il controllo, abbinato all'inglese, sta in `src/i18n/glossarioControbilanciare.test.ts`.

## Lasciato di proposito

- **Nomi delle creature**: Arboreo Immondo, Stormo Immondo, Custode di Immondi Tripkee, Evocatore di Immondi, Imp Tirapiedi, Mantide Primordiale, Arabuk Maturo e simili.
- **Parole comuni**: rango sociale o militare (anche «membri di rango superiore del culto»), stato d'animo, retaggio culturale, ingombrante e Ingombrato (encumbered), «Caratteristiche Chiave» (Key Features), occhio inesperto, primordiale per primordial e primeval, «arma da lancio», «attacco senz'armi».
- **Nomi con un'altra parola inglese**: Stato (l'incantesimo Status), Sgambettare (Knockdown), Furto Discreto, Compagno Apice, Tempio Immondo, Polvere di Fata, Semplicità Letale, Mira Letale, Colpo Letale, Fonte di Morte, «fonte divina» quando traduce divine source, Lettore Prodigioso (Spellbook Prodigy).
- **Focus**: «incantesimo di focalizzazione» e «Punti Focalizzazione» restano; cambia solo il tratto.
- Archetipo Ghost e Bane: non toccati, come chiesto.

## Rimandi del 3a

- Flexible Spell Preparation (`_comuni.ts`) dice «Lanciare Incantesimi Arcani».
- Le azioni con «Postura» sono «Posizione»; anche l'incantesimo Wild Winds Stance (Posizione dei Venti Selvaggi).
- Le nove etichette sono allineate al nome della voce. **Ray of Frost fa eccezione**: i collegamenti dicono «Morso Gelido», il nome Remaster (Frostbite), come vuole `nomiIncantesimiNelleDescrizioni.test.ts`.

## Errori di prima, corretti

- «prova di contrattacco» per counteract check (Blessed Spell) e «modificatore di contrastare» (Quickmelt Slick superiore).
- Countering Charm: le tre versioni avevano tre rese diverse nel testo; ora sono «contrastanti», come il nome.
- Heritage reso «stirpe» in 19 talenti e «eredità» in 6 testi di creature.
- «inesperto» usato come grado di competenza in 14 testi.
- Due penalità dette «di stato» che in inglese non hanno tipo; «×» perso in un testo.

## Visto e non toccato

- `criticaldeck.it.json`: mancano pezzi rispetto all'inglese in 13 carte (colpi 3/0, 6/2, 8/0, 10/0, 12/1, 18/0, 22/1, 46/1, 50/0; fallimenti 15/0, 29/0, 31/0, 42/0).
- `heritageDescriptionsIt.ts`: «celato» per Concealed in 4 punti (la condizione è Occultato).
- `druidGaps.ts`: nomi inglesi e «−2 circostanza» abbreviato.
- `feats.it.json`, `JIjoGVnieAhE3a5f`: «15° Ranghino».

## Etichette più lunghe di prima (da guardare nel QA)

| Dove | Prima | Ora |
|---|---|---|
| Linguetta e statistiche del Mago, repertorio | Grimorio | Libro degli incantesimi (+15) |
| Situazioni, grado 0 | Inesperto | Senza addestramento (+10) |
| Grado di competenza: scheda, animali, compagni, contenuti personalizzati, guida del GM | Non addestrato | Senza addestramento (+5) |
| Categorie dell'inventario e stampa | Consumabile / Consumabili | Oggetto monouso / Oggetti monouso (+4) |
| Tipo di danno e tratti | Schizzo, Empio, Letale | Spargimento, Sacrilego, Micidiale (+3, +4) |
| Tratti delle armi | Sgambetto, Attaccato … | Sbilanciare, Unita … |

Più corte: Volume, Attributo, Grado, Contrastare.

## Non controllato

- Browser: nessuna schermata aperta.
- Suite completa, banco, `*.cert.test.ts`: li lancia il coordinatore.
- `src/audit/testoIt.percorsi.ts` è un file generato: quattro firme (Primevo, Grado, Attributi, Lignaggio) sono state ritoccate a mano.
- Le guardie dei testi leggono i file `*.it.json`: `creatures-summon-abilities.json` e `creatures-summon.json` ne restano fuori. Il primo aveva ancora «di stato», corretto; nel secondo ci sono solo nomi di creature e di attacchi.
- Titoli dei test e commenti possono avere ancora le parole di prima.
