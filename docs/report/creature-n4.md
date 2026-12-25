# Creature N4: frammenti inglesi nelle righe composte (tranche 1)

## Esito

**Fatto.** Branch `claude/creature-n4` (da `lavoro/migliorie-6`, `72bfef5d3`), commit `cd9828fb9` (nomi già tradotti) e `08a992c91` (tabelle approvate, collegamenti, test). PR in bozza verso `lavoro/migliorie-6` (link nel messaggio al coordinatore).

Sulla tranche 1 (1.191 creature: 388 animali di Evoca Animale + Monster Core 1 e 2) i pezzi inglesi distinti delle righe composte passano da **487 a 7**, tutti in una lista chiusa con il motivo (`monsterRowsItScan.test.ts`):
- 3 aspettano i nomi di creatura di N3: `mix couatl venom`, `azure worm venom`, `pit fiend venom`;
- 2 sono nomi lasciati in originale dalla tabella C approvata: `mortasheen`, `cacodaemonia`;
- 2 sono resti dei dati: `Will:` vuoto, `Muan cant speak any language`.

Storia del conteggio: 6 alla prima consegna; 4 dopo l'approvazione di plantsense e soulsense; 7 dopo la revisione della #461 (sotto).

### Correzioni dalla revisione della #461 (2026-12-03)

