# Fixture QA: personaggi pronti da seminare

Per ora la cartella è vuota: il kit non conteneva PG pronti e non vanno copiati i personaggi dell'utente.
Per ricavarne uno: crea il PG dall'interfaccia (o con uno script `createChar`), poi dalla scheda Menu → "Esporta come JSON" e salva il file qui (`<classe>-L<livello>.json`, senza dati personali). Si semina con `seed(page, 'scripts/qa/fixtures/<file>.json')` di `lib.mjs` dopo `ready(page)`; aggiungi una riga per fixture in `docs/QA-PLAYBOOK.md`.

## Fixture del QA fisso (`qf/`)
`qf/QF-guerriero-L5.json`: «QF Guerriero», Guerriero Umano 5 con Cotta di Maglia, Scudo d'Acciaio, Spada d'Arme e 15 mo, creato dalla UI ed esportato (id cambiato in `qf-guerriero-l5`). Ricette e numeri attesi in [docs/QA-FISSO.md](../../../docs/QA-FISSO.md). Sta in sottocartella perché le fixture alla radice entrano nella foto di `strikeDamageCaratterizzazione.test.ts`; i suoi numeri li controlla `src/utils/qaFissoFixture.test.ts`.

## Fixture E (Weapon Infusion)
Derivate da `utente-taren-voss-kineticist-L5.json` (Cineticista Aria, cancello singolo, L5, FOR +2) con nome e id cambiati; nessun dato nuovo dell'utente.
- `E-cineta-weapon-infusion-L5.json`: con il talento Weapon Infusion (L1). Tab Impulsi (desktop) / ATTACCO (mobile): card Esplosione Elementale con menu di infusione.
- `E-cineta-senza-weapon-infusion-L5.json`: stessa copia senza il talento, per verificare che non compaia nessun controllo nuovo.
Righe per `docs/QA-PLAYBOOK.md` (tabella "Personaggi pronti"), da aggiungere dal coordinatore: le due sopra.

## Fixture AR (cavalcatura del Cavaliere dell'Apocalisse)
Generate da `src/utils/__fixtures__/qaFixturesApocalisse.ts` (`no` 801-804), ricette in `docs/report/fix-apocalypse-rider.md`.
- `AR1-guerriero-cavalcatura-apocalisse-L16.json`: Guerriero L16 con Dedizione, Ecco, un Cavallo Pallido e Terrore Notturno; cavallo «Pallido» e lupo «Fenrir» nella linguetta Compagni.
- `AR2-campione-destriero-apocalisse-L12.json`: Campione L12 con Destriero Fedele (cavallo) e la sola Dedizione: scelta agile o selvaggio ancora da fare.
- `AR3-guerriero-terrore-notturno-L18.json`: Guerriero L18 con Dedizione, Terrore Notturno e Cavalcatura del Vaso dell'Anima; cavallo «Pallido» (interruttore del buio, «Consuma l'anima») e lupo «Fenrir» (niente).
- `AR4-campione-destriero-auspicale-L18.json`: Campione L18 con destriero auspicale (vola già) e Terrore Notturno: i due interruttori.
- `AR5-ranger-rovina-immortale-L20.json`: Ranger L20 con compagno animale (cavallo agile), Dedizione, Rubare la Morte, Terrore Notturno e Rovina Immortale: finestra del Ranger.
- `AR6-druido-rovina-immortale-L20.json`: lo stesso per il Druido: finestra del Druido.

