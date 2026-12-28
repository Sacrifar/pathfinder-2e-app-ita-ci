# Lotto L3: proposte «inglese → italiano» (preparazione, nessun codice)

Preparazione del lotto L3 (dopo il deploy). Misure sul codice di #239 (`claude/fix-qa-l2-testi`, base `lavoro/migliorie-6` 70233cd48): **48 tratti di oggetti** senza nome italiano e **490 testi di prerequisiti** (650 occorrenze) non tradotti. Nessun termine qui è approvato: sono proposte, da confermare prima di scriverle nel codice. Regole di formato: etichette dei tratti in «sentence case» come in `TRAIT_IT` («Mano libera», «Da lancio»); le chiavi con più parole o con numero (`entrench-melee`, `additive1`, `integrated-1d6`) vanno come chiave intera in `TRAIT_IT` (e per `integrated-1d6-s-versatile` serve un ritocco a `formatTraitLabel`, che stacca solo i parametri finali `d8`/`20`/`p`).

## 1. I 48 tratti di oggetti, armature e scudi

Colonne: slug · n. oggetti dei dati · cosa indica · proposta · rese già vicine nei testi italiani (nomi di oggetti dei dati, glossario).

| slug | n | cosa indica | proposta | rese vicine |
|---|---|---|---|---|
| spellheart | 122 | oggetto installabile in arma/armatura/accessorio che conferisce un incantesimo ricaricabile (Secrets of Magic) | **Cuore incantato** | nessuna; alternativa «Cuore d'incantesimo» |
| catalyst | 107 | consumabile che si aggiunge a un incantesimo per modificarlo (Alicorn Hair, Black Ash) | **Catalizzatore** | nessuna |
| gadget | 84 | congegni dell'Inventore/Guns & Gears (Ablative Armor Plating) | **Congegno** | nessuna; alternativa «Gadget» (prestito) |
| snare | 84 | trappola artigianale piazzabile in un quadretto (Alarm Snare) | **Trappola** | «Trappola d'Allarme», «Trappola a Valanga di Pietre» nei nomi |
| mechanical | 82 | trappola/oggetto meccanico (stessi oggetti di snare) | **Meccanico** | nessuna |
| grimoire | 62 | libri di incantesimi/tomi (Arclord's Codex) | **Grimorio** | nessuna |
| harrow-court | 54 | carte della Corte dell'Harrow (le carte-tarocco «La Valanga», «L'Orso») | **Corte dell'Harrow** | nessuna; alternativa «Corte dei Tarocchi» |
| injury | 47 | veleno da ferita (si applica a un'arma/munizione) | **Da ferita** | «veleno» nei nomi |
| focused | 43 | oggetto che dà un Punto Focalizzazione o richiede incantesimi focus (Accolade Robe) | **Focalizzato** | «Punti Focalizzazione» (glossario) |
| graft | 36 | innesto corporeo (Alluring Lantern, Bleeding Canines) | **Innesto** | nessuna |
| whetstone | 29 | oggetto che si applica all'arma come pietra per affilare (Analysis Eye) | **Cote** | nessuna |
| drug | 24 | droga (Alcohol, Blaze) | **Droga** | «Alcol», «Vampa» nei nomi |
| structure | 24 | struttura piazzabile (Barricade Stone, Campaign Stable) | **Struttura** | nessuna |
| contact | 22 | veleno da contatto | **Da contatto** | nessuna |
| coda | 22 | strumento musicale con effetto «coda» (Bagpipes of Turmoil, Drums of War) | **Coda** | nessuna |
| expandable | 19 | oggetto che si espande (Bottled Roc, Ghost Ampoule) | **Espandibile** | nessuna |
| processed | 18 | cibo lavorato (Auric Noodles, Aurochs Jerky) | **Lavorato** | nessuna |
| lozenge | 15 | pastiglia/gomma da masticare (Cinnamon Seers) | **Pastiglia** | «Gomma da Masticare» nel nome |
| spellgun | 14 | arma da fuoco incantata (Moonlit Spellgun) | **Pistola incantata** | «Pistola/Fucile Incantato» nei nomi |
| virulent | 13 | veleno virulento (Black Lotus Extract) | **Virulento** | nessuna |
| missive | 11 | missiva magica (Explosive Missive) | **Missiva** | «Missiva Esplosiva» nei nomi |
| bottled-breath | 9 | respiro/soffio in bottiglia (Frost Breath) | **Respiro in bottiglia** | «Respiro Gelido», «Soffio Pestilenziale» nei nomi |
| shroud | 8 | veste funebre/mantello (Grave Gown) | **Sudario** | «Veste Funebre» nei nomi |
| shield-throw | 8 | scudo lanciabile (Meteor Shield, Razor Disc) | **Scudo da lancio** | «Da lancio» (tratto thrown) |
| tea | 7 | tè magico (Energizing Tea) | **Tè** | «Tè dell'Alleanza» nei nomi |
| adjusted | 7 | armatura adattata a una taglia/forma (Buckle Armor, Mantis Shell) | **Adattata** | attenzione: «Regolazione» è già `adjustment` (altro tratto) |
| aquadynamic | 6 | armatura che non penalizza il nuoto (Coral Armor) | **Idrodinamica** | nessuna |
| inscribed | 6 | veste con incantesimo inciso (Scroll Robes) | **Iscritto** | nessuna |
| figurehead | 5 | polena di nave | **Polena** | «Polena del Kraken» nei nomi |
| barding | 5 | bardatura per cavalcature | **Bardatura** | «Bardatura Leggera» nei nomi |
| censer | 4 | incensiere (Bloodburn Censer) | **Incensiere** | nei nomi |
| entrench-melee | 4 | armatura che si trincera (Bastion Plate), variante in mischia | **Trincerarsi in mischia** | nessuna; chiave intera |
| entrench-ranged | 3 | variante a distanza (Fortress Plate) | **Trincerarsi a distanza** | chiave intera |
| integrated-1d6 | 4 | arma integrata nello scudo, danno 1d6 (Razor Disc) | **Integrato 1d6** | chiave intera |
| integrated-1d6-s-versatile | 4 | idem con versatile T (Klar) | **Integrato 1d6 (versatile T)** | chiave intera; ritocco a `formatTraitLabel`; «versatile T» come negli altri testi |
| ponderous | 3 | armatura ponderosa (Fortress Plate) | **Ponderoso** | nessuna |
| saggorak | 2 | materiale/lega proprio (Rock-Braced) | **Saggorak** | nome proprio, resta |
| additive1 | 2 | additivo alchemico di livello 1 (Toothwort Extract) | **Additivo 1** | chiave `additive1` |
| steam | 2 | a vapore (Steam Winch) | **Vapore** | «a Vapore» nei nomi |
| deflecting-physical-ranged | 2 | scudo che devia attacchi fisici a distanza (Salvo Shield) | **Deviante (fisico a distanza)** | nessuna |
| deflecting-bludgeoning | 1 | devia contundente (Hide Shield) | **Deviante (contundente)** | «contundente» tipo di danno |
| deflecting-slashing | 1 | devia tagliente (Swordstealer Shield) | **Deviante (tagliente)** | nessuna |
| incorporeal | 1 | Aether Appendage | **Incorporeo** | nessuna |
| consecration | 1 | Soulspark Candle | **Consacrazione** | nessuna |
| launching-dart | 1 | scudo che lancia dardi (Dart Shield) | **Lancia dardi** | «Scudo-Dardo» nel nome |
| foldaway | 1 | brocchiere ripiegabile nel guanto (Gauntlet Buckler) | **Ripiegabile** | nessuna |
| harnessed | 1 | scudo imbracato | **Imbracato** | «Scudo Imbracato» nel nome |
| hefty | 1 | Fortress Shield | **Massiccio** | nessuna |

Note per chi implementa: dopo ogni voce aggiunta a `TRAIT_IT` si toglie lo slug da `UNTRANSLATED_ITEM_TRAITS` (`traitLabel.test.ts`, lista chiusa: la voce morta fa fallire il test). Se un tratto è anche in `traits.*` di `it.ts` vince quello. Nessuna resa esistente trovata nei testi italiani per «tratto <parola>» (equipment, feats, spells); le «rese vicine» sono solo nomi di oggetti.

## 2. Prerequisiti: nomi risolvibili senza termini nuovi (17 testi)

Nomi di talenti, azioni, incantesimi o privilegi che hanno già una traduzione altrove (`getContentNameIt`, `classFeatureNamesIt`) ma che `localizePrerequisite` non risolve ancora perché l'azione/incantesimo non passa dal ramo dei talenti. Si risolvono estendendo `namedPrerequisiteIt` a azioni e incantesimi.

| occ. | prerequisito inglese | resa già esistente | note |
|---|---|---|---|
| 8 | Debilitating Strike | Colpo Debilitante (azione) | |
| 5 | Envenom | Avvelenare (azione) | |
| 5 | Incredible Companion | Compagno Incredibile (talento) | |
| 4 | Breath of the Dragon | Soffio del Drago (talento) | |
| 4 | Intercept Attack | Intercettare l'Attacco (azione) | |
| 3 | Call Companion | Chiamare il Compagno (azione) | |
| 2 | Mature Animal Companion (+ 1 in minuscolo) | Compagno Animale Maturo (talento) | |
| 2 | Inner Upheaval | Sconvolgimento Interiore (incantesimo) | |
| 1 | courageous anthem | Inno Coraggioso (incantesimo) | |
| 1 | darkvision | Scurovisione (incantesimo) | è un senso: meglio «scurovisione» minuscolo |
| 1 | Drain Bonded Item | Prosciugare l'Oggetto Legato (azione) | |
| 1 | Intercept Attack or Shield Block | Intercettare l'Attacco o Blocco con lo Scudo | |
| 1 | magnum opus | Magnum Opus (privilegio) | |
| 1 | perpetual infusions | Infusi Perpetui (talento) | |
| 2 + 1 | Acrobat (or Gladiator / Dandy) Dedication | **non risolvere con il lookup automatico**: «Acrobat» è preso come background; la resa corretta è «Dedizione dell'Acrobata / del Gladiatore / del Damerino» | verificare a mano |

## 3. Prerequisiti: testi nuovi (473 testi distinti)

Senza resa esistente: servono termini approvati o regole di frase. Composizione indicativa (un testo può stare in più gruppi):

| gruppo | n. testi | esempio |
|---|---|---|
| competenze («trained/expert/master in …») con oggetti non standard | ~76 | «expert in Fortitude saves», «master in a Recall Knowledge skill», «expert in Warfare Lore» |
| divinità, fonte, santo/empio | ~47 | «healing font», «harmful font or healing font», «holy», «unholy», «you follow a deity», «lay on hands» |
| sottoclassi: racket, metodologia, istinto, ordine, musa, stirpe, mistero, dottrina, innovazione, studio | ~42 | «thief racket», «empiricism methodology», «armor, construct, or weapon innovation», «bloodline spell» |
| incantesimi / «ability to cast X» / tipi di incantesimo | ~53 | «ability to cast mage hand», «warden spells», «divine spells», «initial revelation spell» |
| ascendenze, retaggi, etnia, appartenenza | ~35 | «Nidalese ethnicity», «Cascade Bearers affiliation», «You have a versatile heritage» |
| compagni, famigli, eidolon | ~23 | «horse animal companion», «construct companion» |
| frasi libere / tratti («… trait») | ~15+ | «ardande trait, plant trait, or wood trait», «at least 100 years old» |

Testi con almeno 2 occorrenze (75), da affrontare per primi (n. occorrenze · testo): 7 «ardande trait, plant trait, or wood trait» · 7 «warden spells» · 6 «champion's aura» · 6 «Counterspell» · 5 «armor, construct, or weapon innovation» · 5 «class granting no more Hit Points per level than 8 + your Constitution modifier» · 5 «holy» · 5 «unholy» · 4 «exactly one kinetic element» · 4 «expert in Fortitude saves» · 4 «harmful font or healing font» · 4 «healing font» · 4 «lay on hands» · 4 «Living Hair» · 4 «master in a Recall Knowledge skill» · 4 «you follow a deity» · 3 «Acrobat, Celebrity, Dandy, or Gladiator Dedication» · 3 «alchemical sciences methodology» · 3 «at least 100 years old» · 3 «bloodline spell» · 3 «cleric with a negative font, oracle of bones, or necromancer wizard» · 3 «devotion spell (lay on hands)» · 3 «divine spells» · 3 «expert in Warfare Lore» · 3 «harmful font» · 3 «hero-god accomplishment» · 3 «horse animal companion» · 3 «trained in martial firearms» · 3 «You aren't holy» · e 2 occorrenze ciascuno: «ability to cast mage hand», «ability to cast obscuring mist», «Acute Scent or scent», «blessed armament / shield / swiftness», «bloodline that grants divine spells», «Cascade Bearers affiliation», «claw / jaws unarmed attack», «construct companion», «empiricism / forensic medicine methodology», «expert in any kind of weapon or unarmed attack», «expert in Crafting or Cooking Lore», «expert in Will», «Fiendsbane Oath», «fly Speed of at least 20 feet», «follower of a specific religion», «holy or unholy trait», «initial revelation spell», «master proficiency in a weapon», «mastermind / ruffian / scoundrel / thief racket», «mortal weakness or personal antithesis», «Nidalese ethnicity», «passed the Hellknight Test», «Predictive Purchase», «puppeteer fatal method», «snaptongue tripkee», «Startling Appearance», «trained in light, medium, or heavy armor», «trained in Lore about a specific terrain», «you aren't unholy», «you follow / worship a good-aligned deity», «you have a swim Speed», «You have a versatile heritage».

Gli altri ~398 testi hanno una sola occorrenza. L'elenco completo si rigenera con una scansione dei prerequisiti dei talenti (`getFeats()` → `localizePrerequisite(p, 'it') === p`), come quella usata per questi numeri.

Per i nomi di sottoclasse (racket, metodologia…) il glossario ha già i termini: Racket = «Racket» (Ladro: «Ladro, Rissoso, Canaglia, Mente Criminale»), Font = «Fonte» da verificare, Methodology = «Metodologia» (es. «Metodologia Esoterica (Investigatore)»). Servono in `namedPrerequisiteIt` come voci della tabella delle sottoclassi, non come termini nuovi.
