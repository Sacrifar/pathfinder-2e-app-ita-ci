# Fix, ondata 1, lotto 1B: tabelle scritte a mano (N30, N31, N32)

## Esito

**Fatto.** Corrette le tre cause. Dall'elenco `src/audit/tabelleRicalcolo.known.ts` spariscono le loro **23 chiavi** (79 casi). Restano solo le 55 basi dei nomi delle rune (T25, `RUNE_BASI_DIVERSE`), **non toccate**. Branch `claude/fix-1b-tabelle`, base `origin/lavoro/migliorie-6` (`7ca5aa32e`). **`ShieldOptionsModal` è toccato** (N30).

## File e comportamento

| causa | che cosa cambia per il giocatore | file |
|---|---|---|
| N30 | Finestre di arma, armatura e scudo: mentre si aggiunge uno dei sei materiali senza prezzo, **«Compra» è spento** e sotto la scelta del materiale compare il perché: comprare le rune senza cambiare materiale, poi applicarlo con «Salva senza pagare» (il prezzo lo decide il GM) | `utils/materialCost.ts` (`isMaterialPriceMissing`), le tre finestre, `i18n/it.ts` ed `en.ts` (una chiave: `weaponOptions.unpricedMaterialBuy`) |
| N31 | Grievous: livello 9, 700 mo. Corrosive, Flaming, Frost, Shock e Thundering superiori: livello 15, 6.500 mo. Greater Fortification (armatura): livello 18 | `data/weaponRunes.ts`, `data/armorRunes.ts` |
| N31 | **Glamered** non è più in vendita; chi l'ha già la vede nella finestra dell'armatura, la tiene e la può togliere | `data/armorRunes.ts` (`unsupported: 'legacy-only'`), `ArmorOptionsModal.tsx`, `utils/runesmithFormulas.ts` |
| N32 | Finestra del Mutaforma, forma animale con Animal Fleetness: il riepilogo scrive i 10 piedi in più su ogni Velocità della forma, come la scheda | `utils/werecreatureArchetype.ts` (`hasAnimalFleetness`, `getSpeedBonuses`) |

### Le frasi che i fix applicano

- **Animal Fleetness** (description): «While you're in animal shape, the Speeds granted by that shape increases by 10 feet». La forma ibrida non cambia.
- **Rune** (GM Core, blocchi delle rune): «Type greater flaming; Level 15; Price 6,500 gp», uguale per corrosive, frost, shock e thundering; «Type greater fortification; Level 18; Price 24,000 gp»; Grievous «RUNE 9», «Price 700 gp».
- **Glamered:** non è nel catalogo e nel testo del GM Core la ricerca di «glamer» non trova niente; ha livello, prezzo e tratti di Raiment, che c'è ed è in vendita.

### Scelte fatte

- **N30, niente prezzi inventati.** `weaponMaterials.ts` li dichiara segnaposto non verificati. Nei .txt: la pietra «sisterstone» non l'ho trovata in nessun manuale, il «throneglass» ha una sola riga in due manuali; per gli altri ci sono menzioni in manuali diversi dal GM Core (per la siccatite il Grand Bazaar ha anche i prezzi, vedi «Decisioni richieste»). In più il campo è un prezzo unico, che non può dire il grado né il tipo di oggetto. Quindi «Compra» non vende ciò che non sa far pagare. Il materiale **già sull'oggetto** non blocca niente; un materiale del **Custom Pack** a 0 mo è gratis di proposito e si compra.
- Il pulsante spento continua a mostrare il costo delle rune.
- **Glamered:** nessuna conversione automatica in Raiment sulle schede salvate (che sia lo stesso oggetto col nome di prima è una deduzione). Come per le armi, la runa salvata resta nell'elenco finché è scelta: appena si toglie la spunta sparisce dalla finestra, prima ancora di salvare; per riaverla si chiude senza salvare. Dopo il salvataggio senza la runa non si può più rimettere. Il test controlla che la spunta si tolga.

### Effetti dei numeri nuovi su altre cose (regole corrette, ma visibili)