## Fixture FT (linguetta «Forma» da un talento)
Generate da `src/utils/__fixtures__/qaFixturesFormeTalenti.ts` (`no` 905-913; FT9: ricetta in `docs/report/fix-true-shapeshifter.md`), ricette in `docs/report/fix-linguetta-forma-talenti.md` (FT1-FT6) e `docs/report/fix-forme-talenti-2.md` (lotto 2: FT1, FT3, FT6, FT7, FT8). Personaggi senza incantesimi di forma.
- `FT1-kitsune-rampaging-form-L17.json`: Kitsune dei Campi Oscuri L17 con Rampaging Form: linguetta «Forma» con la sola forma di fuoco; dal lotto 2 anche la volpe del retaggio (Forma di Parassita al 1°).
- `FT2-kitsune-vento-gelido-rampaging-form-L17.json`: come FT1 ma Kitsune del Vento Gelido: sola forma di ghiaccio.
- `FT3-guerriero-spirit-guide-form-L14.json`: Umano L14 con Familiar Master, Scion of Domora e Spirit Guide Form negli slot di classe.
- `FT4-ratfolk-rat-form-L9.json`: Ratfolk L9 con Rat Form: Forma di Parassita al 1° rango invece dell'elenco di tutte le forme.
- `FT5-cinetista-fuoco-elemental-transformation-L10.json`: Cinetista del fuoco L10 con Elemental Transformation: Forma Elementale al 5° con il solo elemento fuoco.
- `FT6-guerriero-animal-shape-armatura-L17.json`: Guerriero L17 con armatura completa e Animal Shape: in Forma Animale la CA resta la sua (39), più alta di quella della forma (35); la forma del talento si sceglie nel piano (lotto 2).
- `FT7-barbaro-orso-animal-rage-L8.json`: Barbaro dell'istinto animale (orso) L8 con Animal Rage: Forma Animale (Orso) al 3°, solo in Furia, con le sue statistiche.
- `FT8-barbaro-drago-dragon-transformation-L18.json`: Barbaro dell'istinto del drago (diabolico) L18 con Dragon Transformation: Forma di Drago al 6°, CA e attacco propri, danno della Furia, PF sommati, potenziamenti del 18°.
- `FT9-druido-true-shapeshifter-L20.json`: Druido L20 con Untamed Form, Plant Shape, Dragon Shape e True Shapeshifter, senza incantesimi: Natura Incarnata dal talento (uomo verde o kaiju), una volta al giorno.

## Fixture SC (effetti sullo scudo)
Generate da `src/utils/__fixtures__/qaFixturesScudi.ts` (`no` 920-926), ricette in `docs/report/fix-scudi-effetti.md`. Scudo imbracciato, abbassato, PF 20/20.
- `SC1-chierico-blasonare-L12.json`: Chierico L12 con Blasonare l'Energia: effetti suggeriti, resistenza dello scudo col livello della scheda, scudi magici.
- `SC2-guerriero-alleato-scudo-L5.json`: Guerriero L5 senza il talento: Blasonare l'Energia ricevuto da un alleato, Scudo di Protezione dagli Incantesimi.
- `SC3-magus-scintillante-L7.json`: Magus Rinforziatore Scintillante L7: Blocco contro la magia in Cascata Arcana.
- Concedenti dei bonus di scudo (in sessione, ricevente SC2, CA 20): `SC4-guardiano-difesa-tappeto-L14.json` (Difesa a Tappeto, Scudo dalle Frecce), `SC5-comandante-recupero-schermato-L4.json`, `SC6-campione-sicurezza-L8.json` (Scudi dello Spirito, Sicurezza e Sicurezza Superiore), `SC7-taumaturgo-scudo-paragone-L17.json`.

