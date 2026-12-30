# Testi creature, sotto-lotto 6a (avventure parte 2 + Pathfinder Society)

Traduzioni italiane non ufficiali. Sotto-lotto 6a del piano T22 ([lotti-testi-creature.md](lotti-testi-creature.md)); lettera `a` chiusa in `src/data/i18n/creature-text-lots/lotto-6.json`.

## Esito

| Cosa | Numero |
|---|---|
| Descrizioni tradotte | 268 (4 file: `n6a-01` 59, `n6a-02` 79, `n6a-03` 82, `n6a-04` 48), 28.345 parole inglesi |
| Testi di capacità | 4 (`creatures-tranche-texts/n6a-01.it.json`: Isqulugia, Miasma, Seiya! Soiya!, Wasshoi! Wasshoi!) + `names` |
| Descrizioni / testi ancora in inglese nel sotto-lotto | 0 / 0 |
| Frasi in conflitto con altri file (`allinea … -- --verifica`) | 0 |
| Voci non allineabili di 6a | 1 (tetto 25 per sotto-lotto; dopo la revisione #554 con il punto dopo «Variante del X») |

## Metodo

Estrazione con `extract-creature-lot.mjs`, brief comune a 4 sottoagenti (uno per file), unione con `merge-creature-lot.mjs`, poi:

1. nomi di creatura e ruoli contro `creature-names/lotto-*.json` e `creatures-summon.json` (un solo ritocco: «Vari teppisti di banda» → «Vari duri della banda», Gang Tough = Duro della Banda; le altre segnalazioni dello strumento euristico erano parole comuni nel testo, non nomi di creatura);
2. scansione dei termini vietati e decisi (fey, allineamento, Paradiso, Piano Materiale, Esibizione, contrasto, negromante, status, piedi/miglia/libbre/metri/chili, spintonare, «di Tempra/Riflessi/Volontà»): nessun residuo; «gelo» compare solo nei nomi di creatura di tabella (gigante del gelo, drake del gelo, goblin del gelo come Frost Giant/Frost Drake) e «sotto i piedi» è un'espressione, non una misura;
3. convenzione dei prefissi (decisione del coordinatore, revisione #554): «Variante del X. Testo…» con il PUNTO, come 1c/3c/5a; la guardia tollera la frase in più quando la prima è il titolo. Le 77 voci con prefisso breve e i descrittori di una riga erano scritti con i due punti: convertiti al punto (prima parola in maiuscola). I titoletti interni al testo («Tempeste di Pioggia Magica: …») restano con i due punti per tenere il numero di frasi. Le virgole messe dentro le virgolette solo per la divisione in frasi («rovo,», «assistenza,», «padroni velati,») sono tolte;
4. `git merge origin/lavoro/migliorie-6`, poi `allinea-creature-lot.mjs -- --lotto 6a`: 30 voci riscritte (frasi condivise con 1a-1c, 2a, 3a, 3c, 5a), poi `-- --verifica`: 0 conflitti; non allineabili per sotto-lotto: d 2, n1a 12, n1b 7, n1c 6, n2a 10, n3a 8, n3c 7, n5a 9, n6a 1.
5. correzioni della revisione #554: Rough Beast = «Bestia Rozza» (anche in `n3c-02`: «Bestia Brutale» → «Bestia Rozza»); pusk «vili» → «crudeli e malvagi» (come n1a-03); sunrod = «bastoncini luminosi»; Abbot Tsujon = «Badessa samsarana».

## Comandi eseguiti e risultato

- `npm run generate:pf2e-data`; `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 6a`: 271 descrizioni del sotto-lotto, 3 già tradotte, 268 nuove; 4 testi di capacità.
- `npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 6a` e `-- --verifica`: 0 frasi in conflitto; 21 voci non allineabili in tutto il repo (nessuna di 6a).
- `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureDescriptionsShared.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts` (2 fork): 4 file, 37 test verdi.
- `TESTI_LOTTO=6a npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts` (1 fork): 2 file, 7 test verdi (6a chiuso: 0 testi e 0 descrizioni in inglese, nessuna chiave orfana).
- `npm run test:guardie -- --skip-audit` (da solo, 2026-12-06): tutto verde in 574 s (corsa principale su 75 file + isolati).

## Casi dubbi (decisioni prese, da confermare)

- **Prefisso «Variante del X».** Decisione del coordinatore: sempre il punto («Variante del X. Testo…»), anche per i descrittori di una riga («Folletto maschio. Insaziabilmente…»).
- **Descrittori di PNG in testa alla voce** («Female werebear trader», «Male pixie»): resi con il genere nel sostantivo («Mercante orsa mannara», «Folletto maschio»); `Female human ghost monk` → «Monaca fantasma umana» (Ghost Monk = Fantasma Monaco in tabella).
- **Clockwork Cathedral** resta in originale (GLOSSARIO-IT riga 409), nonostante la regola «organizzazioni traducibili in italiano»: da confermare.
- **Tempest-Sun**: due rese nel repo (Sole-Tempesta nel glossario, Sole della Tempesta in un oggetto); scelta «Sole-Tempesta».
- Pesi: «migliaia di libbre» (tartaruga mammut) → «migliaia di kg».

## DA DIRE (inglese → proposta; si procede con la proposta)

| Inglese | Proposta |
|---|---|
| Rootweft Lodge | Loggia della Trama di Radici |
| Ayrzul's Blight / «blight bonded» | Piaga di Ayrzul / «legate alla Piaga» |
| Plane of Wood / wood elementals | Piano del Legno / elementali del legno |
| Verduran Forest | Foresta Verduran |
| eyelet spire | guglia degli occhietti |
| Eagle Knight | Cavaliere Aquila (Cavaliera Aquila) |
| ritual focus | catalizzatore rituale |
| thornback / batterfrill (soprannomi) | dorsospinoso / picchiagorgiera |
| arboreal rodent | roditore arboricolo |
| Spark bat (Tumbo) | pipistrello scintilla (fuori tabella) |
| Rough Beast (Rovagug) | la Bestia Rozza (scheda di Rovagug) |
| vampire hounds | segugi vampiro |
| werebat | pipistrello mannaro |
| fairground | area fieristica |
| Clicking Caverns / Ebon Tower | Caverne Ticchettanti / Torre d'Ebano |
| faceless stalker / veiled masters | inseguitore senza volto / padroni velati |
| clockwork (sostantivo) / winding station | automa a orologeria / postazione di carica |
| creeping clot serum | siero di grumo strisciante |
| titoletti del testo (Magical Rainstorms, Vampire Admirers, Fishers Above, Friends to Undeath, Corruption Spreaders, Polluters of Flesh, Lengthy Possessions, Wrathful Parasites, Servants of Slaughter, Strange Fey Appetites, High Crimes, The Many are One, Tortured Friendships) | Tempeste di Pioggia Magica, Ammiratori Vampiri, Pescatori dall'Alto, Amici della Non Morte, Diffusori di Corruzione, Inquinatori della Carne, Possessioni Prolungate, Parassiti Furiosi, Servitori del Massacro, Strani Appetiti Fatati, Crimini Gravi, I Molti sono Uno, Amicizie Tormentate |
| cleftwood fiend | immondo del legno fenduto |
| splintertooth / blighted gardener / fell deadfall | dentescheggia / giardiniere corrotto dalla piaga / funesto tronco caduto |
| essential salts | sali essenziali |
| wondercrafter (anugobu) / song striker (samsaran) | artefice di meraviglie / battitore di canti |
| male witch | strego |
| shieldmaiden / tournament enforcer / brawler | fanciulla dello scudo / esecutore del torneo / picchiatore |
| puppet master bird / shrill shrike | uccello burattinaio / averla stridula |
| bloodsports / fleshwarping | sport cruenti / manipolazione della carne |
| fish monster (kun) | mostro ittico |
| attendant (Emerald Boughs, Rain-Scribes, Uzunjati) | assistente |
| Wall of Heaven / City of Smog / Silver Sea | Muro del Cielo / Città dello Smog / Mare d'Argento |
| Inner / Outer Sphere | Sfera Interna / Sfera Esterna |
| sunrod | bastoncini luminosi (Glow Rod = Bastoncino Luminoso) |
| Halcyon Speaker | Oratore Halcyon |
| samsaran abbot (femm.) | Badessa samsarana |
| phantom knight (femm.) | Cavaliera fantasma |
| master bard (tengu) | Maestro bardo tengu |
| gumiho's marble amulet | amuleto a forma di biglia |
| Dimensional superposition form of X | Forma di sovrapposizione dimensionale di X |

Restano in originale (fuori tabella, invariati al plurale): woodwarp, thrailorn, durnolith, izifaine, rogoar, chetamog, azhana, ohancanu, cythnophorian, beastkin, desmohund, tormonwird, fulthrethu, kalakaigh, degholau, miastrilek, eshmok, grizzer, elananx, azarpal, ennosite, ioton, axomite, shieldmarshal, verdorite, gongorinan, mugrisant, vrolikai, siabrae, devasance, vansidieth, imvath, klacktel, hantu, sigbin, peng, kun, rivka, kaiju, angoyang, bul-gae, dromornis, anugobu, nanotyrannus, Antipode, Maelstrom, Tian-Shu/Tian-la/Tian-Sing/Tian-Hwan/Zenj (come etnie in minuscolo), «Pathfinder Book of the Dead» (titolo di prodotto), «non binario/pangender/agender».

Nessun nome di creatura è stato cambiato nelle tabelle; creature senza voce in tabella: elenco sopra.

## Lezione nuova

- Lezione nuova: docs/lezioni/testi-creature.md — le voci con prefisso «Variante del X.» hanno una frase italiana in più dell'inglese: convenzione unica col punto (la guardia tollera il titolo); niente due punti né virgole spostate dentro le virgolette per far tornare il conteggio.

## Cosa NON è verificato

- Nessun controllo nel browser (vedi sotto).
- Traduzioni lette solo a campione, non per intero: la qualità dell'italiano delle 268 descrizioni è quella dei sottoagenti Sonnet, controllata con scansioni di termini, tabelle e guardie, non con una rilettura completa.
- Il controllo dei nomi contro le tabelle è euristico (parole di 5+ lettere): un nome tradotto con una forma lontana dalla tabella può sfuggire.
- Lo stesso testo di una creatura in altri sotto-lotti non ancora uniti (1c, 3c, 5a…) non è confrontato: le guardie vedono solo i file presenti in questo branch.

## Da ricontrollare nel browser

- Scheda GM, creatura in italiano con voce «Variante …. …» (es. Otis, Lloyd the Leaper, Gruddunk): il titolo della variante seguito dal punto si legge bene.
- Creature con descrittore in testa (Inrik Vanderholl, Sylvarindarian, Koata Inuu): leggibilità del titoletto.
- Dancing Night Parade: testi di capacità Seiya! Soiya! e Wasshoi! Wasshoi! (nome e testo in italiano).
- Isqulug di Tanglebriar: affliction Isqulugia (stadi, «Affaticato e Infiacchito 2»).
- Zauglagaul: aura Miasma.