- **Vendita:** il valore di un oggetto con una di quelle rune usa il prezzo nuovo (`sellItems.ts`).
- **Runesmith:** le formule delle cinque rune di energia superiori ora chiedono il **15°** livello (era 14°) e Grievous il 9° (era 10°). Una scelta salvata sotto il livello resta sulla scheda, inattiva. Greater Fortification entra al 18° (era 19°).
- **Sacrificare l'Armatura** (Campione): il livello di un'armatura con Greater Fortification è 18 (era 19), e la riduzione si calcola su quello.

## Chiavi: prima → dopo

| elenco | chiave | prima (casi) | dopo |
|---|---|---|---|
| `MATERIALI_GRATIS` (N30) | `keepStone`, `peachwood`, `siccatite`, `sisterstone`, `sovereignSteel`, `throneglass` | 6 chiavi × 9 | tolte |
| `RUNE_NUMERI_DIVERSI` (N31) | `armi\|grievous` livello 10→9 e prezzo 900→700 | 2 × 1 | tolte |
| | `armi\|corrosiveGreater`, `flamingGreater`, `frostGreater`, `shockGreater`, `thunderingGreater`: livello 14→15 e prezzo 4000→6500 | 10 × 1 | tolte |
| | `armature\|greaterFortification` livello 19→18 | 1 | tolta |
| `RUNE_OFFERTE_SENZA_CATALOGO` (N31) | `armature\|glamered` | 1 | tolta da qui; ora è in `RUNE_SENZA_CATALOGO` («non più offerta», non è un difetto) |
| `VELOCITA_DIVERSE` (N32) | riepilogo, forma animale con Animal Fleetness: `fly`, `land`, `swim` | 1, 8, 2 | tolte |
| `RUNE_BASI_DIVERSE` (T25) | 55 chiavi | invariate | invariate |

`KNOWN_CASES` ha ora solo le righe `runa …`. L'elenco non ha `KNOWN_BUGS`. `MATERIALI_SENZA_PREZZO` resta com'era. Nella nota di Obsidian «Tabelle a mano e ricalcolo» restano solo le basi dei nomi.

## Modifiche sotto `src/audit`

- `tabelleRicalcolo.known.ts`: le righe qui sopra, i motivi non più usati e il commento dei numeri delle rune.
- `tabelleMano.audit.test.ts`:
  - la regola «offerta» vale uguale per le tre tabelle (prima «armature: tutte offerte», perché la finestra non filtrava);
  - **tre prove permanenti riscritte su casi finti**, perché prendevano il caso da perturbare dai difetti noti e senza difetti sarebbero state rosse: materiale che torna gratis (era «una finestra in più sotto una riga nota»), runa inventata in vendita (tolta la richiesta di avere un difetto noto, aggiunto il controllo del conteggio), riepilogo del Mutaforma che perde il +10 (era «un tipo in più»). Controllano sia la riga non registrata sia il conteggio.

## Altri lettori controllati