## Fixture D (compagni)
Costruite dall'interfaccia (desktop, Umano/Accolito, caratteristiche di default, aumenti non spesi) ed esportate con Menu → "Esporta come JSON".
- `D-evocatore-eidolon-L5.json`: Evocatore L5, eidolon "Zephyr" (Bestia, attributo chiave FOR), PF condivisi 58/58, tab Compagni popolata (attacchi Artiglio/Fauci, capacità Carica della Bestia, scelte dell'eidolon).
- `D-strega-famiglio-L5.json`: Fattucchiere L5 con patrono "La Filatrice" e famiglio "Mimì" (capacità Volante e Fiuto, PF 25, CA 15), tab Compagni popolata.
Righe per `docs/QA-PLAYBOOK.md` (tabella "Personaggi pronti"), da aggiungere dal coordinatore: le due sopra.

## Fixture F (archetipi multiclasse)
- `F-guerriero-monk-dedication-L16.json`: Guerriero (Umano) L16 non monaco, con Monk Dedication (L2, slot classe) e Basic Kata (L4, slot classe) nei talenti; gli altri slot sono vuoti. Per provare le "Advanced <X>" (es. Advanced Kata) agli slot di talento di classe. Derivata da `A-guerriero-hardlight-buckler-L6.json` (nome e id cambiati, equipaggiamento tolto, nessun dato nuovo dell'utente). Riga per `docs/QA-PLAYBOOK.md` (tabella "Personaggi pronti"), da aggiungere dal coordinatore.

## Fixture H (QA mobile del lotto)
- `H-guerriero-signature-synergy-L16.json`: Guerriero L16 con Summoner Dedication (L2), Basic Synergy (L4), Advanced Synergy (L6) e Signature Synergy (L14) negli slot di classe; per la scelta del talento di evoluzione. Derivata da F.
- `H-guerriero-spell-trickster-L16.json`: Guerriero L16 con Spell Trickster Dedication (L2, slot classe); per le due scelte (la seconda facoltativa). Derivata da F.
- `H-guerriero-web-walker-L16.json`: Guerriero L16 con Web Walker (slot stirpe L1) per il pannello effetti situazionali ("Opzioni dei talenti"). Derivata da F.
- `H-guerriero-oggetti-con-modalita-L16.json`: Guerriero L16 con Pharasmin Visor e Shawl of Seasons indossati e investiti, senza modalità scelta (select nel dettaglio oggetto). Derivata da F.
- `H-guerriero-devout-magic-L16.json`: Guerriero L16 con Champion Dedication (L2) e Devout Magic (L4) nei slot di classe, senza divinità né scelta (per provare il cambio di divinità). Derivata da F.
- `H-guerriero-hellknight-preferment-L16.json`: Guerriero L16 con Hellknight Dedication (L2) e Hellknight Preferment (L6) e Intimidazione già esperta (incrementi ai livelli 3 e 5). Derivata da F.
- `H-necromante-L5.json`: Necromante di 5° completo (Burattinaio + Ossa; Widespread Fascination, Bone Speaker, Vampiric Spell, Toughness; incantesimi preparati), per il modale di classe e le righe sui PF temporanei di scontro. Generata dalla specifica in `src/utils/__fixtures__/qaFixturesF.ts` (`no` 961).

## Fixture OF (oggetti che lanciano una forma di battaglia)
Generate da specifiche (`src/utils/__fixtures__/qaFixturesOggettiForme.ts`); ricette in `docs/report/fix-oggetti-forme.md`.
- `OF1-guerriero-oggetti-forme-L12.json`: Guerriero L12 con Sacco di Gatti, Mantello del Pipistrello non investito, 2 Frammenti Elementali (acqua), Riserva Martellosangue e Riserva Selezione.
- `OF2-druido-bastoni-forme-L12.json`: Druido L12 con Bastone degli Animali (Maggiore) in mano, Bastone Atmosferico (Superiore) riposto, Punta Saurica (Superiore) applicata al Bastone degli Animali.
- `OF3-mago-cuori-incantati-L12.json`: Mago L12 con Spada d'Arme impugnata e Armatura di Cuoio indossata; Bobina a Scossa (Maggiore) applicata alla spada, Goccia Perfetta (Superiore) applicata all'armatura, Sigillo del Signore delle Bestie non applicato; Apertura Alare del Wyrm (Superiore) e Mantello del Pipistrello investiti.
- `OF4-mago-cuori-passivi-L12.json`: Mago L12 con Spada d'Arme e Pugnale impugnati e Cotta di Maglia indossata; Magnetite Spinosa (Superiore) applicata alla cotta, Piuma di Jyoti alla spada, Maniglia Fantasmagorica (Superiore) al pugnale, Mano Soccorritrice non applicata.

## Fixture OA (oggetti impugnati, indossati o portati che lanciano incantesimi)
Generata da `src/utils/__fixtures__/qaFixturesOggettiAltri.ts`; ricette in `docs/report/fix-oggetti-altri.md`.
- `OA1-mago-oggetti-altri-L12.json`: Mago L12 con Spada d'Arme impugnata (runa Tremolante), Armatura di Cuoio indossata (runa Invisibilità) con il Sigillo del Signore delle Bestie applicato, Ventaglio dei Venti Lenitivi, Luce dell'Alba (Superiore), Dadi di Jabali, Stella Cava, Mantello del Pipistrello investito.

## Fixture CT (consumabili e talismani)
Generata da `src/utils/__fixtures__/qaFixturesOggettiConsumabili.ts`; ricette in `docs/report/fix-oggetti-consumabili.md`.
- `CT1-mago-consumabili-talismani-L16.json`: Mago L16 con Spada d'Arme impugnata (Artiglio di Wyrm Superiore applicato), Pugnale riposto (Cristallo della Potenza applicato), Armatura di Cuoio indossata (Nastro dello Svanire applicato), Polvere di Fantasma non applicata, 2 Pozioni di Invisibilità, Gemma Elementale, Frammenti Elementali di Acqua e di Fuoco, pietra runica Tremolante sciolta.

## Fixture Q (lista QA «Seguiti finali 2»)
61 personaggi `Q*.json` generati da specifiche (`src/utils/__fixtures__/qaFixture*.ts`) e verificati da `src/utils/qaFixtures.test.ts`: il file salvato deve essere quello rigenerato (`QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts` li riscrive), gia' assestato (un PG seminato non viene ricalcolato all'apertura), con i talenti chiave davvero effettivi. Id `qa0000NN-…`, date fisse, `featId` = slug (i `QID-*` salvano l'`_id` Foundry). Elenco e righe della lista QA che ciascuno copre: `docs/report/sf2-qa-fixture.md`.
- `Q01…Q07` sessione A (armi e combattimento), `Q10…Q14` e `Q23a/b` sessione B (incantatori), `Q08`, `Q09`, `Q15…Q20` sessione C (classi, forme, gittata), `Q21*` classi minori, `Q22*` stirpi, `QU-*` UI generale, `QID-*` salvati con `_id`.
- `QFA-*`: talenti nello slot archetipo con Archetipo Gratuito SPENTO; `QLV-*`: talenti presi sopra il livello della scheda. Cosi' come salvati sono inattivi: si accendono con la variante o salendo di livello.
- Non provate nel browser dall'autore (solo seminate nel test).

### Correzioni e fixture nuove del lotto K (QA SF2, primo giro)
Corrette (stessi file): Q01 (Spada lunga +1 striking impugnata con lo Scudo d'acciaio = 2 mani; Spada bastarda +1 striking, Lancia, Balestra, Umbone per Scudo e Brocchiere in Pronto/inventario; CA verificata con la Full Plate), Q02 (Balestra), Q03 (Construct Dynamo), Q04 (istinto Gigante), Q05 (Monastic Weaponry), Q06 (Sawtooth + Cutthroat Grapple), Q08 (Breastplate equipaggiata con le funzioni dell'app: `armorClass` +4, Des max 1), Q17a (Mutagenista, Spada lunga +1 greater striking), Q18 (arco corto impugnato; Balestra e Pistola+Pugnale in `Q18b`/`Q18c`), Q20 (4 ikon, scintilla sul 4°, Hurl at the Horizon), Q21d (Signature Spell Expansion (Psychic)), Q22c (Grave Strength), Q22d (Spada da Lato impugnata), Q22g (Dragonet Breath + Inhale, Exhale!), Q22h (Goring Charge), Q27 (Undersea Privateer Dedication + Falcata), QLV-06 (due pistole).
Nuove: `Q10k` Kitsune+Foxfire, `Q10l` Leshy+Seedpod, `Q10m` Automa+Energy Beam, `Q10n` Folletto Firefly+Sprite's Spark, `Q11b` Stregone con innato da retaggio, `Q14b` Strega con Seneschal Witch Dedication + Spiritual Secret (livello 6) + Vampiric Feast (occulto, rango 3 nei dati, preparato intensificato a rango 4), `Q17c` Inventore **L20** (Full Automation è di livello 20), `Q19c` Spadaccino con i Finalizzatori, `Q19d` Investigatore con Certain/Shared Stratagem, `Q30b` Mago con Furto addestrato, `QLV-17` Spadaccino (Flamboyant Cruelty/Deadly Grace sopra livello), `QLV-13…16` Pistolero/Inventore/Evocatore/Spadaccino L5 con un talento di classe a L4 e uno a L6 (tab Talenti, LV-01), `QID-xx-…-slug` copie con lo slug di ogni `QID-xx` (stessa scheda, per il confronto con la versione `_id`).
Ultimo giro del lotto K: `Q02b-guerriero-cavaliere-bastarda-L14` (Q02 con Spada bastarda a 2 mani e Balestra, senza Spadone e Lancia: serve alla riga 01-04) e `Q17d-inventore-heavy-construction-L8` (Inventore L8, Power Suit, Manifold Modifications a L10 e Heavy Construction nel suo slot, dove non è valida: nessun effetto, a L10 la finestra lo scrive: riga 17-07). Q01 e Q02 stanno al limite d'ingombro con la Full Plate: aggiungere armi rende la scheda ingombrata.

Ricontrollo del lotto K: il costruttore equipaggia armatura e scudo con le funzioni dell'app (`equipAndInvestArmor`, `equipShieldFromInventory`: gli scudi non si investono); `QFA-17-strega-oracolo-spenti-L14` → `…-L16` (Forestall Curse e Revelation's Focus sono entrambi di livello 14: slot 14 e 16); `QLV-08` Double Prey preso a L12; Q23a/Q23b con Dedizioni regolari (2 talenti prima della successiva), Fey Influence/Ascension in slot di stirpe, Efreeti Magic con il retaggio Naari; Q17c con la modifica d'armatura Muscular Exoskeleton (Offensive Boost è un privilegio di livello 9); Q01 e Q07 con le mani contate con lo scudo.

Correttivo (revisione del lotto K): `Q08b` Necromante L4 con Widespread Fascination nello slot d'archetipo e FA acceso (08-09); `Q18b` (Balestra) e `Q18c` (Pistola + Pugnale) come varianti di Q18 (al massimo 2 mani impugnate: Q01 ora impugna solo la Lancia, Q35 solo l'arco); `QLV-07` (Spadaccino) rinominata `QLV-17-spadaccino-fuori-livello-L5` (QLV-07 era già il Guardiano L19); Q11b ora ha Widen Spell + Quickened Casting (la barra plasmaggi compare); Q13c ha Divine Castigation + Sarenrae sacra (selettore su Harm/Heal); Q10r: Unholy Plate investita (Colpo Corna); Q10q: retaggio Naari; Q14b: Vampiric Feast (occulto) con Spiritual Secret a livello 6; Q17c: Innovazione Armatura con Offensive Boost (la spada non è arma d'innovazione); Q23a/Q23b: livelli degli slot corretti ai livelli dei talenti (Knight Reclaimant Dedication 6, Efreeti Magic 9, Crimson Oath Devotion 14). Il test ora controlla per ogni fixture che il livello dello slot sia ≥ quello del talento (salvo gli `inactive`) e che le mani impugnate siano ≤ 2.

Oggetti (N-05 e N-07): `Q10o` Mago con Hunter's Brooch (ufficiale, Vitality Lash), «Bacchetta QA Palla di Fuoco» (Fireball) e «Amuleto QA Cura» (Heal) + Burning Spell (SS-11, SS-22); `Q13c` Chierico con due oggetti personalizzati Harm/Heal (13-10); `Q10q` Lavasoul + Bleeding Canines (CC-09); `Q10r` Mago con Unholy Plate e Lion's Shield (CC-10); `Q10s` Mago L20 con Blink Charge preparato a rango 5 (CC-13). Gli oggetti «QA» sono oggetti personalizzati creati come li crea l'app (`kind: 'custom'` nel costruttore), con id fissi `custom-qa-N`: concedono incantesimi innati da oggetto (`spellcasting.innateSpells`, `sourceType: 'item'`).

### Completamento dopo il secondo giro (R3, sf2-qa2-r3)
Le fixture ora hanno quello che le righe dichiarano, con un `check` che chiama la funzione usata dall'interfaccia (non solo `level === N`):
- `Q18` (e di riflesso `Q18b/c`): Vantaggio del Cacciatore **Precisione** scelto (`edge_precision`) e Animal Companion (Ranger) con un Lupo (`chooseCompanionType`); `Q44`: Spada lunga nello zaino, nuova `Q44b` con la spada impugnata e l'arco nello zaino (due mani: non si possono avere tutte e due le card); `Q19c` resta col Preciso, nuova `Q19e` senza Precise Finisher = Finalizzatore **Sicuro**; `Q30`/`Q30b`: Animate Rope e Fireball preparati e nel libro, Telekinetic Hand tra i trucchetti conosciuti (i trucchetti stanno in `spellcasting.knownSpells`, non nel libro); `Q10o`: Spell Trickster Dedication + Scattered Fire e Fireball preparata (selettore «Normale / Modifica»); `Q23a`: scelte di Reclaimant Plea fatte (Air Walk, Planar Tether), la tab Incantesimi c'e'; `Q16`: Animal Form e Insect Form preparati (la tab Forma elenca le famiglie); `Q22p` (nuova): Magus Ratfolk Desert Rat con Laughing Shadow; `QFA-05` con Versatile Font e `QFA-27` (nuova) Bardo Enigma L18 con Deep Lore, entrambi con Archetipo Gratuito spento.
- RK-22 (due spunte «se manchi» sulla stessa arma) NON e' costruibile: Stratagemma Certo (solo Investigatore: `getStrategicStrikeDice` dà 0 dadi agli altri, `investigatorDeviseStratagem.ts:53`, e `getStratagemStrikeModifiers` esce a `:104`) e Finalizzatore Sicuro/Preciso (solo Spadaccino, `swashbucklerStrike.ts:22`) sono legati alla classe, e la Dedizione dello Spadaccino concede solo Basic Finisher; resta il test DOM `GlobalDiceDisplay.finalizzatori.dom.test.tsx` («regola unica»).
- Aggiunte R3 bis (dal report QA2-08): `QFA-02` con un impulso (Whisper on the Wind) in slot archetipo (il modale conta «Impulsi (N)» → N+1 con FA acceso); `QLV-18-ladro-magical-trickster-L3` (Eldritch Trickster L3 con Dedizione del Mago concessa e Magical Trickster a L4); `QFA-28-negromante-spenti-L12` (Grave Focus in slot archetipo, FA spento); `QID-09-guerriero-dedizioni-L12` + copia `-slug` (Psichico, Spadaccino, Werecreature + Beastkin Resilience salvati con `_id`).
- NON costruibile: Combat Flexibility con un talento temporaneo (`migrateCharacter` aggiunge `slotType: 'bonus'` alla voce specchio, `syncTemporaryFeats` la rigenera senza: il file non si assesta); Firma Versatile (`versatileSignature.ts` non e' usato da nessun componente); Geomante / Mind Smith / Conservation of Energy (nessun effetto indicato / nome non nei dati).
- `Q20b-surki-ostilli-L6` (fix QA ondata 3, DIF-2): Guerriero Surki L6, Archetipo Gratuito, con Ostilli Host Dedication (L2) e Versatile Mutation (L4). Azioni → «Sputare la Magia Ambientale»: sotto la riga la carta con 2d6 perforanti, TS Riflessi base, CD e tre tiri; la scelta del tipo in «Scelte giornaliere».

### Fixture `O3S1…O3S6` (ricette QA dell'ondata 3)
44 personaggi `O3S*.json` generati dalle specifiche `src/utils/__fixtures__/qaFixturesO3S1.ts … O3S6.ts` (stesso meccanismo e stessi controlli delle fixture Q: `qaFixtures.test.ts`; `no` 400-699). Ognuno serve una o più righe di `docs/report/ricette-qa-ondata3.md`, che dice quale (campo «Fixture» di ogni ricetta) e quali numeri attendersi (escono dal `check` della specifica). Id `qa000<no>-…`, nome «QA3 …». Aree: S1 mazzo dei critici, tavolo e creature in sessione; S2 classi e talenti; S3 oggetti, rune, stampa; S4 V02 (VA, VB, VC); S5 layout GM, home, riti; S6 creature, testi, riti. Per 3F3 (stesso compagno nei due posti) il salvataggio vecchio sta fuori dalle spec: `scripts/qa/salvataggi-vecchi/O3S2-3F3-ranger-compagno-doppio-L8.json` (`migrateCharacter` lo ripulisce, per questo non può essere una fixture Q).

### Fixture `DC*` (Doppia Classe, incantesimi della seconda classe)
Generate da `src/utils/__fixtures__/qaFixturesDC.ts` (stessi controlli di `qaFixtures.test.ts`, `no` 670-672), ricette in `docs/report/seconda-classe-magia-ui.md`.
- `DC1-mago-chierico-L5`: Mago L5 (Int 19) con Doppia Classe e Chierico (Sag 18) come seconda classe; il Mago ha Force Barrage e Detect Magic, il Chierico nessun incantesimo scelto (slot 3/3/2 e Font divino da 5 Guarigione al rango 3).
- `DC2-guerriero-mago-L5`: Guerriero L5 con il Mago (Int 18) come seconda classe: la tab Incantesimi si apre sul Mago.
- `DC3-mago-stregone-aberrante-L5`: Mago L5 con lo Stregone (Car 18) come seconda classe e la stirpe Aberrante scelta nel piano (`secondaryClassSpecializationId`): linguetta «Stregone» occulta. Ricette in `docs/report/seconda-classe-specializzazione.md`.

### Fixture `SS*` (Incantesimi Sacri)
Generate da `src/utils/__fixtures__/qaFixturesSacred.ts` (`no` 680-682), ricette in `docs/report/sacred-spells.md`: `SS1` Bardo (due scelti nel repertorio), `SS2` Mago (preparabili fuori dal libro), `SS3` Mago + Stregone in Doppia Classe (scelti nella linguetta «Stregone»).

### Fixture `SF*` (Forma Sacra con l'arma preferita e avvertenze delle forme)
Generate da `src/utils/__fixtures__/qaFixturesSacredForm.ts` (`no` 861-864), ricette in `docs/report/fix-sacred-form-arma.md`. `SF1`-`SF3` Chierici L15 con Forma Sacra preparata al 6° e 8° rango: `SF1` Iomedae (spada lunga +2 impugnata), `SF2` Erastil (arco lungo), `SF3` Pharasma (pugnale, anche da lancio). `SF4` Kitsune Druido L17 con Forma Elementale e Forma Vegetale al 5° rango e Rampaging Form.

### Fixture `DCP15`-`DCP16` (supporto e danni ad area dei compagni)
Generate da `src/utils/__fixtures__/qaFixturesO3S2.ts` (`no` 938-939), ricette in `docs/report/fix-supporto-compagni.md`. `DCP15` Druido L8 con spada lunga, il cinghiale agile di classe, l'orso «Bruno», il cavallo «Fulmine», il lupo «Zanna» e il draghetto «Fumo» (supporto sulle carte delle armi; Soffio di Fuoco 4d6, CD 24). `DCP16` Evocatore L17 con l'eidolon drago «Vampa» (Soffio del Drago 9d6, CD 38; Soffio Potenziato). `DCP18` (`no` 943) Druido L10 Signore delle Bestie con l'unicorno agile «Luce» e il rinoceronte agile «Corno» (Nobiltà Rinvigorente 2d8+10, Carica Feroce). `DCP17` (`no` 942) Druido L8 col draghetto di classe (Soffio di Fuoco 4d6, CD 24, nella linguetta Compagni e nella finestra del Druido).

### Fixture `DCP*` (tiro dei danni dei compagni e spunte delle loro capacità)
Generate da `src/utils/__fixtures__/qaFixturesO3S2.ts` (`no` 490-498), ricette in `docs/report/fix-danni-compagni.md`. `DCP6` Druido L8 con lo squalo agile (Dilaniare 2d8), il rinoceronte «Corno» (Carica del Rinoceronte +2d8) e il coccodrillo «Rollo» (Avvitamento Mortale +2). `DCP7` Evocatore L10 con l'eidolon bestia «Zanna» (Carica della Bestia +1, Nimble Form −3/−6). `DCP8` Evocatore L5 con lo psicopompo «Vesper» (Tocco Spirituale). `DCP9` Evocatore L5 con l'elementale del fuoco «Brace» (+1 fuoco). `DCP10` Ranger L5 con Precisione e il lupo (la riga contro la preda nella finestra del Ranger). `DCP11` Druido L8 dell'ordine della Foglia con l'alberello agile (Throw Rock, «Roccia» 2d6+5, da lancio). `DCP12` Inventore L3 col Lanciatore propulsivo (`1d4+1`). `DCP13` Evocatore L4 con l'elementale del fuoco «Tizzone» e Ranged Combatant (+1 fuoco anche sull'attacco a distanza). `DCP14` Ranger L5 con la Fitta e il lupo. `no` di DCP10-DCP14: 933-937. Spunte: `DCP3` Ranger L10 col tasso selvaggio (Furia del Tasso: Fauci 2d8+8 +4, Artiglio 2d6+8 +2). `DCP4` Evocatore L10 con l'eidolon fantasma della rabbia «Ira» (Colpo Furioso: Pugno 1d8+6 +2d8 +2). `DCP5` Druido L8 col cinghiale agile (Carica del Cinghiale: Zanna +15 → +17) e il gatto «Micio» (Predatore da Imboscata +1d4 precisione). `DCP1` Inventore L3 con Innovazione Costrutto (Schianto 1d8+3, Lama 1d6+3 nella finestra dell'Inventore). `DCP2` Druido L5 dell'ordine Animale con lo scorpione (Pungiglione 1d6+3 + 1d4 veleno, Chela 1d6+3; carta di classe nella linguetta Compagni e nella finestra del Druido).
