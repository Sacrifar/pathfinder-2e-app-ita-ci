# Oggetti con incantesimi, lotto 3: «altri» (impugnati, indossati o portati)

## Esito

Fatto. `tsc -b` pulito, `test:guardie` verde; `check:delegato` ha un solo rosso, di caricamento e non di un test (vedi «Controlli finali»). Branch `claude/fix-oggetti-altri` da `origin/lavoro/migliorie-6` (`cad54a4fd`), PR in bozza verso `lavoro/migliorie-6`.

- Elenco «cast»: 81 voci, **71 registrate, 10 escluse** col motivo. Elenco «effect»: 44 voci, **37 registrate, 7 escluse**. `pending/held.json` ha `max: 0` in tutti e due.
- Le ali del Mantello del Pipistrello spendono l'uso giornaliero.
- La creatura fissa di un'evocazione da oggetto è proposta da sola nell'elenco «Evoca» (Sacco di Gatti, Sigillo del Domatore, Stella Cava; l'elemento per Frammenti Elementali e Artifex Telluria).

### Le 17 esclusioni

| Oggetto (nome nei dati) | Motivo |
|---|---|
| Amazing Pop-up Book, Architect's Pattern Book, Book of Endless Walls, Calligraphic Illumination, Draxie's Recipe Book, Linguist's Dictionary, Linguist's Dictionary (Greater) | cambia o accompagna un incantesimo che lanci tu: l'oggetto non lancia nulla |
| Floorbell | falso positivo: Oggetto Illusorio è solo un esempio di come nascondere la piastrella |
| Genius Diadem | l'attivazione la usa solo il diadema intelligente, mosso dal GM |
| Sweet Hag's Eye | a lanciare attraverso l'occhio è la strega, non chi lo porta |
| Cube of Force | le pareti sono sue; una faccia prende solo le regole di un incantesimo di muro |
| Golden Goose | la pietrificazione è la maledizione dell'oggetto |
| Golden Rod Memento | maledizione passiva: niente da attivare |
| Presentable | sempre attiva, senza attivazione |
| Tablet of Chained Souls | il vincolo è la maledizione di chi legge la tavoletta |
| Unexceptional | passiva: l'oggetto sembra sempre ordinario |
| Violin of the Waves | effetto della melodia che esegue un rituale: niente da lanciare |

Inoltre, incantesimi nominati da un oggetto ma che non sono righe da lanciare (`notRows`): Brightbloom Posy (tre versioni), Enigma Mirror (tre versioni), i quattro benefici delle Sfere di Cristallo (fanno parte della riga di Scrutamento), Prestidigitazione di Presentable (Greater).

## File e comportamento

- `src/data/itemSpells/held.ts`, `pending/held.json`: registro e 17 esclusioni.
- **Rune di proprietà che lanciano** (12): la riga nasce dall'arma impugnata, dalle Fasce dei Colpi Possenti investite o dall'armatura indossata, «Runa (Ospite)», e l'uso è salvato sull'ospite. La pietra runica nello zaino non dà righe. (`spellGrantingItems.ts`, `itemSpells/define.ts`, `itemGrantedSpellList.ts`)
- **Stesso incantesimo a più ranghi** (ventagli): una riga per rango, con usi propri.
- **Trucchetto o incantesimo di focalizzazione a un rango scritto**: riga, finestra dei dadi e stampa restano a quel rango. (`spellHeightening.getFixedRankSpell`, `spellRollModifiers.getSpellDamageRank`, `InnateSpellsTab.tsx`)
- **Pietra Eonica (prisma rosa polvere)** (aggiunta su richiesta del coordinatore): Scudo è di 1° rango, non sale più col livello («allows you to cast the 1st-rank Shield cantrip»; `spellGrantingItemsFixed.ts`). La guardia ora pretende il rango scritto anche per un trucchetto: in tutto il registro l'unico caso era questo.
- **Frequenza `recharge`** (Verga della Negazione): «Si ricarica dopo l'uso», «Disponibile di nuovo»; in stampa «ricarica». (`InnateSpellsTab.tsx`, `printSpellPage.ts`)
- **Mantello del Pipistrello**: «Attiva» sull'effetto spende l'uso; a uso speso il pulsante è spento con il motivo. (`utils/itemEffectUse.ts`, `EffectLibraryPicker.tsx`, `DesktopCharacterLayout.tsx`, che serve anche la scheda del telefono)
- **Evocazioni da oggetto**: `data/summonItemSources.ts`, `utils/summonSources.ts`, `SummonPickerModal.tsx`. Il Sigillo evoca solo se applicato, e solo l'animale del suo ospite.
- Guardia: `itemSpells/activationText.ts` (un trucchetto può stare a 0 o al rango scritto; una voce di `checkedByHand` vale per tutte le righe di quell'oggetto e incantesimo), `itemSpells.census.test.ts` (il controllo degli oggetti registrati a mano salta quelli delle categorie).
- Fixture `OA1-mago-oggetti-altri-L12`; istantanea del danno: solo righe aggiunte; `docs/MAPPA-APP.md` aggiornata.

Frasi delle description implementate nelle parti nuove:

- Cloak of the Bat: «transform the cloak into bat-like wings … or have the cloak turn you into a bat by casting a 4th-rank Pest Form spell», una volta al giorno tra le due.
- Bag of Cats: «You cast a 3rd-rank Summon Animal to produce a Leopard».
- Beastmaster's Sigil: «summon a Hunting Spider (armor), Wolf (melee weapon), or Vampire Bat Swarm (ranged weapon)».
- The Hollow Star: «you summon a common creature that has the aberration trait and whose level is 3 or lower».
- Dawnlight (Greater): «casts 3rd-rank Vitality Lash or Light».
- Rod of Negation: «the rod can't be activated again for 2d6 hours».

## Comandi eseguiti (con risultato)

- Test dell'area (evocazioni, linguetta degli incantesimi, oggetti con incantesimo, guardia, fixture QA, stampa, `src/i18n/`, effetti, forme da oggetto, istantanea del danno): 94 file, 3751 verdi, 30 saltati, 1 rosso (mio test nuovo che cercava un apostrofo non protetto nell'HTML); corretto e rilanciato il file: 11 su 11.
- `npx tsc -b`: pulito.
- `eslint` sui file toccati: 0 errori, 2 avvisi `react-refresh/only-export-components` (`DesktopCharacterLayout.tsx`, `SummonPickerModal.tsx`).
- `test:guardie`, `check:delegato` e `tsc -b` finali: vedi «Controlli finali».
- Suite completa, `test:isolated` intero, build: non lanciati.

## Controlli finali (dopo l'unione con la #703, `9189c187d`)

Due conflitti nel codice, segnalati al coordinatore:

- `DesktopCharacterLayout.tsx`: la #703 attivava gli effetti con `activateLibraryEffect` (round delle composizioni), questo lotto con `activateEffectFromItem` (uso del Mantello). Tenute entrambe: `activateEffectFromItem` ora passa da `activateLibraryEffect`. Test in `itemEffectUse.test.ts`, rosso prima.
- `qaFixtures.ts`: tenute le due liste di fixture.

Dopo l'unione i dati generati vanno rifatti (`scripts/generate-pf2e-data.mjs`): la #703 aggiunge voci alla libreria degli effetti, e con i dati vecchi SC1 e SC3 risultano rosse.

- `npx tsc -b`: 0 errori.
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`), lanciato due volte: area, residui, stili, i18n, dati, tsc, eslint (34 file) e fixture QA verdi; **rosso sui test dei file cambiati** per `[vitest-worker]: Timeout calling "fetch"` su `mobile-item-browsers.css`, che fa fallire il caricamento di `itemSpellFrequency.dom.test.tsx` o di `itemSpellFixedRank.dom.test.tsx` (cambia da un giro all'altro). Nessuna asserzione fallisce. Si ripete con 3 processi (come lo lancia il controllo); gli stessi 26 file con 2 processi: tutti verdi (375 test). Non ho verificato se succede anche sulla base.
- test:guardie (senza `--skip-audit`): **tutto verde** in 618 s (93 file con 5276 test e 31 saltati; 13 file con 185; 3 file con 14).

## Checklist

1. Test rosso prima del fix: sì per le correzioni principali, vedi sotto; dichiarati quelli nati insieme al codice.
2. Stringhe in entrambe le lingue: sì (`note`/`noteIt` per ogni oggetto, chiavi nuove in `en.ts` e `it.ts`).
3. Nomi inglesi nell'interfaccia italiana: nelle note i nomi di incantesimo sono quelli dell'app; le attivazioni con nome proprio sono descritte, non battezzate.
4. Slug e `_id`: registro per `_id` dell'oggetto; le rune per l'id che l'app salva in `runes.propertyRunes` (test).
5. Livello: i ranghi sono quelli dell'oggetto; provato a livello 20 che il trucchetto a rango scritto non sale. I trucchetti a rango 0 continuano a salire.
6. Pannello situazionale: non toccato.
7. Dati calcolati non salvati: si salvano solo gli usi (`grantedSpellCasts`).
8. Desktop e mobile: stessi componenti (`SpellsPanel`, `PetsPanel`, finestra dei bonus); ricette a 1440 e 375.
9. Doppia applicazione: le righe degli oggetti non entrano in `knownSpells`; l'incantesimo di un oggetto con creatura fissa non compare anche come evocazione libera.
10. Il report dice quello che fa il codice: sì; i conteggi vengono da un confronto tra il vecchio `held.json` e il registro.
11. Regole: description di ogni oggetto; GM Core per il rango minimo quando il testo non lo dice.
12. Advisor: sì, vedi sotto.
13. Estensione a molti oggetti: la guardia legge rango e frequenza di ognuno dalla description; le eccezioni sono scritte una per una in `checkedByHand` e `noRankInText`. Non c'è un test per ciascuno dei 108.
14. Test dell'area: sì. Riscritte sulla regola nuova le attese di E5 sul Sigillo (non applicato offriva tre animali) in `summonSources.test.ts` e `SummonSources.test.tsx`, e quella del Sacco di Gatti in `itemSpells.spellhearts.test.ts` (offriva Evoca Animale libero).
15. Strade dello stesso dato: Innati, stampa, finestra dei dadi, evocazioni, effetti suggeriti, linguetta Forma, visibilità della linguetta.
16. Collisioni: due Frammenti di elementi diversi danno due fonti di evocazione; le righe ripetute hanno chiavi React e di spesa proprie.

## Test visti rossi prima del fix

- `itemSpells.held.test.ts`: 18 rossi su 21 con `held.ts` ancora vuoto.
- `itemEffectUse.test.ts`: 2 rossi su 4 con la spesa spenta.
- `summonSources.test.ts`, `SummonSources.test.tsx`, `itemSpells.spellhearts.test.ts`: 11 rossi con il filtro dell'affissione, le fonti di Sacco e Stella, l'esclusione dell'incantesimo libero e l'elemento spenti; poi ripristinati.
- `itemSpells.held.test.ts`, riga delle Fasce: rossa prima della correzione.
- Pietra Eonica: rossi prima della correzione sia la riga (rango 0 invece di 1) sia la guardia stretta sugli oggetti registrati a mano.
- `itemSpellFixedRank.dom.test.tsx`: senza il rango proprio la riga dice 5d6 invece di 4d6; senza la correzione del suffisso «Ali di Drago (5)».
- Mai visti rossi (nati col codice): `EffectLibraryPickerItemUse.dom.test.tsx`, i casi nuovi di `define.test.ts` e `activationText.test.ts`, il controllo degli id delle rune, la riga (a schermo e in stampa) della Verga della Negazione, il pulsante «Aggiungi evocazione» col sigillo sull'armatura, il selettore in italiano.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375. Fixture da `scripts/qa/fixtures`.

1. **OA1-mago-oggetti-altri-L12**, italiano, Incantesimi › Incantesimi innati, gruppo «Concessi da oggetti»: 16 righe (nome · oggetto · usi):
   - Guarigione (4), (3), (2) · Ventaglio dei Venti Lenitivi · CD 28 · 2/2 ciascuna (4d8, 3d8, 2d8);
   - Frustata di Vitalità (3) e Luce (3) · Luce dell'Alba (Superiore) · attacco +13, CD 31 · 1/1 (Frustata 4d6);
   - Resilienza della Montagna, Terra Afferrante, Muro di Pietra, Pietrificare (CD 31) · Dadi di Jabali · 1/1;
   - Assassino Fantasmatico (CD 25) ed Evoca Animale · La Stella Cava · 1/1;
   - Forma di Parassita (4) · Mantello del Pipistrello · 1/1;
   - Domare (CD 31, ∞) ed Evoca Animale (2) (CD 19, 1/1) · Sigillo del Domatore;
   - Offuscamento · Tremolante (Spada Lunga) · 1/1;
   - Invisibilità · Invisibilità (Armatura di Cuoio) · 1/1.
2. OA1 in inglese: stesse righe; le ultime due dicono «Blur · Flickering (Longsword)» e «Invisibility · Invisibility (Leather Armor)». A 375 nessun nome è tagliato e i numeri non si sovrappongono a «Cast».
3. OA1: «Lancia» su Guarigione (3): quella riga va a 1/2, le altre due restano 2/2.
4. OA1: «Lancia» su Frustata di Vitalità (3): la finestra dei dadi tira 4d6; la riga va a 0/1.
5. OA1: «Lancia» su Muro di Pietra: le quattro righe dei Dadi di Jabali vanno a 0/1; con «Riposo» tornano 1/1.
6. OA1: togli la Spada Lunga dalle mani: la riga di Offuscamento sparisce; impugnata di nuovo ricompare con gli usi di prima.
7. OA1: «+Bonus» (al telefono «Aggiungi bonus personalizzato») › Effetti › cerca «Pipistrello» › effetto del Mantello del Pipistrello › «Attiva»: in Incantesimi innati Forma di Parassita (4) è 0/1. Riapri e scegli lo stesso effetto: «Attiva» è spento e sotto c'è «L'uso giornaliero dell'oggetto è già speso» (EN «The item's daily use is already spent»). Dopo «Riposo» si può di nuovo.
8. OA1, Compagni › «+ Aggiungi evocazione»: in «Fonte» ci sono «La Stella Cava» e «Sigillo del Domatore». Sigillo: una sola creatura, Ragno Cacciatore (livello 1), con la nota «L'animale è quello di dove è applicato il sigillo…».
9. Stessa finestra, La Stella Cava: solo aberrazioni di livello 3 o meno (36 creature, c'è «Choker» di livello 2, non c'è il Leopardo), con la nota «Funziona come Evoca Animale, ma evochi un'aberrazione comune…».
10. **OF1-guerriero-oggetti-forme-L12**, Compagni › «+ Aggiungi evocazione» › Fonte «Sacco di Gatti»: una sola creatura, Leopardo (livello 2), con la nota «Un Evoca Animale di rango 3 che produce solo un leopardo…». Evoca Animale non è offerto come incantesimo libero.
11. OA1, Equipaggiamento: aggiungi dal catalogo la Verga della Negazione. In Incantesimi innati: Dissolvi Magia (6) con «Si ricarica dopo l'uso» (EN «Recharges after use»), 1/1; «Lancia» → 0/1 e «Disponibile di nuovo», che la riporta 1/1.
12. OA1, stampa, pagina degli incantesimi, IT ed EN: le righe degli oggetti stanno ciascuna su una linea; con la Verga aggiunta la sua casella dice «ricarica» (EN «recharge»).

13. OA1, Equipaggiamento: aggiungi «Pietra dell'Eone (Prisma Rosa Polveroso)» (cerca «prisma rosa») e investila. In Incantesimi innati: Scudo (1) · quell'oggetto, a volontà (∞); non sale al rango del personaggio.

14. OA1 (livello 12), Equipaggiamento: aggiungi e investi «Trovastrada», «Mantello dell'Illuminazione (Superiore)», «Luce Avvolgente (Superiore)» e «Scaltrezza del Mercante»; aggiungi e indossa (investita) la «Cotta Messaggera». In Incantesimi innati i trucchetti hanno il rango scritto, non il 6° del personaggio: Luce (1) del Trovastrada, Luce (7) del Mantello, Luce (4) di Luce Avvolgente, Individuazione del Magico (1), Messaggio (3). Aggiungi e investi anche la «Ruota Solare»: Scudo (3), a volontà.

I valori delle ricette 1, 2, 8, 9 e 10 vengono dal rendering della fixture in un test provvisorio.

## Non verificato

- Nessuna prova nel browser.
- Il timeout di caricamento di `check:delegato` con 3 processi: non so se c'è anche senza questo lotto.
- Dei 108 oggetti la guardia controlla rango e frequenza; bersagli, CD scritte nelle note ed effetti secondari li ho solo letti.
- Bonus passivi e altre attivazioni degli stessi oggetti (non incantesimi): fuori da questo lotto.
- Non nelle note: il lampo abbagliante della Luce dell'Alba quando controbilancia l'oscurità; le Perle del Fiore dell'Alba che «funzionano come un simbolo splendente superiore».
- Il selettore «Evoca» non blocca la fonte a uso già speso: l'uso si segna con «Lancia» sulla riga.
- Il tetto comune della guardia (407 / 176) non è abbassato: la sessione S lavora sullo stesso file; dopo l'unione si può scendere.

## Visto di passaggio (fuori ambito, non corretto)

- Due Frammenti Elementali di elementi diversi danno una sola riga di Forma Elementale (deduplica preesistente).
- Una pietra runica sciolta mostra ancora la scheda «Opzioni degli incantesimi» nell'inventario.
- Artiglio del Wyrm e Fuso: le restrizioni di Evoca Drago non le ho controllate.

## Decisioni (opzione consigliata, da confermare)

1. Un oggetto dell'elenco «effect» è registrato se chi lo porta lo attiva e riceve l'effetto; è escluso se è passivo, è una maledizione, è solo un richiamo di regole o a lanciare è un altro. I Dadi di Jabali sono registrati, il Cubo di Forza escluso.
2. Rune di proprietà: righe sull'ospite (per le rune da arma anche le Fasce dei Colpi Possenti investite). Le rune accessorie sono oggetti normali.
3. Un trucchetto con rango scritto resta a quel rango; «(N)» accanto al nome solo se diverso dal rango base. L'unico oggetto già registrato prima e toccato è l'Apertura Alare del Wyrm (Ali di Drago): a schermo non cambia.
4. Verga della Negazione: frequenza nuova `recharge` invece di «una volta all'ora». Il «Riposo» la rende disponibile come gli altri usi, anche se la ricarica tirata può arrivare a 12 ore.
5. Otre Consacrato: le due attivazioni con incantesimo condividono un uso al giorno.
6. Serve il privilegio da incantatore per le tre Luci dell'Alba, le Perle del Fiore dell'Alba e le due Perle di Preghiera.
7. Stella Cava: il testo non dà un rango, quindi la riga di Evoca Animale è al rango 1; il limite di livello 3 delle creature viene dal testo e non dal rango.
8. Sigillo del Domatore: per evocare deve essere applicato, e offre un solo animale (prima: tre, anche non applicato).
9. Oltre il brief: elemento fissato per Frammenti Elementali e Artifex Telluria.
10. Mantello del Pipistrello: senza un mantello investito l'effetto si attiva comunque (può venire da un'altra fonte).
11. Testi nuovi: «Si ricarica dopo l'uso», «Cinque volte al giorno», «L'uso giornaliero dell'oggetto è già speso», le tre note delle evocazioni, le note degli oggetti. Nessun termine di gioco nuovo.
12. Nelle note i tiri salvezza sono «su Volontà CD 27», la forma delle altre note degli oggetti e dei testi di gioco (`GLOSSARIO-IT.md`, «Tiro salvezza su … CD N»).

13. Il test N3-1 («i trucchetti da oggetto stanno a rango 0 e salgono col livello») resta, con l'unica eccezione della Pietra Eonica, il cui testo scrive il rango.

## Unione con la #705 (investiti) e allineamento dei trucchetti

Base `1973dde7c` unita nel branch.

- Conflitti: in `define.ts` `halfLevelSpellIds` si calcola su `first`; in `itemGrantedSpellList.ts` la metà del livello usa il rango della riga, anche di una riga ripetuta.
- Trucchetti degli investiti al rango scritto (revisione #706, S1; **supera la decisione 2 del report degli investiti**): Mantelli dell'Illuminazione (1, 4, 7), Luce Avvolgente (1, 4), Scaltrezza del Mercante (1), Trovastrada (1), Cotta Messaggera (3). Test rossi prima, a livello 20.
- Guardia, una regola sola per tutte le categorie: trucchetto col rango scritto a quel rango, senza a 0. Un rango che il lettore legge non si può più coprire con `checkedByHand` (i Mantelli erano coperti da una voce sulla frequenza). Il lettore ora legge anche «as a / an Nth-rank» (la Cotta Messaggera gli sfuggiva): per questo ho tolto 7 voci di `checkedByHand` e 2 di `noRankInText` diventate superflue.
- Cercati tutti i trucchetti da oggetto il cui testo nomina un rango: gli altri erano già giusti.
- Istantanea del danno: la base aveva la fixture `FT9-druido-true-shapeshifter-L20` senza la sua voce (rosso anche senza il mio lavoro); aggiunte le 45 righe, nessuna tolta.
- **Ruota Solare** (revisione, B1): Scudo di 3° rango, la Durezza 10 che il testo dà («prevent 10 damage instead of 5»); voce in `checkedByHand`. Test rosso prima, a livello 5 e 20.

Test dell'area sull'albero unito: 101 file, 3859 verdi, 30 saltati. `tsc -b`, `check:delegato` e `test:guardie` aspettano l'approvazione del revisore.

## Sovrapposizioni

Fuori dai file del brief, condivisi con la sessione S (investiti): `itemSpells/define.ts` (+test), `itemSpells/activationText.ts` (+test), `itemSpells.census.test.ts`, `spellGrantingItems.ts`, `itemGrantedSpellList.ts`, `i18n/en.ts` e `it.ts`, `qaFixtures.ts`, `strikeDamage.json`, la riga di `MAPPA-APP.md`.

Elenco per `--allow`: `src/data/itemSpells/**`, `src/data/itemSpells.census.test.ts`, `src/data/spellGrantingItems.ts`, `src/data/summonItemSources.ts`, `src/utils/itemGrantedSpellList.ts`, `src/utils/itemSpells.*.test.ts`, `src/utils/itemEffectUse*.ts`, `src/utils/summonSources*.ts`, `src/utils/spellHeightening.ts`, `src/utils/spellRollModifiers.ts`, `src/utils/printSpellPage.ts`, `src/components/desktop/DesktopCharacterLayout.tsx`, `src/components/desktop/EffectLibraryPicker*.tsx`, `src/components/desktop/Summon*.tsx`, `src/components/desktop/spells/**`, `src/i18n/en.ts`, `src/i18n/it.ts`, `src/utils/__fixtures__/**`, `src/utils/__snapshots__/strikeDamage.json`, `scripts/qa/fixtures/**`, `docs/MAPPA-APP.md`, `docs/report/fix-oggetti-altri.md`.

## Altri lettori controllati

`getItemGrantedSpellEntries`: `spellListData` (Innati e stampa), `InnateSpellsTab`, `printSpellPage`, `spellsTabVisibility`, `effectSuggestions`, `itemBattleForms`, `itemEffectUse`, `summonSources`. Chi scrive le rune: `WeaponOptionsModal`, `armorOptionsItem`. Chi legge le fonti di evocazione: `PetsPanel` (pulsante «Aggiungi evocazione», passa il personaggio intero) e `SummonPickerModal` (`getActiveExtraSummonSources`, ora con l'armatura indossata).

## Advisor

Consultato sul disegno del registro e prima del report. Dal secondo giro: rune provate con il salvataggio dell'app, rango fisso seguito fino a riga e finestra dei dadi (trovato il «(5)» di troppo), note italiane ricontrollate sui nomi dell'app, test per le modifiche alla guardia, controlli rifatti (trovata una runa di resilienza con valore sbagliato nella fixture).

## Candidato strumento

Candidato strumento: nelle specifiche delle fixture QA `runes` è `Record<string, unknown>`, quindi un valore impossibile (`resilientRune: 'resilient'` invece di 1) passa tutti i test della fixture → far validare le rune delle fixture contro i tipi e i registri in `qaFixtures.test.ts`.
