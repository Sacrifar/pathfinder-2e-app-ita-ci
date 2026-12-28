# SF2 talenti-classe: elenco «Talenti» del modale Comandante

Esito: fatto il punto 1 (Comandante). Punto 2: nessun altro `get<Classe>Feats` ha il difetto del nome (slug formattato in inglese); ne ho trovati altri 5 col difetto del livello (vedi sotto) e NON li ho toccati.

## File e comportamento
- `src/utils/commanderSimpleFeats.ts`: `getCommanderFeats(character, language = 'en')` ora elenca solo i talenti col tratto `commander`, con livello della VOCE in `character.feats[]` <= livello del PG (`entry.level ?? feat.level`), nome dai dati (`nameIt` in IT, `name` in EN), senza doppioni slug/_id (`getFeatById` risolve entrambi). Non Comandante (anche con Dedizione Comandante) → `[]`. Prima: ogni voce di `character.feats`, con lo slug formattato in inglese.
- `src/components/desktop/CommanderModal.tsx`: passa `language` (e lo mette nelle dipendenze del `useMemo`).
- `src/utils/commanderSimpleFeats.test.ts`: 7 test nuovi (+ `beforeAll(loadContentTranslations)`).
- `getCommanderFeatCount` (unico altro chiamante) usa il default `'en'`: conta uguale in qualunque lingua.

Stati limite coperti dai test: L5 IT con Banner Twirl (L4), Claim the Field (L6), Fleet → solo Banner Twirl, nome italiano; L6 → anche il secondo; EN nomi inglesi; slug + `_id` → una sola voce; talento ignoto, Fleet, Dedizione Mago (`wizard-dedication`) → esclusi; classe Guerriero con Dedizione Comandante → `[]`; builder: scendere di livello non toglie la voce, risalire la restituisce. Talenti concessi (Battle Medicine, Lengthy Diversion…) non hanno il tratto `commander` → non compaiono (voluto: non sono talenti del Comandante).

## Punto 3 (media, F2 del QA SF2-1): selettore «Seleziona tattiche» in italiano
- `src/components/desktop/TacticBrowser.tsx`: nome (elenco e titolo del dettaglio) e descrizione del dettaglio ora vengono da `nameIt`/`descriptionIt` quando la lingua è IT (stessa regola di `getTacticName`/`getTacticDescription` usate dalla scheda; fallback inglese se manca la traduzione). Anche la ricerca ora cerca nel testo mostrato (IT in italiano), con `language` nelle dipendenze del `useMemo`. Filtri e etichette di tier/categoria erano già tradotti (`t()`).
- Nuovo `src/components/desktop/TacticBrowser.dom.test.tsx` (4 test, happy-dom): le due tattiche di prova (Coordinating Maneuvers / Defensive Retreat) hanno la traduzione; IT: elenco «Coordinare le Manovre» / «Ritirata Difensiva», nessun nome inglese, dettaglio con titolo e `descriptionIt` esatta; IT: ricerca «ritirata difensiva» → solo quella; EN invariato (nomi e `description` inglesi).
- Verde: `npx vitest run src/components/desktop/TacticBrowser.dom.test.tsx` → 4/4.

## Altri get<Classe>Feats (grep in `src/utils/*SimpleFeats.ts` + modali)
Gli altri restituiscono `featId` filtrati per `source === 'class'` (o `slotType === 'class'`) e i modali li mostrano già col nome localizzato (`getFeatDisplayName` / `featLabel`): il difetto del NOME non c'è. Resta però il difetto del LIVELLO (nessun filtro `entry.level <= level`: un talento preso a un livello sopra l'attuale compare lo stesso e gonfia il contatore) e nessun controllo del tratto:
- usati dal modale: `getGunslingerFeats` (gunslingerSimpleFeats.ts:618), `getInventorFeats` (:636), `getAllRogueFeats` (rogueSimpleFeats.ts:24), `getSummonerFeats` (summonerSimpleFeats.ts:409), `getSwashbucklerFeats` (swashbucklerSimpleFeats.ts:581). Sono 5 (> 2): non toccati, da dare come lotto separato (modali: Gunslinger/Inventor/Rogue/Summoner/Swashbuckler).
- duplicati morti: `getGunslingerFeats` in gunslingerWay.ts:398 e `getSummonerFeats` in summonerEidolon.ts:223 (stesso nome, non importati dai modali).
- non usati da alcun componente: `getChampionFeats`, `getAllFighterFeats`, `getAllOracleFeats`, `getInvestigatorFeats`, `getThaumaturgeFeats`, `getWizardFeats`, Druid (`get*OrderFeats`), Ranger. `getAllWitchFeats` (witchSimpleFeats.ts:451) ha ancora il nome da slug in inglese e filtra `startsWith('witch')`, ma non è chiamata da nessun componente (codice morto).
- Altri conteggi non verificati: `getChampionFeats` e `getWizardFeats` alimentano contatori/filtri per livello (`getChampionFeatsByLevel`), non l'elenco.

## Correttivo (revisione: 1 media, 1 bassa)
- MEDIA, risolta: in `getCommanderFeats` il doppione era deciso su `feat.id` e fondeva anche le prese ripetute legittime (Tactical Expansion al 2 e al 4: una riga sola, titolo «Talenti Comandante (N)» con uno in meno). Ora la chiave è `feat.id | livello della voce | slotType (o source) | planChoiceId`: spariscono solo i doppioni della STESSA voce (slug + `_id` allo stesso livello/slot), le prese ripetute restano una per voce. Prova (`commanderSimpleFeats.test.ts`, 2 test nuovi): Tactical Expansion al 2 e al 4 → 2 righe e `getCommanderFeatCount` = 2 (a L3 → 1); slug + `_id` al livello 2 → 1 riga, e un'altra presa al 4 → 2 righe. I 7 test precedenti restano verdi (20/20 nel file).
- BASSA, completata: il lavoro sul selettore tattiche è nel punto 3 sopra (`TacticBrowser.tsx` + `TacticBrowser.dom.test.tsx`); comando e esito: `npx vitest run src/utils/commanderSimpleFeats.test.ts src/components/desktop/TacticBrowser.dom.test.tsx` → 24/24 verdi (20 + 4). «Da ricontrollare nel browser» del selettore: già nella sezione apposita (primo punto: modale «Seleziona tattiche» IT, desktop e 375).

## Comandi
- `npm install` (worktree), `npm run generate:pf2e-data` (worktree nuovo).
- `npx vitest run src/utils/commanderSimpleFeats.test.ts` → 18/18 verdi.
- `npx tsc -b` → pulito; `npx eslint` sui 3 file toccati → pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi sotto.

## Non verificato
- Nessun test DOM del CommanderModal (nessun file di test esistente per il modale); nessuna prova nel browser. Suite completa non lanciata (compito del coordinatore).

## Da ricontrollare nel browser
- Comandante in italiano, Creazione → «Tattiche base» → modale «Seleziona tattiche» (desktop e mobile 375): nomi nell'elenco e nel pannello di dettaglio in italiano (come sulla scheda), descrizione italiana, ricerca per parola italiana.
- Comandante L5 in italiano, scheda «Talenti»: solo i talenti di Comandante già presi a livello <= 5, con nome italiano; il titolo «Talenti Comandante (N)» coerente con l'elenco. Passando a L6 compare il talento preso al 6; in EN nomi inglesi.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: test/audit che segnala ogni `get<Classe>Feats` che restituisce voci di `character.feats` senza filtro di livello della voce e di tratto (stesso schema in 5 classi + il caso Esemplare/Comandante già corretto).
