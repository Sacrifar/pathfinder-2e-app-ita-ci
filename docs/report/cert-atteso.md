# cert-atteso: tabelle attese di Ladro e Bardo (fase 9, pilota)

## Esito

Fatto. Branch `claude/cert-atteso` (da `origin/lavoro/migliorie-6`), PR in bozza verso `lavoro/migliorie-6`.
52 righe attese (20 livelli per classe, 6 racket, 6 muse), più l'archetipo di classe Wellspring Magic per il Bardo; 227 voci
per talento; 15 divergenze tra fonti nel documento (le note minori stanno nelle voci). Poi il correttivo Codex (sotto).

## File e comportamento

Formato del JSON descritto in testa a [atteso-ladro-bardo.md](../certificazione/atteso-ladro-bardo.md), con fonti e
divergenze.

- `src/certificazione/atteso/rogue.json`, `bard.json`, `comune.json`: tabelle per livello, situazioni, formule, elenchi.
- `src/certificazione/atteso/talenti/*.json`: con/senza per ogni talento di classe e Dedizione nel perimetro.
- `src/certificazione/atteso.test.ts` (43 test) e `talenti.test.ts` (12 test): leggono solo `src/data/pf2e` e i JSON attesi,
  non importano nulla dall'app. Vitest carica comunque il setup comune `src/testSetup.ts`, che non ho letto.
- `docs/certificazione/atteso-ladro-bardo.md`, questo report.

Nessun comportamento dell'app cambia.