- **Livello delle rune:** `championFeatEffects.getEquippedArmorLevel` (Sacrificare l'Armatura), `runesmithFormulas` (opzioni e scelte attive), ordinamento ed etichette delle finestre.
- **Prezzo delle rune:** `sellItems.ts`, costo e totale delle tre finestre.
- **`unsupported`:** `selectableEquipmentEntries` (armi, scudi, ora anche armature), `runesmithFormulas` (le armi lo saltavano già, ora anche le armature). `armorName` e `recalcDefenses` leggono la runa per id: una Glamered salvata resta nel nome. `getAvailableArmorPropertyRunes` in `armorRunes.ts` non filtra, ma non ha chiamanti (e nemmeno `isValidArmorPropertyRune` e `getArmorPropertyRunePrice`).
- **Velocità del Mutaforma:** `getSpeedBonuses` ha un solo lettore, `getArchetypeSummary`, che alimenta la finestra. Le Velocità della scheda vengono dalle regole del talento (invariate); le carte dei tipi mostrano la forma ibrida.
- **Materiali:** «Compra» è nelle tre finestre; la funzione è una sola.

## Fotografie riscritte

Nessuna (niente `QA_FIXTURES_WRITE`; `qaFixtures.test.ts` verde).

## Comandi eseguiti

Tutti con `maxForks=2` (il test dell'esportazione col pool predefinito), uno alla volta, a PC libero per quelli pesanti.

- `tabelleMano`, `tabelleManoLib`, `ordineRicalcolo` (config audit): 57 test verdi.
- Finestre delle opzioni, rune, materiali, parità dei dizionari (33 file): 537 test verdi.
- Test che citano il Mutaforma (19 file): 437 verdi; `rawFeatsReads.audit` e `situationalToggleCoverage.audit` di `src/utils`: 22 verdi.
- Runesmith, vendita, `qaFixtures` e altri lettori delle rune: verdi.
- `obsidianEsporta.audit.test.ts`: 57 verdi; `obsidian:esporta` su una cartella temporanea: 607 file, 0 avvisi.
- **test:guardie: esito verde** (244 s): principale 63 file, 3.696 passati e 11 saltati; audit 12 file, 159; isolati 1 file, 2.
- **`npm run audit:effects` completo: verde** (907 s): 60 file, 684 passati e 5 saltati; nessun file del repo riscritto.
- `npm run lint`: 0 errori, 62 avvisi (il limite è 62).
- `check:delegato` senza `--audit`, base `origin/lavoro/migliorie-6`: **VERDE** (area, residui, sezioni del report, chiavi i18n, `src/data/pf2e/` intatto, `tsc -b` 0 errori, eslint 0 problemi su 17 file, fixture QA, 8 file di test cambiati). Una nota: «aspetto toccato (1 file)», coperta dalle voci per il browser.

Un test aggiornato perché elenca per nome i rilevatori: `panacheWerecreature.featId.test.ts` (ora 8 del Mutaforma, con `hasAnimalFleetness`).

## Test visti rossi prima del fix

- N31, numeri: `src/components/desktop/RuneDowngradeCost.test.tsx` › «arma: Grievous è di livello 9…», le cinque «arma: Greater … è di livello 15…», «armatura: Greater Fortification è di livello 18…» (7 rossi, per esempio «Lvl 10 • 900 gp»).
- N31, Glamered: stesso file › «armatura senza Glamered: la finestra non la offre»; `src/utils/runesmithFormulas.test.ts` › «a rune no longer sold (Glamered armor rune) is not offered…». «armatura che ha già Glamered…» è passato anche prima: controlla che non si perda.
- N32: `src/utils/werecreatureArchetype.state.test.ts` › i due test «Animal Fleetness: …» (finestra `{land: 10, fly: 15}` invece di `{20, 25}`).
- N30: `RuneDowngradeCost.test.tsx` › «'armatura' / 'scudo' / 'arma': scegliendo un materiale senza prezzo «Compra» si spegne…» (3 rossi). I sei test su materiale già salvato, materiale col prezzo e Custom Pack a 0 sono passati anche prima: sono controlli. Il test di `isMaterialPriceMissing` è nato con la funzione.
- Le righe dell'audit le ho tolte insieme ai fix: non ho lanciato l'audit con il fix e le righe ancora presenti.

## Checklist

1. Test rosso prima del fix: sì (sopra), con i controlli dichiarati.
2. Stringhe in due lingue: sì, la chiave nuova è in `en.ts` e `it.ts`.
3. Nomi inglesi nell'interfaccia italiana: n.a. (la frase nuova è italiana; usa il nome del pulsante dal dizionario).
4. Slug e `_id`: sì per Animal Fleetness (test con tutti e due).
5. Livello: sì per Animal Fleetness, talento di 4° che nel test è preso nello slot di 8° (al 7° non conta, all'8° sì); per le rune l'effetto del livello è nelle formule del Runesmith.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a. (niente di nuovo salvato).
8. Desktop e mobile: le finestre sono le stesse; larghezza 375 da guardare nel browser.
9. Doppia applicazione: sì, il +10 si aggiunge solo al riepilogo della finestra; la scheda lo prende dalle regole come prima (l'audit confronta le due cose).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: «PF 2e - GM Core.txt» per le rune (il .txt non ha i numeri di pagina; righe: Greater Fortification 12846; corrosive, flaming, frost, shock e thundering superiori 13733, 13757, 13784, 13850, 13901; Grievous 13800-13802; Raiment 12878-12880); description per Animal Fleetness.
12. Advisor: sì.
13. Estensione ad altri oggetti: i sei materiali sono gli unici offerti senza prezzo (elenco chiuso dell'audit), e il test li prova tutti in tutte e tre le finestre.
14. Test di tutta l'area: sì (finestre delle opzioni, rune, materiali, dizionari, Mutaforma, Runesmith).
15. Tutte le strade dello stesso dato: sì (sopra).
16. Collisioni e doppioni: n.a.

## Da ricontrollare nel browser

A 1440 e 375 px:

1. Opzioni di arma, armatura e scudo: scegliere «Siccatite» più una runa di potenziamento o rinforzo. «Compra» è spento e sotto il materiale c'è l'avviso; a 375 non rompe la finestra (è un paragrafo senza stile proprio, nessun CSS nuovo). Tolto il materiale, «Compra» si riaccende.
2. Opzioni arma: Grievous a livello 9 e 700 mo; una runa di energia superiore a livello 15 e 6.500 mo.
3. Opzioni armatura: «Glamered» (in italiano «Inganno») non c'è su un'armatura nuova; su una scheda salvata che l'ha, c'è, è scelta e si toglie.
4. Finestra del Mutaforma, forma animale con Animal Fleetness: il riepilogo ha 3 m in più su ogni Velocità.

La finestra delle opzioni ha un testo nuovo quando si sceglie un materiale senza prezzo (lingua e layout: lo abbassa o lo registra il coordinatore se la campagna ci passa).

## Non verificato

- Niente browser: l'aspetto dell'avviso e dei numeri nuovi non è stato guardato.
- `testoIt` completo (il lotto non toglie righe di `testoIt`), `qa:lingua-layout` e `qa:flussi` non lanciati; i due JSON dei noti non sono toccati.
- Suite completa, `test:isolated` completo (nelle guardie c'è `gameDataModuleScan`), build e CI non lanciati.
- `situationalNoChange` a parte: non lanciato, il pannello situazionale non è toccato.
- I prezzi dei sei materiali nei manuali diversi dal GM Core non li ho verificati (della siccatite ho visto solo le righe dei prezzi nel Grand Bazaar).
- Le rune fondamentali (potenziamento, colpitore, resilienza, rinforzo) restano fuori, come nell'audit.

## Decisioni richieste

Nessuna che blocchi. Se si vuole che i sei materiali si possano comprare, servono i loro prezzi per grado e tipo di oggetto, che il GM Core non ha.

- **Spunto per un seguito:** per la **siccatite** «PF 2e - Lost Omens 8 - Grand Bazaar.txt» (libro precedente al Remaster) ha prezzi per grado e per tipo (righe 7087-7192): arma standard di 11° 1.400 mo e di grado alto di 17° 15.000 mo; armatura 12° 1.600 mo e 19° 32.000 mo; scudo 8° 440 mo e 16° 8.800 mo; più brocchiero e quote per Ingombro. Non li ho verificati né messi nell'app: servirebbe un prezzo per grado e per tipo, che il campo di oggi non regge.
- Per «sisterstone» non ho trovato niente in nessun .txt. Per gli altri quattro materiali non ho cercato i prezzi nelle loro menzioni.

## Lezione nuova

`docs/lezioni/test-tipi-lint.md` — le prove permanenti di un cricchetto non devono perturbare un difetto noto: chi chiude l'ultimo le trova rosse.

## Advisor

1. Prima di scrivere: le tre prove dell'audit che sarebbero diventate rosse; ordine dei punti; `unsupported` anche nelle formule del Runesmith; niente prezzi inventati e niente CSS.
2. A lavoro committato: niente di bloccante nel codice; corretti nel report il nome della funzione senza chiamanti, il comportamento di Glamered quando si toglie la spunta, i prezzi della siccatite nel Grand Bazaar, il livello di Animal Fleetness e le righe del manuale.
