# Lotto D6: bestiario del GM, nuove regole per famiglie e nomi a 1 occorrenza

Seguito di [lotto-c-bestiario-c2b.md](lotto-c-bestiario-c2b.md) e [lotto-c-bestiario-c2c.md](lotto-c-bestiario-c2c.md). Branch `claude/lotto-d6-bestiario-c4bc98`, PR in bozza verso `lavoro/migliorie-6`. Niente CI lanciata (regola del 2026-11-22).

## Esito
Fatto. (1) Sette famiglie nuove a regola in `src/utils/bestiaryFamilies.ts`; (2) **1975 nomi di capacità** a 1 occorrenza tradotti (6 subagenti sonnet, blocchi da 330, ognuno con esempi approvati e glossario); (3) tabella di copertura rifatta con `count-bestiary-abilities.mjs`.

## Copertura (script `count-bestiary-abilities.mjs`: 29 858 capacità, 6121 creature)
| | prima (stato di partenza del branch) | dopo D6 |
|---|---|---|
| nomi di capacità in italiano | 80,7 % (24 109) | **87,4 %** (26 084) |
| nomi distinti ancora da tradurre | 5 720 (5 749 occ.) | 3 745 (3 774 occ.) |
| creature con TUTTI i nomi tradotti | 3 510 (57,3 %) | **3 960** (64,7 %) |
| occorrenze di testi già in italiano | 12 046 | 12 170 |
| testi distinti da tradurre | 14 670 (16 600 occ.) | 14 578 (16 476 occ.) |