**Indipendenza:** non ho letto codice dell'app. La fusione di `lavoro/migliorie-6` ha portato in `src/certificazione/`
`misura/`, `misura*.cert.test.ts` e `setup.ts` del banco: non li ho aperti, e i due test di questo lotto si lanciano per
percorso. Ho letto `vitest.config.ts` e `tsconfig.json` (configurazione), i documenti
`OBIETTIVI.md`, `DELEGA.md`, `LEZIONI-AGENTI.md` e `certificazione/progetto-banco.md` del branch `claude/cert-banco`
(autorizzato dal coordinatore; cita nomi interni dell'app); `vitest.config.ts` nomina nei commenti alcuni file di test e il
caricamento dei dati.

**Fonti fuori elenco:** per trovare i numeri delle pagine AoN ho usato la ricerca web; tra i risultati sono passati un forum
Paizo e una copia di terzi dei talenti. Nessun valore è preso da lì: i tre punti sono stati letti sulle pagine AoN.

## Comandi eseguiti

- `npm ci`, `npm run generate:pf2e-data`: ok.
- `npx vitest run src/certificazione` (maxForks=2): 41/41.
- `npx tsc -b`: pulito. `npx eslint src/certificazione`: pulito.
- `check:delegato`: `--base origin/lavoro/migliorie-6 --allow "src/certificazione/**,docs/certificazione/**,docs/report/cert-atteso.md"`: VERDE.
- `npm run test:guardie`: tutto verde (750 s, compresa la corsa dei test isolati). Non rilanciato dopo le correzioni della
  revisione, né dopo la fusione e il correttivo Codex.
- Correttivo Codex: `git merge origin/lavoro/migliorie-6` (senza conflitti);
  `npm test -- --run src/certificazione/atteso.test.ts src/certificazione/talenti.test.ts` (forks 1-3): 55/55;
  `check:delegato --base lavoro/migliorie-6` con lo stesso `--allow`: VERDE (tsc -b, eslint, fixture QA, i due file).

## Checklist

1. Test rosso prima del fix: sì per i rilievi sui test (31-48): 28 guasti rossi sui test nuovi, verdi sui vecchi. I rilievi
   1-30 sono correzioni di testo e valori; dove hanno un test nuovo, non l'ho rilanciato contro le tabelle vecchie.
2. Stringhe in entrambe le lingue: n.a., nessun testo a schermo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì, ogni riferimento ha entrambi e il test controlla che la coppia esista.
5. Livello: sì, ogni valore è tabulato da 1 a 20.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: n.a.
9. Doppia applicazione: n.a.
10. Il report dice quello che c'è: sì, conteggi presi dai file consegnati (227 voci, 15 divergenze, 43 e 12 test).
11. Regola dal manuale: sì, file e righe nel documento e nella tabella (parafrasi, nessun testo copiato).
12. Advisor: sì, 3 consultazioni nel primo giro e 2 nel correttivo.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i due file che leggono `certificazione/atteso` (`grep -rl` su `src` e `scripts`: solo loro).
15. Tutte le strade dello stesso dato: n.a., dato nuovo senza lettori.
16. Collisioni e doppioni: n.a.

Altri lettori controllati: nessuno, dato nuovo.

## Test visti rossi prima del fix

Tre valori alterati apposta e poi ripristinati:

- `atteso.test.ts › atteso rogue contro i dati Foundry › gradi di competenza cumulati` (Percezione del Ladro al 5°).
- `atteso.test.ts › atteso bard: incantesimi e focalizzazione › slot per rango…` e `› repertorio, rango dei trucchetti…`
  (uno slot del 5° rango al 9°).
- `atteso.test.ts › atteso bard: incantesimi e focalizzazione › Riserva di Focalizzazione…` (Riserva del Maestro).
- `talenti.test.ts › atteso per talento › una voce, e una sola…` (tre talenti di danza scritti sia tra i file del Ladro sia
  tra quelli del Bardo; corretti tenendo una copia).

Dopo la revisione: 5 mutazioni rimesse insieme (ognuna tocca il dato di un solo test), 5 test rossi e 36 verdi, poi
ripristinate. Nel correttivo Codex altri 28 guasti (sezione sotto).

## Revisione della PR (coordinatore)

| Rilievo | Vero? | Fatto |
|---|---|---|
| M1 Poison Weapon contro AoN | Vero (AoN Feats 4933: «your level») | delta, `divergence` e D12 su AoN e JSON |
| M2a overlay armatura media del Ruffian | Vero | test `rankOverlay` contro le regole di `ruffian.json` e `avenger.json`; mutazione rossa |
| M2b `additionalBeforeInt` dell'Avenger | Vero | test sulle abilità contro il testo di `avenger.json`; mutazione rossa |
| M2c `focusPoints` al 5° | Vero | il test controlla tutti i 20 livelli; mutazione rossa |
| M2d bonus di competenza in `comune.json` | Vero | test su cinque valori noti; mutazione rossa |
| M2e `expectedPrerequisites` svuotato | Vero | elenco chiuso dei buchi noti nel test; mutazione rossa |
| B1 uncommon e rare nei conteggi | Vero | `interpretations` e documento, con i comuni (91, 83) e un test |
| B2 trucchetti contati due volte | Vero, anche Oracle e Psychic | una sola voce `cantrips` nelle 4 Dedizioni, con test |
| B3 situazioni mancanti | Vero | tre righe in `situations` (Ruffian, Avenger, Hunt Prey) |
| B4 CD di classe del Bardo | Vero | `interpretations` e documento |

## Correttivo Codex

49 rilievi di Codex sul commit `a2016d8c6`. Per ognuno: verdetto, fonte, cosa è cambiato. «PC» = Player Core .txt,
«desc.» = description completa del JSON in `src/data/pf2e/`.

| N. | Vero? | Fonte | Fatto |
|---|---|---|---|
| 1 PF cumulativi | Vero | `levels[].state.classHP` = 8×livello | formula su `base.hpPerLevel`, con test su un valore noto |
| 2 penalità di armatura | Vero | PC 20842-20866 | esclusi i tiri con tratto attacco e chi soddisfa la soglia di Forza |
| 3 penalità e minimo ai danni | Vero | PC 31226-31227, 31257-31272 | `- penalties` e minimo 1 prima delle difese |
| 4 Necromancer Dedication | Vero | `eldritch-trickster.json`; talenti Basic, Expert, Master Necromancer Spellcasting | Dedizione in elenco e voce completa; test derivato dai tre talenti, non dal tag |
| 5 Summoner senza incantesimi | Vero | desc. `summoner-dedication` | effetti dell'Eldritch Trickster |
| 6 Passo dello Scoundrel | Vero | desc. `scoundrel`, PC 12955-12962 | il Passo non dipende dalla riuscita |
| 7 critico del Ruffian | Vero | desc.; in `ruffian.json` i limiti di dado dalla regola `ItemAlteration`, «not unarmed» dal predicato di `CriticalSpecialization` | limiti di dado nella situazione |
| 8 Avenger e impreparato | Vero | desc. `avenger`, `sneak-attack` | serve anche il bersaglio impreparato |
| 9 doppia debilitazione | Vero | desc. `double-debilitation` | rimuoverne una le rimuove entrambe |
| 10 durate di Master Strike | Vero | desc. azione `master-strike`, PC 13155-13166 | fine del turno successivo e 4 round |
| 11 sanguinamento persistente | Vero | PC, AoN Feats 4967 (D9) | `3d6 persistent bleed damage` |
| 12 Hunt Prey | Vero | desc. azione `hunt-prey` | requisito di percepire o tracciare, durata fino ai preparativi |
| 13 incantesimi con accesso | Vero | PC 7729-7733 | «comuni o con accesso»; Magnum Opus resta sui comuni (lo dice la desc.) |
| 14 scambio nel repertorio | Vero | PC 7795-7803 | scelta facoltativa ai livelli 2-19 in cui si imparano incantesimi |
| 15 Counter Performance | Vero | desc. incantesimo `counter-performance` | modalità uguale all'innesco, alleati nell'area |
| 16 Wellspring Magic | Vero | desc. `wellspring-magic` | incontri non banali, altre situazioni, nessun effetto, limiti |
| 17 reazione di Twin Riposte | Vero | desc. `improved-twin-riposte-fighter` | inizio di ogni turno del personaggio |
| 18 Conoscenze dell'apparizione | Vero | desc. `animist-dedication` | fuori da `trainedSkills`, resta situazionale |
| 19 Improved Poison Weapon | Vero | desc. | due situazioni: 2d4 (veleno semplice), non sprecato (ogni veleno) |
| 20 Tactical Entry | Vero | desc. | conta solo il personaggio e i nemici |
| 21 Hidden Paragon | Vero | desc. | Hide: nascosto; Sneak: non individuato |
| 22 Sabotage | Vero | desc. | oggetto impugnato o trasportato |
| 23 Combat Reading | Vero | desc. | escluso il nemico occultato, nascosto o non individuato |
| 24 Misdirecting Composition | Vero | desc., Feybound .txt: «within reach of the target» | frase della fonte e interpretazione dichiarata |
| 25 Reverberate | Vero | desc. | il danno torna solo a una creatura |
| 26 Annotate Composition | Vero | desc. | inerte con 1 azione, poi i punti si recuperano |
| 27 riserva massima 3 | Vero | desc. `composition-spells` | `cap: 3` sui 12 delta, con test |
| 28 Deep Lore al 19° | Vero | desc.; rango 10° dal 19° | `countByLevel` 9 al 18°, 10 dal 19° |
| 29 Minor Magic | Vero | desc. | `activity` `cast-a-spell` |
| 30 Fane's Fourberie | Vero | desc. | scelta pugnali o dardi |
| 31 aggiustamento del grado | Vero | guasto provato sul test vecchio: verde | il test legge anche il valore |
| 32 specializzazione dai dati | Vero | idem | valori presi dalle regole dei due privilegi |
| 33 caratteristica e abilità del racket | Vero | idem | confronto nei due versi |
| 34 elenchi di muse e racket | Vero | idem | `choiceLists` uguali alle sottoclassi |
| 35 talento della musa | Vero | idem | nome, slug e `_id` della stessa voce |
| 36 archetipi ammessi ed esclusi | Vero | idem | due elenchi separati dai prerequisiti, motivo obbligatorio |
| 37 riferimenti | Vero | idem | `_id` obbligatorio; l'ID di classe vale solo in `class` |
| 38 `rankOverlay` | Vero | idem | vale l'ultima soglia |
| 39 situazioni | Vero | idem | elenco chiuso delle fonti per classe e livello di partenza |
| 40 Magnum Opus | Vero | idem | numero letto dalla desc. di `magnum-opus` |
| 41 incantesimo insegnato | Vero | idem | nome letto dalla desc. del talento |
| 42 incantesimi di focalizzazione di classe | Vero | idem | letti da `composition-spells` |
| 43 talenti dell'Avenger | Vero | idem | dai prerequisiti «Avenger Dedication»; gli aggiuntivi da War of Immortals 2654 |
| 44 stat e gradi | Vero | idem | elenco chiuso delle stat; grado 1 e abilità dalle regole |
| 45 slug e costo delle attività | Vero | idem | slug nel tipo giusto e costo dai dati |
| 46 scelte inutilizzabili | Vero | idem | opzioni non vuote, `count` positivo |
| 47 trucchetti contati due volte | Vero | idem | nessuna stat ripetuta, repertorio con `rank` ≥ 1 |
| 48 `maxSkillRank` | Vero | idem | esperto fino al 6°, maestro dal 7°, leggendario dal 15° |
| 49 termini | Vero | [GLOSSARIO-IT](../GLOSSARIO-IT.md) | Dedizione, Attacco Furtivo, incantesimo di focalizzazione |

**Conteggio: 49 veri, 0 falsi.** Restano due letture, scritte nelle `interpretations`: Misdirecting Composition (24) e i
conteggi già dichiarati.

### Test visti rossi (31-48)

Banco di prova nello scratchpad (copia di test, tabelle e dati; il repo non viene toccato), un guasto alla volta come lo
descrive Codex, anche quelli in `src/data/pf2e` (31 e 32), guastati nella copia.

- Test del commit `a2016d8c6`: tutti i guasti dei rilievi 31-46, 47 (delta doppio) e 48 restavano **verdi** (41/41); la voce
  legittima del 47 (trucchetti più un incantesimo di rango diverso) veniva invece respinta.
- Test nuovi: gli stessi guasti sono **tutti rossi**; la voce legittima del 47 passa. Base 55/55.
- Guasti provati: 28, con i rilievi 33, 34, 36, 37, 39, 44, 45, 46 e 47 divisi nei loro casi.

I rilievi 1-30 sono correzioni di testo e valori: hanno un test solo dove il dato lo permette (PF, scambio nel repertorio,
tetto 3, Deep Lore, costi, riferimenti).

## Da ricontrollare nel browser

Niente.

## Non verificato

- Contenuto delle 227 voci per talento (quella del Necromante l'ho scritta io nel correttivo): scritto da quattro subagenti (stessa regola: niente codice dell'app) dalla
  description del JSON; ho controllato a campione una quindicina di voci. Il test ne controlla copertura e forma, non il
  contenuto. L'atteso è quindi indipendente dall'app ma, per la maggior parte delle voci, non dai dati.
- Voci senza il manuale in .txt (APG, Core Rulebook, Adventure Path): solo dati Foundry.
- Slot del Bardo su AoN: confermata la struttura, non cella per cella (fonti: .txt p.97 e journal Foundry).
- Heartless Debilitations su AoN: la pagina dei talenti non era leggibile; vale il .txt di High Seas e il JSON.
- Eldritch Trickster: manca il .txt dell'Advanced Player's Guide; solo AoN e JSON.
- Wellspring Magic: letto dal JSON e dal .txt di Secrets of Magic (21468-21540), non da AoN; cosa succede allo slot di 10°
  non è chiaro.
- I campi elencati in «Cosa il test non copre» del documento.

## Decisioni richieste

- Talenti di classe disponibili: l'app deve offrire anche i legacy? Le tabelle riportano entrambi i conteggi.

## Possibili buchi dell'app o dei dati (da verificare col banco)

Trovati confrontando le fonti, senza guardare il codice: Nimble Strike senza il prerequisito Nimble Roll (D7), Multifarious
Muse limitato a 3 prese e a qualsiasi talento di 1° (D11), Scout's Warning con Stealth nell'innesco (D10), Bloody Debilitation
senza «persistente» (D9), +1 dell'Avenger Dedication solo sugli effetti divini (D13), `ChoiceSet` dell'Eldritch Trickster
senza il Necromante (D15).

## Advisor

Primo giro 3 consultazioni, correttivo Codex 2. I subagenti dei talenti non hanno avuto una loro seconda lettura (quello di
Bardo 10-20 e Dedizioni ha trovato l'advisor bloccato per limite di richieste).

Correttivo: prima delle correzioni ha fissato come decidere PF (cambiare l'operando, non il campo), Necromante derivato dai
tre talenti, frase di Misdirecting come interpretazione, scambio solo ai livelli 2-19, «comuni» che restano in Magnum Opus, e
il modo di provare 31 e 32 senza toccare `src/data/pf2e`. Prima della consegna ha trovato: riga di Create Thrall non
sostenuta dalla description (tolta: è l'incantesimo della classe), soggetto sbagliato nella `divergence` del Necromante,
righe del manuale errate per il minimo di 1 danno, sezioni del report ferme al primo giro, «dedica» al singolare.

1. Prima di fissare il formato: blocchi `gains` e `state` separati, grado derivato dal JSON nel test, `choices` con elenchi
   espliciti, verifiche da chiudere (Avenger, focus, Eldritch Trickster).
2. Prima di consegnare: scan degli archetipi di classe senza tratto (trovato Wellspring Magic per il Bardo), talenti legati
   a racket, muse e Avenger, chiave `interpretations`, report di consegna.
3. Dopo i talenti: incrocio delle voci «nessuna differenza» con le regole dei dati (nessun errore), lista dei tipi ammessi in
   `added`, verifica su AoN di Scout's Warning, Silence the Profane e Witch Dedication (tutte confermate), note sulle fonti e
   sul nome dei file.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: il test nuovo non è in `scripts/test-guardie.mjs` → aggiungerlo se deve girare a ogni PR (fuori area,
  non toccato).
- Trappola per chi scrive atteso: il livello di un privilegio è `items[].level` della classe, non `system.level` del file
  (Bardo: Fortitude Expertise 3 contro 9, Perception Mastery 7 contro 11, Weapon Specialization 7 contro 13).