- **Media, divisione su «più»**: la scansione divideva i pezzi con `\bpiù\b` senza flag `u`, e `\b` vede solo l'ASCII: «più» non divideva mai il danno italiano, quindi un effetto inglese dopo «plus» restava invisibile se non c'era una virgola. Ora `SPLIT` usa `(?<!\p{L})(?:plus|più)(?!\p{L})` con il flag `u`. Un test nuovo prova che «più» divide e che «piùma»/«surplus» no; la vecchia regex sbaglia entrambi i casi (provato con `node -e`). La scansione ha trovato 4 residui nascosti: `azure worm venom` e `pit fiend venom` (Azure Worm e Pit Fiend non hanno ancora un nome italiano, come Mix Couatl), `mortasheen` e `cacodaemonia` (in originale per la tabella C). Nessun termine nuovo: tutti e 4 vanno nella lista chiusa con il motivo.
- **Bassa, «Phistophilus Only»**: N2 lascia Phistophilus in originale (`creatures-original.json`), quindi la regola «solo <creatura>» non scattava mai. Ora un nome lasciato in originale conta come noto: «solo Phistophilus». La voce è uscita dalla lista chiusa, con un caso in `monsterRowsIt.test.ts`.
- Prima delle correzioni ho unito nel branch il ref locale `lavoro/migliorie-6` (con la #460 di N2), senza conflitti.

Approvazioni (riferite dal coordinatore, 2026-12-03): tabelle B in blocco e C una per una dall'utente, con **Sinspawn = «Progenie del Peccato»** (non «Generati dal Peccato»). Dal coordinatore: effetti dei Colpi con il nome già tradotto anche su un'altra creatura, e i 4 file fuori dal brief.

## File e comportamento

| File | Cosa |
|---|---|
| `src/utils/monsterRowsIt.ts` (nuovo) | `knownNameIt`: nome già tradotto cercato senza maiuscole, apostrofi e trattini. L'ordine è: capacità della stessa creatura, poi `abilityNameIt` (con le sue regole per famiglie), incantesimi, azioni, oggetti. Contiene le tabelle B e C e le funzioni `monsterAcNoteIt`, `monsterHpNoteIt`, `monsterSpellNoteIt`. |
| `src/utils/monsterTextIt.ts` | Agganci nelle funzioni esistenti; nuovo parametro facoltativo `abilities` (le capacità della creatura). <br>• Sensi: nomi, ordine dei dettagli «(imprecise) 30 feet», bonus «(+N to …)», «within their entire bound …». <br>• Velocità: dettagli tra parentesi e velocità con nome («Air Walk»). <br>• Difese: «X effects», materiali, capacità, tratti, tabella B4. <br>• TS: tradizioni, senza tipo di bonus, «to Will vs.», tabella B7, tutto o niente per parte. <br>• Linguaggi: «telepathy» minuscola, incantesimi, tabella B8. <br>• Abilità: azioni già tradotte, tabella B1, due bonus nella stessa parentesi, Conoscenze con la parentesi. <br>• Colpi: nome globale, suffisso della capacità della creatura («vampire nosferatu drink blood»), «off-Guard for 1 round», tabella C3. |
| `src/components/desktop/GMMonsterStatBlock.tsx` | Passa `monster.actions` a sensi, velocità, linguaggi, difese e TS. La nota della CA e quella dei PF (dopo `tidyStatNote`) passano per le funzioni nuove: prima erano testo grezzo. Passa la resa della nota a `describeSpellcasting`. Solo in italiano (`shown`). |
| `src/utils/monsterDisplay.ts` | `describeSpellcasting` ha un quarto argomento facoltativo, `spellNote`: la resa della nota dell'incantesimo. Di predefinito la nota resta com'è, così il modulo non importa i dizionari. |
| `src/data/translations.ts` | `loreSubtypeTranslations`: le 33 Conoscenze della tabella C1. |
| `scripts/test-guardie.mjs` | Aggiunta la scansione `monsterRowsItScan.test.ts`. |
| `docs/GLOSSARIO-IT.md` | Riga 303: effetti dei Colpi con il nome globale. In fondo una voce nuova con i termini approvati. |
| `docs/MAPPA-APP.md` | Riga «Resa italiana di una creatura»: i lettori nuovi. |
| Test | `monsterRowsIt.test.ts` (nuovo, 11 casi di pattern); `monsterRowsItScan.test.ts` (nuovo, cricchetto); `GMMonsterStatBlock.resaItaliana.dom.test.tsx` (3 test nuovi sullo statblock disegnato, 1 aggiornato); `monsterTextIt.test.ts` (2 aggiornati); `creatureN1.test.ts` (1 aggiornato). |

Altri lettori controllati:
- `localizeMonsterForDisplay` (fonte di `monster.actions` con `nameIt`);
- `changeValue` dello statblock: le abilità dei ritocchi passano già da `monsterSkillsTextIt`;
- `describeSpellcasting` ha un solo chiamante (lo statblock);
- le funzioni sono usate a schermo solo in italiano: i dati salvati restano inglesi, e `parseAttackEffects`, `parseMonsterSkills`, tiri e sessione leggono l'inglese come prima.

### Decisione sui test di L0a (motivo)

Tre test fissavano che un effetto o un dettaglio restasse inglese se il nome non era una capacità della stessa creatura: `ghoul fever`, `stunning shock` senza capacità, `(earth glide)`. Il piano (§ 2) dice di risolverli con `abilityNameIt`, e il coordinatore l'ha confermato: un nome uguale indica la stessa capacità. Le asserzioni ora chiedono il nome italiano. In ognuno dei tre test un caso con un nome sconosciuto (`zzz …`) controlla che la voce resti per intero, mai a metà. Il test di N1 su «(+11 in forests)» passa a «(+11 nelle foreste)» (tabella B1), con lo stesso controllo sul nome sconosciuto.

## Comandi eseguiti (con risultato)

- Misura (script di sola lettura con `vite-node`, nello scratchpad): 487 residui prima, 29 dopo con lo script (di cui ≈ 23 nomi di lingue uguali in italiano). Con il cricchetto, che esclude quei nomi: 6.
- Area: `npx vitest run` con `maxForks=2` su 35 file di test che leggono le funzioni toccate (statblock, archivio, mostri del GM, evocazioni, N1, D1, Shade, nomi delle Conoscenze, `importCycles`, `qaFixtures`, `localizedEntityTextScan`, `spellDamageLocalizeScan`…). Esito: 2.733 verdi, 1 rosso (`creatureN1`, aggiornato e poi verde).
- `npx eslint` sui 9 file toccati: 0 errori, 1 avviso preesistente (`react-refresh` su `GMMonsterStatBlock.tsx:185`).
- test:guardie: **tutto verde in 179 s** (principale 64 file / 4.277 test, audit 12 file, isolati 1 file), lanciato con il PC libero da 3 minuti (dopo l'audit del coordinatore; N2 aveva già aperto la PR #460).
- `npx tsc -b`: 0 errori.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<i 14 file>"` (senza `--audit`): verde. Gli AVV «style={{ nuovo» in `GMMonsterStatBlock.tsx` sono righe con `style` già presenti, toccate solo per passare `monster.actions`.

## Checklist

1. Test rosso prima del fix: **no**. I test sono nati insieme al codice (vedi la sezione sotto). La prova del rosso viene dalla misura sulla base (487 residui) e dai 3 test di L0a e da quello di N1, rossi sul nuovo comportamento.
2. Stringhe in entrambe le lingue: **sì**. In inglese le righe restano quelle dei dati: test «in inglese le stesse righe restano quelle dei dati». Nessuna chiave nuova in `en.ts`/`it.ts`.
3. Nomi inglesi nell'interfaccia italiana: **sì**. È lo scopo del lavoro, con il cricchetto a lista chiusa; le distanze restano in metri.
4. Slug e `_id`: **n.a.** (nessun registro di talenti o oggetti).
5. Livello: **n.a.**
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati non salvati: **sì**. La resa è solo a schermo e il mostro salvato resta inglese (test esistenti di L0a, verdi).
8. Desktop e mobile: **sì**. Lo statblock è lo stesso componente nelle due larghezze. Le schermate sono in «Da ricontrollare nel browser».
9. Doppia applicazione: **sì**. Ogni funzione traduce una volta; le distanze le converte solo `distances` dello statblock, come prima.
10. Il report dice quello che fa il codice: **sì**. Conteggi dalla scansione e dai test.
11. Regola dal manuale: **n.a.** (traduzioni, nessuna regola di gioco).
12. Advisor: **sì** (sezione Advisor).
13. Estensione ad altri oggetti: **n.a.**
14. Test di tutta l'area: **sì**. Grep dei lettori: 35 file lanciati; aggiornati 4 test che fissavano il vecchio comportamento, con il motivo scritto sopra.
15. Tutte le strade dello stesso dato: **sì**. Lettori seguiti: statblock (sensi, linguaggi, abilità e ritocchi, CA, PF, velocità, TS, difese, Colpi, incantesimi), `SummonCard` e anteprima (stesso statblock), Archivio, mostri del GM. Il tiro delle abilità usa `monsterSkillNameIt`, che ora rende anche le Conoscenze con la parentesi.
16. Collisioni e doppioni: **sì**. Nessuna chiave nuova di testi creatura, nessun nome duplicato nelle tabelle (controllo sulle chiavi di `loreSubtypeTranslations`).

## Test visti rossi prima del fix

- `monsterTextIt.test.ts` › «swim/climb/fly/burrow…» e «spingere con distanza…», `GMMonsterStatBlock.resaItaliana.dom.test.tsx` › «l'effetto di un Colpo…», `creatureN1.test.ts` › «diventa a Scalare o Nuotare…»: rossi sul codice nuovo con le asserzioni vecchie, poi aggiornati alla decisione.
- `monsterRowsIt.test.ts`, `monsterRowsItScan.test.ts` e i 3 test nuovi dello statblock: **nati insieme al codice**, mai visti rossi. Sulla base fallirebbero: la scansione per i 487 residui misurati; lo statblock perché `acNote` e `hpNote` erano testo grezzo (righe 783-784 della base).

## Da ricontrollare nel browser

Personaggio: nessuno (Archivio creature del GM, lingua italiana). Passi: Mostri del GM → Archivio → cerca la creatura → apri la scheda.
- **Animated Armor** (Monster Core): riga CA «(13 quando è rotto); armatura del costrutto», a 1440 e 375.
- **Wolf Pack**: riga PF «(4 segmenti); Soglie 60 (3 segmenti), 30 (2 segmenti)».
- **Balisse**: tra gli incantesimi, la nota «(solo su sé stesso)».
- **Spider Swarm**: Percezione «(scurovisione; percezione della ragnatela)».
- **Crawling Hand**: Linguaggi «Comune ((non può parlare alcuna lingua))».
- **Crocodile**: Abilità «Furtività +7 (+11 in acqua)».
- **Diabolic Dragon (Adult)**: nota dei TS «+2 di stato a tutti i tiri salvezza contro la magia divina».
- Stessa creatura con la lingua inglese: tutte le righe come nei dati.

## Non verificato

- Nessun browser (non autorizzato dal brief): la resa a schermo è provata solo dal test DOM dello statblock.
- Creature fuori dalla tranche 1: le stesse regole valgono per tutto il bestiario, ma il cricchetto copre solo la tranche 1.
- `testoIt.audit` (audit, non lanciato in locale): può vedere meno inglese nelle schede che esplora. È atteso, ma l'esito esatto lo dà il giro del coordinatore.
- Note dei TS con dati rovinati («Will: ; …»): resta il resto vuoto `Will:`.

## Decisioni richieste

1. ~~Due termini nuovi~~ **Chiusa (2026-12-03)**: l'utente ha approvato Green Man **Plantsense** = «senso delle piante» e Ravener / Ravener Husk **Soulsense** = «senso delle anime» («Sì, tutti e due»). Le due voci sono in `SENSE_NAMES_IT` e in glossario, le due righe sono uscite da `KNOWN_RESIDUE`: i residui della tranche 1 scendono a **4** (poi 7 con la correzione di «più», vedi «Esito»).

## Advisor

Una consultazione, prima di scrivere codice. Ha cambiato quattro cose:
- la ricerca dei nomi senza maiuscole, con prima le capacità della stessa creatura e una categoria di fonti per campo;
- riusare `saveKinds` e `regenerationBreakers` invece di creare tabelle parallele;
- un solo stop per i termini, con due tabelle (esistenti / nuovi), e la richiesta dei file fuori dal brief nello stesso messaggio;
- una scansione pezzo per pezzo a lista chiusa invece di una ricerca di parole inglesi (le parole «in», «no», «a» sono anche italiane).

## Candidato strumento

- L'estrazione dei frammenti delle righe composte l'ho rifatta a mano con `vite-node` (come la misura del piano) per ogni giro di verifica → la scansione `monsterRowsItScan` ora la fa per la tranche 1. Allargarla a tutto il bestiario (oggi circa 6.100 creature) quando partono le tranche successive.

## Lezione nuova / Candidato hook

- Candidato hook: `cd <cartella> && cmd` in Bash ha spostato la cartella di lavoro anche per le chiamate dopo (già nella lista breve, W6) → usare percorsi assoluti.