## Famiglie aggiunte (un test ciascuna, `bestiaryFamilies.test.ts`, «lotto D6»)
Soggetto inglese → «la creatura», numeri/CD/dadi/tratti dal testo; se lo schema non combacia esattamente resta inglese.
- **Antimagia del Golem** («Harmed by X (…); healed by Y (area …); slowed by Z», anche «freddo e acqua»): «Danneggiato dal fuoco … curato dall'acido … rallentato dal freddo».
- **Fetore lungo** (aura con «Sickened N (plus Slowed N …)», con «the creature takes»/«affected creatures take», con o senza «Effect: Stench»).
- **Paralisi** di ghoul e ghast (non elfi).
- **Arma a Soffio** di drago, forma A («breathes a spray of acid that deals …») e B («breathes fire in a N-foot line that deals …»), cono/linea, TS base.
- **Attacco Furtivo con possessivo** («An imentesh's Strikes deal an additional 1d6 precision damage to Off-Guard targets/creatures»).
- **Lancio Stabile** («If a reaction would disrupt X's spellcasting action, … Flat DC N»): «prova semplice CD N» (glossario).
- **Schivata Agile** (Nimble Dodge: Innesco «targeted with a melee or ranged attack … +N circumstance bonus to AC»).
Guadagno misurato: +124 occorrenze di testi. Il resto delle famiglie elencate in C2b non rientra in uno schema stabile (Change Shape: 211 modelli diversi su 249 occorrenze; Drain Life/Drink Blood: soggetti e attacchi diversi in ogni testo; Troop Movement, Coiling Frenzy, veleni a stadi): lasciate in inglese, come da regola.

## Nomi (1 occorrenza)
Estratti con `extract-bestiary-texts.mjs --min-text 100000 --min-name 1` (solo segnaposto nei `names` dei due lotti), compilati dai subagenti (blocchi 1-6 di 17: i nomi brevi senza cifre né parentesi, in ordine alfabetico, A-circa «F»), uniti con uno script nello scratchpad. Rimangono ~3 400 nomi senza traduzione (resto dei blocchi 7-17 non fatti, più i nomi con cifre/parentesi/lunghi) per risparmiare quota. Un nome tradotto uguale all'originale è rimasto vuoto.
Nomi propri e di specie restano in originale (indicazione data ai subagenti).

## Termini da approvare
Nei testi a regola nessun termine nuovo (Fetore, Arma a Soffio, Antimagia del Golem, prova semplice, Impreparato sono già nel glossario). Nessuna creatura rinominata con un nome comune da me. I 1975 nomi sono resi dai subagenti con lo stile degli esempi approvati: da rivedere a campione se l'utente vuole. I termini da approvare (scelti dal coordinatore e rese distinte mie per i duplicati) sono elencati nella sezione «Revisione del coordinatore» qui sotto.

## Revisione del coordinatore (13 rilievi, tutti trattati)
- Alti: `nomiDuplicati` (17 gruppi rossi): **8 voci aggiunte in whitelist** (totale whitelist: 16 voci, di cui 11 del bestiario) come `variante-grafia`: Blade Storm/Bladestorm, Emotion Sense/Emotionsense, Breath Fire/Breathe Fire (queste prime tre erano nel brief); oltre al brief, 5 voci: Annihilation Aura/Aura of Annihilation (due formulazioni della stessa capacità), Enternal/Eternal Damnation (refuso nei dati), Double Stab/Dual Stab (due formulazioni), Dive Bomb/Dive-bomb (trattino), e Force Bolt/Force Dart con stato `coppia-legacy-remaster` (stato esistente nel test: Force Dart è il nome precedente di Force Bolt). Gli altri 9 gruppi distinti: Assume Shape = Assumere Sembianze, Calculated Strike = Attacco Calcolato, Flourishing Growth = Crescita Fiorente, Double Bite = Morso Doppio, Brute Strength = Possanza Bruta, Dagger Volley = Salva di Pugnali, Beguiling Lure = Esca Ammaliante, Breathe Smoke = Esalare Fumo, Dig In = Rafforzare la Posizione, Chain Up = Mettere in Catene. «Necromanzia a Orologeria» (era «Negromanzia», vietato).
- Medi: Fey = Fatato (Vendicatore/Fuoco/Condotto Fatato), Eldritch = Arcano, Channel = Incanalare, Esoteric Lore = Conoscenza Esoterica, Esaurimento Assuefacente, «con il Dirigibile Ancestrale», «I Bari non Prosperano Mai», «dell'Attaccabrighe»; lightning del Soffio = «un fulmine»; famiglie **7** (non 6); «Lancio Stabile» (Steady Spellcasting; nel testo del primo report «Lancio Saldo» era errato); test non eseguiti allora: `nomiDuplicati` e `glossarioVietati`, ora eseguiti.
- Bassi: «dovesse interrompere», punto prima di «Effetto» in Schivata Agile (`(\.?)`, con test), test «affected creatures take» e senza «Effect:».
- Termini scelti dal coordinatore, **da far approvare all'utente**: Daemonic = Daimonico/a; Dive-bomb = Bombardamento in Picchiata; Shriek = Strillo; Blackfrost = Gelo Nero (Balena del Gelo Nero, Gelo Nero Invasivo); Blightburn = Piaga Ustionante (Malattia/Radiazione della Piaga Ustionante); Taglia-Cani; Dual Deny Advantage = Doppio Negare il Vantaggio; Empatia con i Cervi/Coccodrilli; «Carte dell'Harrow»; Cabal = Cricca; Back Pedal = Indietreggiare.
- Mie scelte dopo verifica del senso (da approvare): Booby-Trapped = «Disseminato di Trappole» (era «Imbottito di Trappole»); Carbuncle Empathy = «Empatia con i Carbuncle» (specie, non la malattia carbonchio); «Maledizione del Cappuccino» (Capuchin's Curse) lasciata: cappuccino è la scimmia, senso corretto.
- Termini mie rese distinte per i duplicati, da approvare: Morso Doppio, Possanza Bruta, Salva di Pugnali, Esca Ammaliante, Esalare Fumo, Rafforzare la Posizione, Mettere in Catene, Attacco Calcolato, Crescita Fiorente, Assumere Sembianze.

## Due rossi della suite completa (dopo il merge con `lavoro/migliorie-6`)
1. `bestiaryFamilies › Antimagia del Golem`: causa = il test non caricava i lotti (`loadSummonTexts`), ma il nome «Golem Antimagic» sta nei `names` dei lotti; con `isolate:false` il risultato dipende da quale file ha girato prima nel worker (da solo passava, in suite il nome non si risolveva e la regola restituiva `undefined`). Corretto il test (carica i lotti in `beforeAll`); l'aspettativa era giusta, non l'ho cambiata.
2. `spellDamageLocalizeScan`: le due chiamate a `localizeSpellDamage` che ho aggiunto in Arma a Soffio (forme A e B) sono una parola di tipo di danno di un mostro, non un dato di incantesimo: eccezione motivata portata da 2 a 4 chiamate (stessa natura di Inghiottire Intero).
Il merge di `origin/lavoro/migliorie-6` è stato pulito (nessun conflitto).

## Comandi eseguiti
- `npx vitest run src/utils/bestiaryFamilies.test.ts summonLocalization.test.ts summonTexts.test.ts` (maxForks=2): 43 verdi.
- `npx vitest run --config vitest.isolated.config.ts src/utils/bestiaryTexts.orphans.test.ts` (da solo, una volta): 2 verdi.
- `npx vitest run src/data/i18n/nomiDuplicati.test.ts` (17 verdi) e `src/i18n/glossarioVietati.test.ts` (19 verdi), dopo la revisione; `bestiaryFamilies` 12 verdi.
- `npx tsc -b` pulito; `npx eslint` su `bestiaryFamilies.ts` e `.test.ts` pulito.
- `check:delegato` non lanciato (regola: tocca al coordinatore); suite completa, audit, build non eseguiti.

## Non verificato
Suite completa, `test:isolated` oltre l'orfani, audit, build. I nomi non sono stati rivisti uno per uno.

## Da ricontrollare nel browser
GM → Archivio creature (italiano): un Drago adulto (Arma a Soffio, CD e metri nel testo), un Ghoul/Ghast (Fetore lungo, Paralisi), un Golem di carne/ferro (Antimagia del Golem), un Cultista/Assassino (Attacco Furtivo, Schivata Agile); verificare che i dadi nei testi tradotti restino cliccabili e che i nomi nuovi (es. «Lame del Flusso d'Aria») compaiano nell'elenco delle capacità.

## Decisioni richieste
Se continuare con i blocchi 7-17 dei nomi (~3 400, circa 11 sessioni da ~90k token di subagente): costo contenuto ma quota da pesare.

Lezione nuova: nessuna. Candidato strumento: un `merge-names` ufficiale in `scripts/` per unire output di subagenti nei `names` dei lotti (oggi script nello scratchpad) → eviterebbe di riscriverlo.
