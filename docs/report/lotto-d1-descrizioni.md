# Lotto D1: descrizioni ancora in inglese con nome già tradotto

## Esito
Fatto (da consegnare con PR in bozza). Branch `claude/lotto-d1-descrizioni` da `origin/lavoro/migliorie-6` (c5f9a93e9). Coordinatore: `local_c238f055-0182-4e36-8c0b-f20fad1ce587`.

Conteggi, scansione di sola lettura sulle stesse regole del censimento (`docs/report/censimento-nomi-en.md`: nome IT diverso dall'inglese, description inglese presente, nessuna description IT):

| Categoria | Prima | Dopo |
|---|---|---|
| Privilegi di classe (`CLASS_FEATURE_DESCRIPTIONS_IT`) | 127 | 0 |
| Oggetti (`equipment.it.json`) | 89 (+3 falsi positivi, vedi sotto) | 0 |
| Azioni (`actions.it.json`) | 2 | 0 |

Le tre «Barriere di Luce Solida» (`hardlight-barrier`, `-greater`, `-major`) comparivano nella prima scansione perché `rawDescriptionIt` manca, ma sono scudi sintetici del loader (`HARDLIGHT_BARRIER_SHIELDS`) che hanno già `descriptionIt` italiana: non erano inglesi. Il traduttore aveva aggiunto 3 voci slug in `equipment.it.json` (dato morto, il loader non le legge): le ho tolte. La nuova guardia legge anche `descriptionIt`.

## File e comportamento
- **Privilegi di classe (127 voci)**: aggiunte in `src/data/classFeatureDescriptionsIt/<classe>.ts` (HTML e annotazioni Foundry identici all'inglese, solo testo ed etichette `{…}` tradotti, `ft` lasciato com'era e convertito a runtime). Per file: inventor 51, alchemist 8, kineticist 6, necromancer 6, psychic 6, magus 2, wizard 7, rogue 6, champion 4, summoner 2, animist/barbarian/cleric/fighter/gunslinger/investigator/ranger/sorcerer/thaumaturge/witch 1 ciascuno, `_comuni` 2, `_concesse` 17 (vocazioni mitiche e Ordini). Sono privilegi incorporati nelle card di altri privilegi (letti da `embedResolver`/`featurePlanChoices`).
- **Test dei privilegi** (`src/data/classFeatureDescriptionsIt.test.ts`): nuova lista chiusa `EMBEDDED_CLASS_FEATURE_NAMES` (nome → file) aggiunta agli attesi di `expectedNamesByFile`. Serve perché questi privilegi non stanno in `classes[].features`, quindi la regola «chiavi valide» li avrebbe respinti. Nessun test riscritto per avere verde: i controlli di parità (annotazioni, tag, numeri, parole inglesi, glossario, rapporto di lunghezza) si applicano alle nuove voci come alle vecchie.
- **Oggetti (89) e azioni (2)**: nuove voci in `descriptions` di `equipment.it.json` e `actions.it.json`, chiave = `_id` Foundry. Distanze direttamente in metri.
- **Guardia nuova** `src/data/i18n/descrizioniInglesiConNomeIt.test.ts`: tre scansioni (privilegi, oggetti, azioni) con liste chiuse `ANCORA_IN_INGLESE_*`, oggi vuote, che possono solo restringersi. Aggiunta a `GUARDIE_MAIN` in `scripts/test-guardie.mjs`.
- Eccezione dichiarata: `THAUMATURGE_TEST_EXCEPTIONS['Censer Implement']` con `length: true` (l'inglese è solo un `@Embed`, rapporto di lunghezza 0/0; la stringa italiana è identica).
- Documenti: riga in `docs/lezioni/test-tipi-lint.md`, due righe in `src/data/classFeatureDescriptionsIt/README.md`.

**Chi legge davvero queste voci (verificato sui dati)**: `embedResolver.italianHtml` risolve per nome gli `@Embed`/`@UUID` dentro le description dei privilegi. Dei 127 nomi, **67 sono linkati via `@UUID` da altri privilegi** (raggiungibili), **60 non hanno un lettore nei dati dei privilegi** (Advanced Alchemy, Air/Earth/Fire/Metal/Water/Wood Gate, Armor/Construct/Light Mortar Innovation, Bomber/Chirurgeon/Mutagenist/Toxicologist, Perpetual *, Battle Creed, Blessed *, le 10 Vocazioni mitiche, i 7 Ordini, le scuole del mago, Runelord, Seneschal, i due Eidolon, Censer Implement, Vindicator, Warrior of Legend, Way of the Spellshot, Wellspring/Elemental Magic, ecc.). Per questi ultimi la traduzione è pronta ma oggi può non comparire in nessuna schermata (le scelte del pianificatore usano per lo più `classSpecializationDescriptionsIt.ts`): coperti dal conteggio del censimento, ma il valore per il giocatore dipende da dove l'app li mostra. Segnalato al coordinatore.

Altri lettori controllati: `embedResolver.italianHtml` (`getClassFeatureDescriptionIt` per nome), `levelSections.ts` righe 700/715, `featurePlanChoices.ts` riga 60, `kineticistPlanChoices.ts` (Gate's Threshold, voce già esistente non toccata), loader `applyItalian` per oggetti e azioni (`rawDescriptionIt`/`descriptionIt`).

## Come sono state tradotte
Quattro traduttori subagente (sonnet) con lo stesso brief (regole del README della cartella, glossario, nomi italiani esistenti, niente nomi nuovi), ciascuno su file distinti; la mia revisione: scansione «dopo» a 0, confronto automatico oggetti/azioni contro l'inglese (annotazioni, conteggio dei tag, numeri, parole-spia inglesi, `ft`, rapporto di lunghezza: 0 problemi), lettura a campione.

## Comandi eseguiti
- `npx vitest run src/data/classFeatureDescriptionsIt.test.ts src/data/i18n/descrizioniInglesiConNomeIt.test.ts` (+ scansione temporanea poi rimossa): 664 passati, 1 saltato.
- Dai traduttori: test mirati dei loro file; `nomiOggettiInDescrizione`, `nomiDuplicati`, `unitaCubicheIt`, `glossarioVietati`, `scansioneIt`, `scansioneArticoliIt`: verdi.
- `npm run test:guardie`: esito VERDE, circa 100 s (config principale 45 file / 3217 passati, 11 saltati; audit 9 file / 78 passati; isolata 1 file / 2 passati). Lanciato con il controllo processi a 0.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file del lotto>"` (senza `--audit`): VERDE (area, residui, sezioni del report, i18n, `tsc -b` 0 errori, eslint 0 problemi su 24 file, fixture QA, test dei file cambiati).

## Checklist
1. Test rosso prima del fix: parziale, vedi la sezione dedicata (scansione con la stessa logica, non l'esecuzione della guardia sul dato di partenza).
2. Stringhe in entrambe le lingue: n.a. (solo testi italiani di contenuto, nessuna chiave UI).
3. Nomi inglesi nell'interfaccia italiana: i nomi senza resa sono in elenco sotto; unità in metri.
4. Slug e `_id`: oggetti per `_id` Foundry; privilegi per nome EN; le tre Barriere sono slug del loader, non toccate.
5. Livello: n.a. (solo testo).
6. Pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: n.a. (stesso testo, nessun componente toccato); schermate in «Da ricontrollare».
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: conteggi da scansione, non dal piano.
11. Regola dal manuale: n.a. (traduzione fedele della description Foundry, nessuna regola cambiata).
12. Advisor: vedi sezione.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: lanciati i test dei privilegi e le guardie di traduzione; `test:guardie` per il resto.
15. Tutte le strade dello stesso dato: lettori seguiti elencati sopra.
16. Collisioni e doppioni: nessuna chiave in due file con testo diverso (test intero verde); id degli oggetti senza duplicati.

## Test visti rossi prima del fix
- `src/data/i18n/descrizioniInglesiConNomeIt.test.ts` › «privilegi di classe: ogni nome tradotto ha la descrizione italiana» e «risultato finale: un privilegio incorporato (@Embed)…»: visti rossi togliendo temporaneamente la chiave `'Tangle Line'` da `inventor.ts` (`expected [ 'Tangle Line' ] to deeply equal []`), poi chiave ripristinata e test verdi.
- La guardia non è stata eseguita sul dato di partenza (127/89/2 voci mancanti): per il «prima» c'è la scansione di sola lettura con la stessa logica (127 privilegi, 92 oggetti di cui 3 falsi positivi, 2 azioni; a zero dopo). La copertura di `classFeatureDescriptionsIt.test.ts` con `EMBEDDED_CLASS_FEATURE_NAMES` non poteva che essere rossa finché le voci mancavano: i traduttori l'hanno vista scendere file per file.

## Nomi senza resa (restano in inglese: l'altra sessione prepara le proposte)
- Privilegi: «Elemental Cycle», «Inner Sea Elementalism» (Elementalista); «Vindication» in «Vantaggio Vindication» (Vindication Edge); animist: «Cosmic Notary», «Burning pen», «Exacting language», «Whisperwood»; cleric Battle Creed: Initial/Lesser/Moderate/Greater/Major/True/Final Creed (link `@UUID` senza etichetta, come nell'inglese); «Wellspring Surges» (link senza etichetta); «Mindshift» (tratto); «Terrain Expertise (forest)».
- Oggetti: «Earthfall», «Crux di Nex», «Tang Mai», «Tian Xia», «Azlant», «Acavna», «Sarnax», «hryngar», «sceaduinar», «cytillesh», «tandem» (tratto). Dopo la revisione ho riportato in inglese tre rese inventate dal traduttore: epiteto di Irez «Lady of Inscribed Wonder», «in Sarnax's Tomb», «rune Petran» (aggettivo proprio).
- Inventor: il testo inglese cita «Advanced Companion»; l'ho reso «Compagno Costrutto Avanzato», resa esistente di «Advanced Construct Companion» (`feats.it.json`), non un nome nuovo.
- Altri nomi ripresi da testi italiani già nel repo (`classSpecializationDescriptionsIt.ts`) e non da `names`: «Schegge Contenute», «Schegge Potenziate», «A Molla», «Camera Sbiancante», «Spaccaterra», «Esplosione Ristretta», «Esplosione di Precisione» (Mortaio Leggero); etichette generiche «di superficie»/«più profondo» (Psichico). Nomi di attivazione degli oggetti (es. «Supplicare la Folla») tradotti come fanno le voci esistenti: da confermare insieme alle proposte dei nomi.

## Incoerenze già nei dati (segnalate, non risolte)
- «Ricarica del Frombolieri» (glossario, usato) contro «ricarica del pistolero» nella voce esistente `Gunslinger's Way`.
- «Inghiottire Fluente» (`translations.ts`, usato) contro «Inglobare Fluente» (`eidolonTemplates.ts`, `classSpecializationDescriptionsIt.ts`).
- «Semplicità Letale» (`cleric.ts`) contro «Semplicità Mortale» (`translations.ts`).
- Inventor: «Ingranaggi Meravigliosi»/«Prodigiosi», «Dimensioni Maggiorate»/«Taglia Aumentata», «Armatura Potenziata»/«Tuta Potenziata», «Tuta dell'Inganno»/«Tuta da Sotterfugio» tra `classFeatureNamesIt.ts` e `classSpecializationDescriptionsIt.ts`.
- Cineticista: «Colpo critico» (`it.ts`) contro «Getto Critico» (descrizioni); «Intimidire»/«Intimidazione»; «Scoperta di Campo»/«Scoperta sul Campo».
- Oggetti: Wayfinder «trovastrada»/«cercatore»; flat check «prova secca»/«prova semplice»; «Alta qualità»/«Qualità superiore».
- `wizardSchoolDescriptionsIt.ts` riga 20: l'introduzione di «School of Corentyn Armada» è quella di «School of Shadow Veils» (fuori elenco, non toccata).

## Da ricontrollare nel browser (1440 e 375 px)
- Scheda inventore, card del pianificatore (armatura/arma/costrutto): liste puntate, etichette dei link, `@Check` puro CD 13 di Fortificazione Perfetta cliccabile, `@Template` del Mortaio Leggero (cono 20, esplosione 10).
- Pianificatore con barbaro (Bloodrager), chierico (Battle Creed: tabella dei credo), evocatore (Eidolon Aberrante/Melma).
- Alchimista/cineticista/necromante/psichico/magus/mago al 1° livello: tabelle dei gate del cineticista (riga vuota in Aria e Acqua), distanze in metri, nomi italiani degli incantesimi nelle scuole.
- Oggetti: una Pietra dell'Eone (Mezzaluna), Scheggia di Vetro del Trono (tabella a quattro colonne); azione Interdizione del Protettore in Sfoglia.

## Non verificato
Nessun browser aperto (QA a carico del coordinatore). `audit:effects`, suite completa, build e `check:delegato --audit` non lanciati (regola CI). La correttezza delle regole nelle traduzioni è quella dell'inglese Foundry (fedeltà, non rilettura sui manuali): i testi non cambiano numeri né regole, e i numeri sono confrontati dai test.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — `-t "file:<classe>$"` non trova nulla e `-t "file:<classe>"` salta il controllo delle chiavi doppie tra file; i privilegi incorporati vanno in `EMBEDDED_CLASS_FEATURE_NAMES`.
- Candidato strumento: un controllo che confronti le etichette ricorrenti (grassetti, nomi di privilegi, nomi di modifiche) tra `classFeatureDescriptionsIt/*` e `classSpecializationDescriptionsIt.ts` vedrebbe le incoerenze elencate sopra (trovate a mano solo alla fine).
- Candidato strumento: la scansione «nome IT ma description EN» per oggetti dovrebbe leggere `descriptionIt` oltre a `rawDescriptionIt` (le Barriere di Luce Solida del loader non passano da `applyItalian`): fatto nella guardia nuova; il censimento di partenza non lo faceva ma il conteggio dei 89 lo escludeva già.

## Advisor
Due consultazioni. (1) Prima della delega: nessuna (approccio dettato dal brief, ho deciso io il raggruppamento per file e la lista `EMBEDDED_CLASS_FEATURE_NAMES`). (2) Prima di dichiarare finito, con il lavoro già committato: ha fatto togliere le tre rese inventate (Irez, Sarnax, rune petrane), ha chiesto il confronto numerico per valore sugli oggetti (rifatto: tutti i numeri coincidono con i piedi convertiti in metri, unica differenza il formato «10.000»), il test rosso della guardia (fatto), il controllo della base spostata (nessuna sovrapposizione: la base è avanzata solo in `docs/HANDOFF.md` e `docs/report/lotto-n1-proposte.md`) e la verifica dei lettori (sezione sopra).
Avviso per il merge: la guardia ha liste vuote, quindi diventa rossa per ogni nome che il lotto N1 (proposte dei nomi) renderà italiano senza che la description sia tradotta; in quel caso la voce va tradotta nello stesso lotto; per decisione del coordinatore le liste si possono allungare SOLO con il motivo «nome lotto N2, descrizione da tradurre», altrimenti possono solo accorciarsi.

## Correzioni dopo la revisione di #283
- Commento della guardia riscritto con la regola del coordinatore (liste solo accorciabili, unica eccezione «nome lotto N2, descrizione da tradurre»).
- Termini: «ricarica del pistolero» (Way of the Spellshot, anche l'etichetta in grassetto); «il metallo celeste che annulla la magia» al posto di «lo skymetal…» (Antimagic Plating e la voce Armor Innovation, 2 occorrenze; poi, su richiesta, anche «sette metalli celesti», «quei metalli celesti» e «tutti e sette i metalli celesti» al posto di «skymetal» in `inventor.ts`: nessun «skymetal» residuo in `classFeatureDescriptionsIt/`; il testo era in Impossible Alloy e nella voce già esistente Revolutionary Innovation, non in Weapon Innovation/Manifold Alloy); «armi in asta marziali» e «un'arma in asta» (Runelord); «da parte dell'Artiglio Divino» (Order of the Godclaw).
- Gradi di successo con la maiuscola nelle etichette: «Successo Critico»/«Fallimento Critico» in Wellspring Magic, Radiant Tome, Heart of Sarnax, Literate Lemur, Book of Endless Walls, Daybreak Ammunition (`DEGREE_LABEL_RE` è sensibile alle maiuscole).
- Gesta/impresa: gestita dal coordinatore.
- Rossi dei controlli completi: (1) `effectNamesIt.residui.test.ts` (3 nomi di effetto inglesi nelle descrizioni nuove) → aggiunti a `EFFECT_NAME_IT_OVERRIDES` in `effectNamesIt.ts`: «Aeon Stone Resonance (Vital Amplification)» = «Pietra dell'Eone (Amplificazione Vitale)», «Aeon Stone Resonance (Black Disc)» = «Pietra dell'Eone (Disco Nero)» (stessi nomi delle pietre), «Devil's Work» = «Opera del Diavolo» (**termine nuovo**: è il nome di attivazione già tradotto dal traduttore in Abilità Empia; da confermare con le proposte dei nomi). Tetto non toccato (ora 1: Azarim). (2) `persistentiItResidui.test.ts`: «1 danno da vuoto persistente» in Aeon Stone (Black Disc) → «1 danno persistente da vuoto»; scansione di tutte le voci nuove (oggetti, azioni, privilegi) con la stessa regex: nessun'altra occorrenza.
- Checklist riga 14 (lezione): oltre a `test:guardie` ho lanciato tutti i `*.test.ts(x)` che leggono `*.it.json` o le description del loader (36 file, 949 test verdi, esclusi i test isolati).
