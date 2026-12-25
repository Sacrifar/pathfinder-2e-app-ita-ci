# 3E: «testo misto» (T21)

## Esito

Fatto, su `claude/fix-3e-testo-misto` (base `9f5c11bfb`). Delle 51 righe T21 ne restano **3 in triage** (EffectLibraryPicker). La tabella della fase 1 qui sotto è quella mandata al coordinatore; l'esito finale è questo:

| Righe (# della tabella) | Prima → dopo |
|---|---|
| 1, 2, 5-13, 19, 21-24, 26-40, 43-48 | corrette, riga tolta |
| 4, 17, 18, 20, 41, 42, 50, 51 | corrette con i nomi approvati, riga tolta |
| 3 (Gold Falls), 25 (Chelish) | volute: eccezione, riga tolta |
| 49 `inglese|Fist` | 2/2 casi → 1/1 (resta il caso di `GMMonsterStatBlock`, T22) |
| 14, 15, 16 | **restano** (triage) |

`testoIt.known.ts`: 83 → 36 righe (3 di T21, `Fist`, 32 di T22). Nessun `TESTO_IT_WRITE`; totali nei commenti non toccati.

**Triage EffectLibraryPicker.** Non ho trovato una descrizione italiana dell'effetto: quella della libreria è la description inglese dell'oggetto-effetto, e la finestra la mostra apposta con `lang="en"` sotto «Testo originale (inglese)» (`effects.originalText`). La description dell'incantesimo è un altro testo. `testoIt.eccezioni.ts` ha già il caso `effetto-testo-originale` per lo stesso elemento, ma solo per la regola `glossario`: estenderlo a `inglese` le dichiarerebbe volute. Non l'ho fatto: lo decide il coordinatore.

### Nomi applicati (aggiunti al glossario)

Guardia Portuale a tempo parziale, Maestro Grigio, Avvistatore delle Terre Selvagge, Medicina da Battaglia Paragon (con eccezione in `FRASI`), Calma Occulta, Roccaforte di Belkzen.

### Soglia del campione di `testoIt.audit.test.ts`: 41 → 18

Righe viste dal campione: **42 prima → 19 dopo** (conteggio sulle righe con casi nel campione > 0, `git show HEAD:src/audit/testoIt.known.ts` contro il file nuovo). La differenza di 23 è fatta tutta di righe T21 tolte da questo lotto (21 corrette, 2 volute):

| Componente | Righe |
|---|---|
| BondConservationNotice | 1 |
| BrowsePage | 4 (di cui Gold Falls, voluta) |
| ChunkBoundary | 1 |
| CustomPackModal | 1 |
| EquipmentBrowser | 1 |
| Field | 1 (Chelish, voluta) |
| GlobalDiceDisplay | 3 |
| ItemActivationsSection | 2 |
| LanguagePickerModal | 1 |
| OptionalModifierTicks | 1 |
| SituationalEffectsPanel | 2 |
| WeaponOptionsModal | 5 |
| **Totale** | **23** |

Soglia `toBeGreaterThan(18)`: margine 1, come 2K e 2L.

## Aggiornamento dopo la revisione (decisione del coordinatore)

- **EffectLibraryPicker: voluto.** Il caso `effetto-testo-originale` ora copre `glossario` e `inglese`, con lo stesso componente e selettore; `testoItLib.audit.test.ts` prova che resta stretto (altro elemento, altro componente, senza `lang`, fuori dal riquadro). Le 3 righe (#14-16) sono tolte: **di T21 non resta nessuna riga**; `testoIt.known.ts` ha 33 righe (`Fist` e 32 di T22). Campione e soglia invariati (le 3 righe avevano 0 casi nel campione). Questo supera «triage» e «Decisioni richieste» più sotto.
- «Terre Desolate» → «Terre desolate» in `feats.it.json` e `equipment.it.json`. La seconda è «Terre desolate del Mana» (Mana Wastes), che in un altro testo dell'app è «Terre Magiche Devastate»: ho cambiato solo la maiuscola (superato dalla sezione sotto).

## Mana Wastes → «Distese del Mana» (scelta dell'utente, 2026-12-01)

Aggiunta al glossario. Ogni riga è stata confrontata con la description inglese della stessa voce (nome o `_id`): tutte parlano di Mana Wastes. Percorsi sotto `src/data/i18n/`.

| File:riga | Prima → dopo |
|---|---|
| `backgrounds.it.json:233` | «Profugo delle Mana Wastes» → «Profugo delle Distese del Mana» |
| `backgrounds.it.json:489` | «affrontare le Mana Wastes» → «affrontare le Distese del Mana» |
| `backgrounds.it.json:500` | «nelle Mana Wastes» → «nelle Distese del Mana» |
| `backgrounds.it.json:570` | «nelle Terre Magiche Devastate» → «nelle Distese del Mana» |
| `backgrounds.it.json:920` | «Nelle Terre della Magia Deformata è quasi…» → «Nelle Distese del Mana, deformate dalla magia, è quasi…» (inglese: «magic-warped Mana Wastes») |
| `backgrounds.it.json:934` | «delle Terre della Magia Deformata» → «delle Distese del Mana» |
| `equipment-combat.it.json:143` | «delle Terre del Mana» → «delle Distese del Mana» |
| `equipment-combat.it.json:188` | «le Terre del Mana» → «le Distese del Mana» |
| `equipment-combat.it.json:1084` | «delle Terre del Mana Devastato» → «delle Distese del Mana» |
| `equipment.it.json:8331` | «nelle Terre della Mana Perduta» → «nelle Distese del Mana» |
| `equipment.it.json:8368` | «delle Terre della Mana Perduta» → «delle Distese del Mana» |
| `equipment.it.json:8659` | «delle Terre desolate del Mana» → «delle Distese del Mana» |
| `equipment.it.json:9123` | «nelle Terre Prive di Mana» → «nelle Distese del Mana» |
| `equipment.it.json:9204` (2 punti) | «Terre del Mana Devastato» → «Distese del Mana» |
| `feats.it.json:6556`, `:6702`, `:8401` | «dai Deserti del Mana» → «dalle Distese del Mana» |
| `feats.it.json:9843` | «delle Terre Sterili del Mana» → «delle Distese del Mana» |

Erano già corretti: `translations.ts:4142` (Conoscenza), `heritageDescriptionsItParts/part2.ts:34`, `equipment.it.json:7554`. Le righe 920 e 934 non contenevano «Mana»: le ha trovate il confronto con l'inglese. Ricerca finale: nessun'altra resa in `src/data/i18n`, `heritageDescriptionsItParts` e `src/i18n` (resta solo la chiave inglese della riga 233).

Su questo stato: `testoIt` completo e `testoItLib` verdi (78 prove, 1 saltata), `lint` 0 errori e 62 avvisi. `test:guardie`, `audit:effects` completo e `check:delegato` non sono stati rilanciati dopo il commit `f1e403034` e dopo questo.

## File e comportamento

- **Stringhe a mano:** `WizardThesisPanels`, `GlobalDiceDisplay` (chiave `dice.loading3d`), `PsychicModal`, `it.ts` (Truffatore Magico, «(override)» tolto, Maelstrom Resurgente, Compagni), `weaponRunes`/`weaponMaterials` («bersaglio» in tutte le voci, anche quelle non segnate dall'audit).
- **Nomi non localizzati:** `FeatsPanel` (Dedizione mancante), `ResourcesPanel` (Prosciugare l'Oggetto Legato, solo a schermo: il nome salvato non cambia), `ItemActivationsSection` (i componenti «command» e «interact»), `fistStrike` («Pugno»), `languages` («Samsarano»), `classSpecializations` (i sei portali cinetici), `eldritchShotStrike` (tipo di danno), `featChoiceDisplay` (materia della Conoscenza), `pf2eAnnotationParser` («Stadio», «Conoscenza Esoterica»), `spellText` («Evoca Non Morto»).
- **Dati italiani:** `backgrounds.it.json`, `equipment.it.json`, `equipment-combat.it.json`, `feats.it.json`, `spells.it.json`, `translations.ts`. «Terre desolate» applicato anche alla Conoscenza e al retaggio «Orco delle Terre desolate» (approvato «ovunque» il 2026-11-28).
- **Regola:** «Manifestare l'Eidolon» aveva il tratto inventato `manifestation`; ora ha quelli della description Foundry (concentrate, manipulate, summoner, teleportation).
- **Test cambiato:** `dedicationPrerequisitesIt.test.ts` ora aspetta «Evoca Non Morto» (nome del Remaster di Summon Undead, `remasterAliases.generated.ts`) invece di «Animate Dead».
- **Stesso nome nelle descrizioni:** «Conoscenza (Terre desolate)» nel testo di Badlands Scout, «Via Sussurrante» in un secondo background, «Tiranno Sussurrante» (resa già usata nell'app) nelle due descrizioni del mazzafrusto. In `equipment-combat.it.json` resta un altro «Whispering Tyrant» in un oggetto non di questo lotto.
- **`Fist`:** il caso rimasto è testo visibile di `GMMonsterStatBlock`: attributo, gravità e commento di blocco della riga restano quelli vecchi fino alla rigenerazione di fine ondata.
- **`getKineticistElementFromGateId`:** ora legge l'elemento dal nome inglese. Con il nome italiano dei portali leggeva «Portale dell'Acqua», non riconosceva l'elemento e la finestra del Cineticista andava in errore (visto da `testoIt` e corretto prima della consegna).
- **Sotto `src/audit`:** `testoIt.known.ts` (righe sopra), `testoIt.eccezioni.ts` (caso `stampa-testo-utente-nazionalita`, due `FRASI`: Gold Falls e Paragon), `testoItComponenti.ts` (lo scenario di `WandRollButtons` passa `wandNameIt`, come fa `InnateSpellsTab`: senza, il montaggio di prova mostrava il nome inglese), `testoIt.audit.test.ts` (soglia).

Fotografie riscritte: nessuna.

## Comandi eseguiti

| Comando | Esito |
|---|---|
| `testoIt` completo sulla base | verde |
| `testoIt` completo sullo stato finale | verde: 12 prove, 1 saltata (le due corse intermedie erano rosse: prima la regressione dei portali e «Command»/«Interact», poi solo la soglia) |
| `testoIt` a campione | verde: 10 prove, 3 saltate (prima del refactor `kineticGateNameIt` e dell'import) |
| `test:guardie` | test:guardie: esito verde (63 file, 3711 prove, 11 saltate; poi 12 file, 160 prove; poi 1 file, 2 prove; circa 4 minuti). Il primo giro aveva un rosso mio (`italianLiteralPropsScan`, « Gate» sulla riga di `nameIt`), corretto. Dopo il giro verde è cambiato solo l'import in `FeatsPanel` |
| `audit:effects` | verde: 64 file, 695 prove, 5 saltate (lanciato prima del refactor `kineticGateNameIt` e dell'import) |
| `lint` | 0 errori, 62 avvisi (tetto 62; stessa nota) |
| test dell'area (200 file che nominano i moduli toccati, a gruppi di 50) | verdi: 3465 prove |
| `check:delegato` senza `--audit` | verde sullo stato finale (`tsc -b` 0 errori, 38 file di test dei file cambiati verdi). Il primo giro era rosso sulle sezioni del report e su `tsc -b` (import `getContentNameIt` mancante in `FeatsPanel`, corretto). `testoIt` completo era verde anche con quell'import mancante: l'errore l'hanno preso `tsc` e la prova nuova |

**Stato finale (dopo l'ultima modifica a codice e dati):** `gameDataModuleScan` (config isolata) verde 2/2; `test:guardie` verde (stessi conteggi); `check:delegato` senza `--audit` ESITO VERDE; `testoIt` completo verde (12 prove, 1 saltata); `audit:effects` verde (64 file, 695 prove, 5 saltate); `lint` 0 errori, 62 avvisi. Queste corse sostituiscono le note «prima di…» della tabella.

`itemNameIt` delle bacchette nell'app viene da `getContentNameIt('equipment', item.name)` (`itemGrantedSpellList.ts`), quindi lo scenario dell'audit ora passa quello che passa l'app. «(Stadio N)» è applicato nel parser delle annotazioni; la libreria Effetti non ha voci «Grit (Stage N)».

## Checklist

1. Test rosso prima del fix: **parziale**; `FeatsPanel.unmetNames` visto rosso, `testoMisto.test.ts` no (vedi sotto).
2. Stringhe in entrambe le lingue: sì; `dice.loading3d` in EN e IT.
3. Nomi inglesi nell'interfaccia italiana: sì per T21, salvo le 3 righe in triage.
4. Slug e `_id`: n.a.; nessun rilevatore nuovo.
5. Livello: n.a.
6. Righe inerti nel pannello: n.a.; nessuna riga nuova.
7. Dati calcolati non salvati: sì; le rese nuove sono solo a schermo (le risorse salvate tengono il nome).
8. Desktop e mobile: sì per i componenti condivisi; non visto nel browser.
9. Doppia applicazione: n.a.
10. Report e codice: sì; conteggi rifatti con comandi sul file.
11. Regola dal manuale: solo i tratti di Manifest Eidolon, presi dal JSON `manifest-eidolon.json`; manuale non riletto.
12. Advisor: sì, prima della fase 2 e a lavoro committato.
13. Estensione ad altri oggetti: «target» corretto in tutte le voci di rune e materiali (stesso testo a mano, nessun meccanismo).
14. Test di tutta l'area: sì (200 file).
15. Tutte le strade dello stesso dato: sì per il nome dei portali (il lettore dell'elemento era il caso rotto).
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

- `FeatsPanel.unmetNames.test.tsx` › «in italiano il nome della Dedizione è tradotto»: rosso (`ReferenceError: getContentNameIt is not defined`) prima dell'import.
- `testoMisto.test.ts`: scritto dopo le correzioni, **non** visto rosso. La prova che i difetti c'erano sono le righe note di `testoIt` (corsa completa verde sulla base, cioè i testi inglesi erano a schermo).

## Da ricontrollare nel browser

Finestra del Cineticista (portali e sottotitolo sul telefono, 375); scheda Talenti (avviso della Dedizione mancante, scelta della Conoscenza); finestra opzioni armi (testi delle rune, arma improvvisata del Magus); pannello Risorse del Mago; attivazioni degli oggetti nell'inventario; bacchette nominate (tiri); Sfoglia → background; Pacchetto personalizzato → linguetta «Compagni»; azione «Manifestare l'Eidolon» (tratti). Voci LL attese risolte: nessuna trovata cercando in `lingua-layout-noti.json` i testi corretti (ricerca di testo; il browser lo lancia il coordinatore).

## Non verificato

Browser; suite completa, `test:isolated`, build.

## Decisioni richieste

Le 3 righe di `EffectLibraryPicker`: volute (estendendo `effetto-testo-originale` a `inglese`) o da tradurre.

## Fase 1: analisi

Base `9f5c11bfb`. `testoIt` completo sulla base: verde. `testoIt.known.ts` ha 83 righe: 32 sono di T22, quindi **T21 = 51** (5 delle 56 del piano erano già state tolte). Numerazione nell'ordine del file; «casi» = completo/campione.

Esiti: **fix 38**, **nome nuovo 6 righe (5 nomi)**, **voluto 2**, **triage 5**.

| # | Componente: testo (casi) | Origine | Esito e resa |
|---|---|---|---|
| 1 | ActionDetailContent: «Manifestation» (1/0) | tratto inventato in `characterActions.ts`; il JSON di Manifest Eidolon ha concentrate, manipulate, summoner, teleportation | fix: i tratti veri |
| 2 | BondConservationNotice: «Bond Conservation… Drain Bonded Item» (1/1) | frase a mano | fix: «Conservazione del Legame», «Prosciugare l'Oggetto Legato» |
| 3 | BrowsePage: «Frequentatore di Gold Falls» (2/2) | nome di luogo | voluto (piano: «lo lascerei»): eccezione in `testoIt.eccezioni.ts` |
| 4 | BrowsePage: «Guardia Portuale Part-Time» (2/2) | dato | nome nuovo |
| 5 | BrowsePage: «Rampollo della Whispering Way» (2/2) | dato | fix: «Via Sussurrante» (`deities.ts`) |
| 6 | BrowsePage: «Esploratore delle Badlands» (1/1) | dato | fix: «Terre desolate» (approvato 2026-11-28, HANDOFF) |
| 7 | ChunkBoundary: «archetipo Spell Trickster» (4/2) | stringa a mano | fix: «Truffatore Magico» (glossario) |
| 8 | CraftingPanel: «Grinta (Stage 1)» (1/0) | nomi degli effetti nei dati | fix: «Stadio» |
| 9 | CraftingPanel: «anche se se una creatura» (1/0) | doppia: italiano corretto ma pesante | fix: frase riscritta |
| 10 | CustomPackModal: «Pet» (2/2) | stringa a mano | fix: «Compagni» (approvato) |
| 11 | DegreeOfSuccessText: «tratto minion» (1/0) | frase dei dati | fix: «servitore» (21 usi contro 3) |
| 12 | DegreeOfSuccessText: «Instant Manifestation» (1/0) | frase a mano | fix: «Manifestazione Istantanea» |
| 13 | DegreeOfSuccessText: «Conoscenza Esoteric» (1/0) | refuso nei dati | fix: «Conoscenza Esoterica» |
| 14-16 | EffectLibraryPicker: descrizioni «Granted by…», «Effect applied by…» (1/0 ciascuna) | frasi intere inglesi dei dati | triage |
| 17 | EquipmentBrowser: «(Gray Master)» (1/1) | dato | nome nuovo |
| 18 | FeatBrowser: «Avvistatore della Wilderness» (1/0) | dato | nome nuovo (nel repo «Terre Selvagge» e «Natura Selvaggia») |
| 19, 21 | FeatBrowser: «Animate Dead» nel prerequisito (1/0, 1/0) | nome pre-Remaster | fix: «Evoca Non Morto» (Summon Undead) |
| 20 | FeatBrowser: «Medicina da Battaglia del Paragon» (1/0) | dato | nome nuovo (nel repo «Paragone», «Modello», «Paragon») |
| 22 | FeatsPanel: «(Warfare)» (1/0) | scelta non tradotta | fix: «Guerra» (`translations.ts`) |
| 23-24 | FeatsPanel: titolo con «… Dedication» (2/0, 2/0) | nome non localizzato | fix: nome italiano del talento |
| 25 | Field (stampa): «Chelish» (1/1) | testo libero dell'utente (`nationality` della fixture di stampa) | voluto: eccezione |
| 26 | GlobalDiceDisplay: «Loading 3D Dice...» (1/1) | stringa a mano | fix: chiave i18n |
| 27-28 | GlobalDiceDisplay: «Wand of Spiritual Warfare» (1/1, 1/1) | nome non localizzato | fix: «Bacchetta della Guerra Spirituale» |
| 29-31 | HPManageModal: «(override)» (1/0, 1/0, 2/0) | stringa a mano | fix: tolta la parentesi (nessun nome nuovo) |
| 32-33 | ItemActivationsSection: «Command», «Interact» (1/1, 1/1) | componenti di attivazione non tradotti | fix: «Comando», «Interagire» |
| 34 | LanguagePickerModal: «Samsaran» (1/1) | tabella lingue | fix: «Samsarano» |
| 35 | MobileCharacterSheet: «(Water Gate)» (2/0) | nome non localizzato | fix: «Portale dell'Acqua» |
| 36 | OptionalModifierTicks: «piercing» (1/1) | tipo di danno grezzo | fix: «perforante» |
| 37 | PetsPanel: «Definizione del pet…» (1/0) | stringa a mano | fix: «del compagno» (`proposte-nomi-fix.md`) |
| 38 | PlanChoiceModal: «Spell Trickster» (1/0) | come #7 | fix |
| 39 | ResourcesPanel: «Drain Bonded Item» (1/0) | nome di risorsa | fix: «Prosciugare l'Oggetto Legato» |
| 40 | Section (stampa): «Manifestation» (1/0) | come #1 | fix |
| 41 | SituationalEffectsPanel: «Calma Eldritch» (1/1) | nome italiano con una parola inglese | nome nuovo |
| 42 | SituationalEffectsPanel: «(Gray Master)» (1/0) | come #17 | nome nuovo |
| 43 | SituationalEffectsPanel: «Buffer Mentale» (1/1) | nome vecchio | fix: «Ammortizzatore Mentale» (approvato) |
| 44-45, 47-48 | WeaponOptionsModal: «target» (1/1 ciascuna) | testi a mano delle rune | fix: «bersaglio» |
| 46 | WeaponOptionsModal: «Magus Resurgent Maelstrom… backstabber / forceful» (1/1) | stringa a mano | fix: «Maelstrom Resurgente» e le rese dei tratti già nell'app |
| 49 | WeaponsPanel: title «Fist» (2/2) | nome non localizzato | fix: «Pugno»; 1 dei 2 casi è di `GMMonsterStatBlock` (T22) e resta |
| 50-51 | WeaponsPanel: «Hold of Belkzen» nella descrizione del mazzafrusto (1/0, 1/0) | frase intera dei dati | triage (anche «Whispering Tyrant» nella stessa frase) |

### Nomi nuovi da approvare

| Inglese → proposta | Contesto |
|---|---|
| Harbor Guard Moonlighter → Guardia Portuale a Tempo Parziale | background (oggi «… Part-Time») |
| Secret-Keeper's Mask (Gray Master) → Maschera del Custode dei Segreti (Maestro Grigio) | oggetto, catalogo e pannello situazionale |
| Wilderness Spotter → Avvistatore delle Terre Selvagge | talento |
| Paragon Battle Medicine → Medicina da Battaglia del Paragone | talento |
| Eldritch Calm → Calma Occulta (alternativa: Calma Mistica) | riga del pannello situazionale (oggi «Calma Eldritch») |
