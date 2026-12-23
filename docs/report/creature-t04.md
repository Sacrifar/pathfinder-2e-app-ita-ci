# Creature T4: testi delle capacità dei Monster Core, livello 4…7, parte 1 di 3 (più FL-4 soulbound)

## Esito

Fatto. Branch `claude/creature-t04`, PR in bozza verso `lavoro/migliorie-6`.
- Tradotte tutte le **179 voci** di `src/data/i18n/creatures-mc-texts/t04.it.json`: 55.232 caratteri inglesi, 62.262 italiani (+12,7 %).
- **Prima creatura:** Abrikandilu (4, `abrikandilu`). **Ultima:** Dero Magister / Magister Dero (5, `dero-magister`). In tutto 81 creature.
- **Confine con T5:** T5 parte da Dig-Widget (5, `dig-widget`) e arriva a Mi-Go (6, `mi-go`), con 75 creature e 184 testi; T6 va da Mummy Guardian a Winter Hag (76 creature, 180 testi). Fascia 4…7: 232 creature, 543 testi, 165.163 caratteri.
- **FL-4 del QA n237 (soulbound):** allineato a «Vincolato/a all'Anima», con la maiuscola solo nei nomi propri. Il grep finale non trova più «legat… all'anima» in tutto il repo.
  - `creatures-summon.json`: «Homunculus Vincolato all'Anima»;
  - `creatures-bestiary-texts/lotto-1.it.json`: «Galoppo Vincolato all'Anima»;
  - `equipment.it.json` (bambola della guardia candida): 4 volte «bambola vincolata all'anima» (il commit `0758eb738` le ha cambiate tutte e 4; qui prima c'era scritto 3).
- **Termini nuovi:** 8 (tabella sotto), con la proposta consigliata già nel file.
- **Misure:** inizio 05:53 del 4/12, traduzione committata alle 06:05:52 (dettaglio in «Misure finali»).

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/data/i18n/creatures-mc-texts/t04.it.json` (nuovo) | 179 testi tradotti. `names` è vuoto: l'estrattore non ha trovato nomi di capacità senza resa. |
| `src/data/i18n/creatures-summon.json` | Soulbound Homunculus = «Homunculus Vincolato all'Anima» (FL-4). |
| `src/data/i18n/creatures-bestiary-texts/lotto-1.it.json` | Soulbound Gallop = «Galoppo Vincolato all'Anima» (FL-4). |
| `src/data/i18n/equipment.it.json` | Bambola della guardia candida: «bambola vincolata all'anima» ×4 (FL-4). |
| `docs/report/creature-t04.md` | Questo report. |
| Revisione: `src/utils/creatureTextGuards.ts` e `.test.ts` | Guardia nuova contro l'articolo attaccato dopo l'esito. |
| Revisione: `creatures-mc-texts/t03.it.json`, `creatures-bestiary-texts/lotto-1.it.json` e `lotto-2.it.json`, `creatures-summon-texts/lotto-4.it.json`, `equipment-combat.it.json`, `equipment.it.json`, `docs/GLOSSARIO-IT.md` | Seguire Tracce, Saltare Altrove, controbilanciamento, Ragnatela di Carne, Suonare il Flauto, riga del glossario. |

Nessun file di codice toccato: la traduzione si cerca al momento della resa (`summonTextIt`, `actionTextIt`), come in T1-T3.

Commit:
- `35cc88a25`: estrazione;
- `e3f890f2b`: traduzione;
- `0758eb738`: FL-4;
- `81ebe3af0`: «di stato» come da glossario (la guardia `glossarioVietati` aveva trovato 6 «di status»);
- `cae48bd93`: allineamento a T1-T3 dopo l'advisor (vedi «Advisor»);
- il commit del report.

### Scelte di resa

- **Nomi** da `creatureNameIt`, `abilityNameIt`, `getConditionNameIt` e `getContentNameIt` (azioni, incantesimi, oggetti), raccolti con due script di appoggio nello scratchpad (`prep.ts`, `names.ts`). Incantesimi: Travestimento Illusorio, Ammaliamento, Paura, Sonno, Suggestione, Calmare, Vento in Poppa, Macerie Martellanti, Soffiare Fuoco, Colpo di Tuono, Spinta Idraulica, Evoca Pianta o Fungo, Desiderio, Cerchio Vincolante, Trasferire, Parole Melate, Maledizione dell'Emarginato, Forma di Vapore, Velo di Riservatezza. Conoscenza (Legge) per «Legal Lore» (`loreSubtypeTranslations`). Furtivo Caligni per «caligni skulker».
- **Testi gemelli già tradotti**, ripresi parola per parola, cambiando solo creatura e numeri:
  - Veleno degli Uomini Serpente e Sangue Rarefatto (T3);
  - Scivolare nella Terra, Attacco di Branco, Timido, Protezione dell'Arconte, Percezione dell'Entropia (T2);
  - Formazione, Empatia con i Serpenti, Attorcigliarsi, Soffio di Goblin, Granatiere Rapido, Granate Alchemiche (T1);
  - Anima Ancorata, Recipiente Vincolato, Ricostituzione, Abitare un Recipiente, Corpo Spirituale, Anatomia Proteiforme, Tocco del Pastore, Cacciare la Preda, i Cambiare Forma dei mannari, Empatia con i Lupi (T3);
  - dal bestiario: Gemito Terrificante, Ringiovanimento, Facile da Evocare, Saltare Altrove, Facile da Ingannare, Intaglio Furioso (da Furious Flailing), Passaggio nel Ghiaccio (da Ice Stride), Resistenza Elementale, Cambiare Forma (succube, megera verde, jann), Progenie d'Ombra, Maledizione della Tigre Mannara (da Curse of the Werebat), Occhiata e Sguardo Pietrificante (dracolisco), Sferzata, Medicina Dero, Ecolocalizzazione;
  - dagli evocati: Colpo Attorcigliato, Maciullatore, Lottare.
  - Statua del gargoyle e Aspetto Mondano dello spaventapasseri seguono il Ghiacciolo di T2; Signore del Granaio segue il Padrone della Casa del domovoi (T2).
- **Formule come in T1-T3:** minuscola dopo «Successo critico:», «Successo:», «Fallimento:», «Fallimento critico:» (salvo condizioni e nomi propri, come «Tocco Beffardo non ha effetto»); counteract = **controbilanciare** (17 occorrenze nei testi contro 7 di «contrastare»; «modificatore di controbilanciamento»); damage roll = «tiro per i danni»; tratti dalla tabella `TRAIT_IT`: unholy = **Empio**, fey = **fata** (Succhiare Sangue: «un demone, una fata o uno stregone»), move = Movimento, incorporeal = Incorporeo.
- **Nomi dei Colpi** controllati con `strikeNameIt`: Braccio Lancia, Mano d'Ombra, Mano Ossuta, Fulmine, Fauci, Corno, Coda, Zanne, Artiglio, Accetta, Lancia, Arco Lungo Composito, Ascia Bipenne, Spada Corta, Balestra. Nei testi sono in minuscolo («Colpo di braccio lancia»). Stone Ball non ha resa: è tra i termini nuovi.
- **Leone di Pietra:** «il leone» al posto di «il cucciolo» nei gemelli di T3. In Abitare un Recipiente i due Colpi seguono il formato di T3: «Mischia fauci +14, Danni 2d6+7 contundenti più Afferrare. Distanza palla di pietra +13 (incremento di gittata 9 m), Danni 2d4+7 contundenti».
- **Mannari:** werecreature = licantropo; l'intestazione della forma segue T3 («Umano Taglia Media Mischia pugno +13 Danni 1d4+7 contundenti Orso Grizzly Velocità 10,5 m»).
- **Afflizioni** come in T3: «Tiro salvezza di Tempra CD N», «Insorgenza», «Durata massima», «Stadio N», «portatore senza effetti negativi»; in Febbre del Bogwid «you take» diventa «si subiscono».
- **Condizioni** sempre maiuscole e concordate, anche dove l'inglese le scrive minuscole (Infiacchito, Nauseata, Rallentata, Afferrata o Trattenuta, Prosciugato, Occultato, Disponibile, Morente…). Il controllo con un'espressione regolare non trova condizioni minuscole nel file. Restano minuscoli i participi descrittivi («attorcigliato» del gemello di T1, «maledetta», «soggiogata»).
- **Sotto-opzioni con tratti** (Esplosione Nociva, Spargere Polvere di Folletto): nome in italiano più i tratti tra parentesi con la maiuscola, come le capacità.
- «Flat DC 5» = «prova semplice CD 5»; «BT» = Soglia di Rottura; 1 mile = 1,5 km; «unfriendly» = scortese (atteggiamento, come nel gemello del domovoi); «status» = «di stato» (glossario); «Frequency three times per year» = «Frequenza tre volte all'anno»; 1 cubic foot = 0,03 metri cubi.

## Termini nuovi (8)

Ho usato la proposta consigliata nel file.

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| Fiery Beam | Raggio Infuocato | Raggio Fiammeggiante | Noxious Burst (Fuoco del Sudiciume), sotto-opzione |
| Shrapnel Blast | Scoppio di Schegge | Esplosione di Schegge | Noxious Burst (Fuoco del Sudiciume), sotto-opzione |
| Toxic Fumes | Fumi Tossici | Esalazioni Tossiche | Noxious Burst (Fuoco del Sudiciume), sotto-opzione |
| Memory Loss | Perdita di Memoria | Amnesia | Sprinkle Pixie Dust (Folletto), sotto-opzione |
| Subdual | Sottomissione | Neutralizzazione | Sprinkle Pixie Dust (Folletto), sotto-opzione |
| mock (divine innate) spell | incantesimo (innato divino) beffardo | incantesimo imitato | Mocking Touch (Azuretzi); segue l'intestazione «Tocco Beffardo» |
| wrecker demon | demone devastatore | demone distruttore | Hatred of Mirrors (Abrikandilu); segue «Devastare» (Wreck) |
| stone ball (Colpo) | palla di pietra | sfera di pietra | Inhabit Vessel (Leone di Pietra); `strikeNameIt` non ha una resa, quindi nella riga del Colpo resta «Stone Ball» |

### Incoerenze con nomi già approvati (segnalate nella prima consegna; tutte risolte nella revisione, vedi «Revisione della PR #470»)

- **Flash Web** (Shriezyx). Il libro scrive «Flesh Web» (MC2, riga 23692 del .txt), quindi l'intestazione «Ragnatela Istantanea» viene da un nome sbagliato nei dati. La resa del libro sarebbe «Ragnatela di Carne». Il testo non cita il nome; non ho toccato l'intestazione.
- **Play the Pipes** (Satiro). L'intestazione approvata è «Suonare le Cornamuse», ma i «pipes» del satiro sono un flauto di Pan. Nel testo ho seguito l'intestazione («Suona le Cornamuse», «le cornamuse di quel satiro»).
- **Skip Between** (Nucol). Il gemello del bestiario (`lotto-1`, sahkil) chiude con «non può usare Passare Oltre», ma l'intestazione è «Saltare Altrove». In T4 ho usato l'intestazione; `lotto-1` non l'ho toccato.
- **counteract** nei testi già tradotti: 17 «controbilanciare», 7 «contrastare» (bestiario ed evocati). In T4 ho usato solo «controbilanciare»; gli altri file non li ho toccati.
- **Hunt Prey** (Orso Mannaro). Il gemello di T3 dice «Seguire le Tracce», l'azione è «Seguire Tracce» (`actionNameTranslations`, usata in Orientamento Perfetto). Ho ripreso il gemello.

### Errori dei dati inglesi (confrontati con i manuali in `Manuali txt`)

Come in T1-T3, nell'«it» c'è il senso del libro. Se si preferisce la resa fedele ai dati, è nell'ultima colonna. L'«en» resta invariato, perché è la chiave.

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto | Alternativa fedele ai dati |
|---|---|---|---|---|
| Cacciatore Caligni · Encircling Command | «Each caligni skulker within 30-foot emanation of the skulker can Step. Each creeper can benefit…» | MC1 (riga 3924): «Each caligni skulker within 30 feet of the hunter can Step. Each skulker can benefit…» | «Ogni furtivo caligni entro un'emanazione di 9 m dal cacciatore… Ogni furtivo può beneficiare…» | «…dal furtivo… Ogni strisciante…» |
| Orso Mannaro · Change Shape | «Melee fist +13 Damage 1d4+7» senza tipo | MC1 (righe 28539-28541): «fist +13 for 1d4+7 bludgeoning» | «Danni 1d4+7 contundenti» | «Danni 1d4+7» |
| Tigre Mannara · Change Shape | «Damage 1d4+7» senza tipo; «Animal Speed 30 feet Wrestle» | MC1 (righe 28591-28594): «fist +14 for 1d4+7 bludgeoning, or tiger with Speed 30 feet and Wrestle» | «Danni 1d4+7 contundenti Animale Velocità 9 m Lottare» (il tipo dal libro; l'etichetta «Animale» come il gemello del Lupo Mannaro in T3) | «Danni 1d4+7 Animale…»; resa del libro: «Tigre Velocità 9 m e Lottare» |
| Leone di Pietra · Inhabit Vessel | «Melee A Jaws», «Ranged A Stone Ball»: la «A» è il simbolo di un'azione | — | «Mischia fauci», «Distanza palla di pietra» (come in T3) | «Mischia A fauci» |
| Ovinnik · Master of the Granary | manca il punto: «infestations An ovinnik must…» | MC2 (riga 16139): rimando al domovoi | frase chiusa col punto | uguale |
| Sussurratore della Soffitta · Steal Voice | «the effects lasts» | MC2 (riga 3793): «the effects last» | «gli effetti durano» | uguale |

Errori presenti anche nel libro: ho tradotto il senso evidente.

| Creatura · capacità | Testo (dati = libro) | Italiano scritto |
|---|---|---|
| Megera Dolce · Betraying Touch e Soporific Touch | «affected by soporific strike», ma la capacità si chiama Soporific Touch (MC1, righe 15572 e 15589) | «Tocco Soporifero» |
| Shriezyx · Flash Web | «The shriezyx's shoots a fleshy web» (MC2, riga 23692) | «Lo shriezyx spara una ragnatela carnosa» |
| Catrina · Compel Condemned | «it extend the duration» (MC2, riga 21804) | «la durata si estende» |
| Ugothol · Blood Nourishment | «The creature gains drained 1» (MC1, riga 851): il testo non è troncato, manca solo il punto nei dati | «La creatura diventa Prosciugata 1.» |

## Comandi eseguiti (con risultato)

- `npx vite-node scripts/extract-mc-texts.mjs -- --min-level 4 --max-level 7 --first 4 --parts 3 --part 1`: t04 scritto, 179 voci, 0 nomi senza resa. Commit `35cc88a25`.
- `prep.ts` e `names.ts` (vite-node, scratchpad): nomi italiani e testi gemelli per le 179 voci; 0 nomi di capacità senza resa.
- Scrittura del file: una Edit per voce, ancorata al nome della voce successiva (niente riscrittura dell'«en»).
- `check.cjs` (scratchpad), confronto con il commit di estrazione:
  - 179 voci, 0 differenze in `en`, `name`, `creatures`;
  - 0 «it» vuoti;
  - dadi e CD uguali all'inglese in tutte le voci;
  - nessuna unità imperiale.
- Stesso estrattore con `--dry`: «t04: 179 voci, già tradotte 179; nomi di capacità senza resa 0». Confini T4/T5/T6 identici all'estrazione.
- `npx vitest --run --poolOptions.forks.maxForks=2` sulle guardie mirate:
  - primo giro, 8 file: 1 rosso, `glossarioVietati` (6 «di status» in t04; corretti in «di stato», commit `81ebe3af0`);
  - secondo giro, 10 file, 91 test verdi: `creatureTextGuards`, `creatureChunks`, `creatureTextEffettiIt`, `creatureTextKey`, `creatureTextsFl`, `summonTexts`, `nomiDuplicati`, `glossarioVietati`, `luoghiGolarion`, `creatureD1` (gli ultimi due leggono `creatureTextSources`).
- `npx vitest --run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans creatureDescriptions.orphans`: 3 file, 5 test verdi, nessuna chiave orfana.
- Grep di FL-4 su tutto il repo (`[Ll]egat\w* all.[Aa]nima`): 0 risultati. Dal lato inglese, tutte le chiavi «Soulbound…» dei file `src/data/i18n`: Soulbound Doll = «Bambola Vincolata all'Anima», Soulbound Gallop = «Galoppo Vincolato all'Anima», Soulbound Homunculus = «Homunculus Vincolato all'Anima». Nessuna terza resa.
- `npm run test:guardie` (dopo `81ebe3af0`): «tutto verde in 212 s», tutte e tre le corse. `git status` pulito dopo la corsa.
- `strikes.ts` (vite-node, scratchpad): `strikeNameIt` dei Colpi citati nei testi e `TRAIT_IT` (fey = Fata, unholy = Empio); da qui le correzioni di `cae48bd93`.
- **Dopo `cae48bd93`:**
  - `check.cjs`: 179 voci, 62.262 caratteri italiani, 0 problemi;
  - le stesse 10 guardie mirate: 91 test verdi;
  - `test:guardie` non rilanciato: dopo la sua corsa sono cambiati solo degli «it» di t04, già coperti dalle guardie mirate.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<5 file>"`: VERDE (06:15:33-06:16:49; area, residui, chiavi i18n, dati, tsc -b 0 errori, fixture QA).

## Checklist

1. **Test rosso prima del fix:** n.a. Nessuna logica cambiata; le guardie dei testi sono già scritte e girano su tutti i file.
2. **Stringhe in entrambe le lingue:** sì. L'inglese resta la chiave; l'italiano c'è per tutte le 179 voci.
3. **Nomi inglesi nell'interfaccia italiana:** sì. Distanze in metri, niente ft, lb o miglia (guardia verde). Restano in originale solo i nomi già in originale (abrikandilu, aghash, barghest, gancanagh, gargoyle, jann, kelpie, kholo, mimic, myceloid, nucol, ovinnik, poracha, qarna, shae, shriezyx, ugothol, azuretzi, bogwid, brimorak, catrina, caligni, dero, cytillesh).
4. **Slug e `_id`:** n.a. (nessun registro).
5. **Livello:** n.a.
6. **Righe inerti nel pannello situazionale:** n.a.
7. **Dati calcolati salvati:** n.a.
8. **Desktop e mobile:** le stesse stringhe passano per la stessa funzione di resa. Le ricette sotto coprono 1440 e 375.
9. **Doppia applicazione:** n.a.
10. **Il report dice quello che fa il codice:** sì. I conteggi vengono dall'estrattore e dagli script di confronto.
11. **Regola dal manuale:** n.a. per le regole. Gli errori dei dati sono confrontati con il Monster Core 1 e 2 (tabelle sopra).
12. **Advisor:** consultato prima della PR (sezione «Advisor»). Non consultato prima di scrivere: in quel momento lo strumento non era tra quelli della sessione.
13. **Estensione ad altri oggetti:** sì per FL-4: grep su tutto il repo, nessun altro «legato all'anima».
14. **Test di tutta l'area:** sì. Ho lanciato i test che leggono i `creatures-*-texts` (`creatureTextSources`) e le guardie di glossario e nomi.
15. **Tutte le strade dello stesso dato:** sì.
    - Rimandi «Effetto:» controllati da `creatureTextEffettiIt` (verde).
    - I nomi nel testo coincidono con le intestazioni (`abilityNameIt`), salvo le incoerenze segnalate sopra.
16. **Collisioni e doppioni:** sì. «Nessuna chiave in due file» è verde (`creatureTextGuards`); l'estrattore esclude i testi delle altre cartelle e quelli già visti.

## Test visti rossi prima del fix

- `glossarioVietati`: 6 violazioni «status» in t04 (voci 1, 34, 41, 96, 103, 170). Corrette in «di stato» (commit `81ebe3af0`), poi verde.

## Da ricontrollare nel browser

Archivio del GM in italiano (`/gm/monsters`, lingua italiana), a 1440 e 375. Nessuna fixture: sono creature dell'archivio.

- **Abrikandilu** (prima creatura del lotto).
  - Passi: cerca «Abrikandilu» e apri la scheda.
  - Atteso in Devastare: «L'abrikandilu esegue due Colpi di artiglio contro un oggetto incustodito o uno specchio impugnato.»
  - Atteso in Morso Ripugnante: contiene «tiro salvezza di Volontà CD 21» e «penalità di stato di –1 alle prove basate sul Carisma», finisce con «Effetto: Morso Ripugnante».
- **Cacciatore Caligni** (Caligni Hunter).
  - Passi: cerca «Cacciatore Caligni» e apri la scheda.
  - Atteso in Comando Circondante: «(Uditivo) Ogni furtivo caligni entro un'emanazione di 9 m dal cacciatore può fare un Passo. Ogni furtivo può beneficiare di Comando Circondante solo una volta per round.»
- **Orso Mannaro** (Werebear).
  - Passi: cerca «Orso Mannaro» e apri la scheda.
  - Atteso in Cambiare Forma: inizia con «(Concentrazione, Polimorfismo, Primordiale) Umano Taglia Media Mischia pugno +13 Danni 1d4+7 contundenti Orso Grizzly Velocità 10,5 m Il licantropo assume…». Il dado 1d4+7 deve restare cliccabile.
- **Leone di Pietra** (Stone Lion).
  - Passi: cerca «Leone di Pietra» e apri la scheda.
  - Atteso in Abitare un Recipiente: contiene «Resistenze fisiche 5 (tranne contundenti), Velocità 9 m» e «Distanza palla di pietra +13 (incremento di gittata 9 m), Danni 2d4+7 contundenti».
  - Atteso in Recipiente Vincolato: «un oggetto con 50 Punti Ferita (Soglia di Rottura 25)».
- **Folletto** (Pixie).
  - Passi: cerca «Folletto» e apri la scheda.
  - Atteso in Spargere Polvere di Folletto: contiene «Ammaliamento (Emozione, Incapacitazione, Mentale)», «Perdita di Memoria (Mentale)», «incantesimo Sonno di 3° rango» e «Sottomissione (Mentale, Non letale) Il bersaglio subisce 4d6 danni mentali».
- **Magister Dero** (Dero Magister), ultima creatura del lotto.
  - Passi: cerca «Magister Dero» e apri la scheda.
  - Atteso in Medicina Dero: «…curando sé stesso o un alleato a portata per 2d8+10 Punti Ferita. Per 1 ora il bersaglio ha debolezza ai danni taglienti 2 ed è immune a Medicina Dero. Effetto: Medicina Dero».
- **FL-4, soulbound** (QA n237).
  - Passi: in `/gm/monsters` cerca «Homunculus» e apri «Homunculus Vincolato all'Anima» (Soulbound Homunculus).
  - Atteso: il nome è «Homunculus Vincolato all'Anima», non «Legato».
  - Passi: cerca «Death Coach» (Book of the Dead; il nome della creatura non ha una resa italiana) e apri la scheda. Se la creatura non è nell'archivio del GM, la riga non si può fare e va segnalata così.
  - Atteso: la capacità Soulbound Gallop si intitola «Galoppo Vincolato all'Anima».
  - Passi: in una scheda del giocatore, Inventario → aggiungi oggetto → cerca «Bambola della Guardia Candida» (Bleachguard Doll) e apri il dettaglio.
  - Atteso: la descrizione dice «bambola vincolata all'anima» quattro volte (una nel paragrafo sul creatore, tre nell'ultima attivazione) e mai «legata». Conteggio corretto in fix-fl-t04 (QA n238): prima diceva tre.

## Non verificato

- Nessuna verifica nel browser; `qa:lingua-layout` non lanciato.
- Non ho reso con `actionTextIt` le azioni di tutte le 81 creature (in T3 c'era lo script `fascia.mjs`). Le guardie confermano che ogni chiave è unica e non orfana, ma non che la scheda mostri ogni azione in italiano.
- Se Death Coach (Soulbound Gallop) è nell'archivio del GM: non verificato. Il file della creatura è `src/data/pf2e/book-of-the-dead-bestiary/death-coach.json`.
- Non lanciati la suite completa, `test:isolated` per intero (solo i tre test delle chiavi orfane) e gli audit: sono controlli del coordinatore.

## Advisor

1 consultazione, prima della PR (dopo traduzione, FL-4 e report già committati o scritti). Ha portato:
- FL-4 controllato anche dal lato inglese (tutte le chiavi «Soulbound»), con la creatura di Soulbound Gallop (Death Coach) e il nome dell'oggetto (Bambola della Guardia Candida) nella ricetta;
- il confronto dei termini con le rese esistenti: `strikeNameIt` (Braccio Lancia), `TRAIT_IT` (fey = Fata, unholy = Empio: avevo scritto «folletto» e «Sacrilego»), counteract = controbilanciare (prevalente);
- la Tigre Mannara riallineata al gemello di T3 («Animale»);
- le formule di T1-T3 (minuscola dopo «Successo:»/«Fallimento:», «tiro per i danni»);
- il report corretto: orari presi da `git log`, caratteri rimisurati dopo le correzioni, nessun segnaposto.

## Lezione nuova / Candidato strumento

- Candidato strumento (già proposto in T1-T3): un'opzione `--glossario` di `extract-mc-texts.mjs` che stampi i nomi italiani dei Colpi (`strikeNameIt`), dei tratti (`TRAIT_IT`), delle azioni e degli incantesimi citati, più i gemelli per testo. In T4 «folletto» al posto di «fata», «Sacrilego» al posto di «Empio» e «braccio a lancia» non li ha visti nessuna guardia.
- Candidato strumento: una guardia sui `creatures-mc-texts` che segnali la maiuscola dopo «Successo:»/«Fallimento:» (convenzione di T1-T3, non controllata). Quella dell'articolo attaccato dopo l'esito ora c'è (revisione della PR #470).
- Lezione: una sostituzione fatta a mano su molte voci («Successo: La» → «Successo: la») va riletta con un grep sul risultato. Qui aveva mangiato lo spazio in 32 punti e nessuna guardia lo vedeva.

## Revisione della PR #470 (0 alte, 1 media, 1 bassa)

Correzioni sul branch, solo con Edit; nomi approvati dall'utente il 2026-12-04, riferiti dal coordinatore.

- **M1 (media), spazio mancante dopo l'articolo:** 32 punti in t04, tutti subito dopo l'etichetta dell'esito («lacreatura» ×23, «ilbersaglio» ×8, «lavoce» ×1, in 12 voci). Erano un resto della sostituzione che ha messo la minuscola dopo «Successo:»/«Fallimento:». Corretti in «la creatura», «il bersaglio», «la voce».
  - **Guardia nuova:** in `creatureTextIssues` (`src/utils/creatureTextGuards.ts`) il controllo `(Successo|Fallimento)( critico)?: (il|la|lo)[a-zà-ù]`. Gira su tutti i file `creatures-*-texts`, `creatures-mc-texts` compreso, attraverso il test «tutti i lotti»; c'è anche un test con esempi giusti e sbagliati in `creatureTextGuards.test.ts`.
  - **Provata sul testo vecchio:** sul t04 del commit `a9d999024` segnala 12 voci, sul nuovo 0. Oggi nessun altro file la fa scattare.
  - Limite: una parola vera che inizia con «la/lo/il» subito dopo l'esito («Successo: lancia…») la farebbe scattare per errore; oggi non ce ne sono.
- **B1, Seguire Tracce:** il nome dell'azione è «Seguire Tracce».
  - Cacciare la Preda in t04 (Orso Mannaro), nel gemello di t03 (Cacciatore Athamaru) e in `lotto-1` del bestiario: «sta seguendo con Seguire Tracce», e «per Seguirne le tracce» diventa «per Seguire Tracce della preda».
  - Senza Tracce dell'hodag (`lotto-1`): «per Seguire Tracce di un hodag».
  - Oggetti: `equipment-combat.it.json`, la sciabola («[[/act track]]{Seguire Tracce} delle creature»), e `equipment.it.json`, la bussola d'osso, il tracciatore spettrale e le lenti dell'incenso (4 punti).
  - Incantesimi (seconda richiesta del coordinatore): `spells.it.json:2854` (`e4vxRJ4sjUXMEIGP`), «riuscire automaticamente a Seguire Tracce della creatura».
  - Grep finale (`seguir(e|ne) le tracce`, senza maiuscole, su `src` tranne `src/data/pf2e`; `src/i18n` compreso): non resta nessun «Seguire le Tracce» scritto come nome dell'azione. Restano 8 «seguire/seguirne le tracce» in minuscolo e in senso comune, lasciati così: `actions.it.json:563`, `equipment.it.json:8237, 8390, 8720`, `feats.it.json:10587`, `spells.it.json:2291, 3226`, `heritageDescriptionsItParts/part2.ts:74`. Dopo la correzione: `creatureTextGuards`, `nomiDuplicati` e `glossarioVietati` verdi (3 file, 56 test); `test:guardie` non rilanciato, come chiesto dal coordinatore.
- **Skip Between:** in `lotto-1`, nei due sahkil, «Passare Oltre» diventa «Saltare Altrove», come l'intestazione. Il refuso «sakhil» dell'italiano è corretto in «sahkil». Resta solo nell'«en», che è la chiave.
- **Counteract:** in `creatures-summon-texts/lotto-4.it.json` (Morsi dello Sciame) «prova di controbilanciamento», «rango di controbilanciamento» e «modificatore di controbilanciamento». Nella Percezione dell'Entropia di t04, «prova di controbilanciare» diventa «prova di controbilanciamento». Non ho toccato il «contrasto» di senso comune in d01, né i file fuori dalle creature (giro a parte).
- **Nomi approvati:**
  - gli 8 termini nuovi restano come nel file;
  - Flash Web (Shriezyx): l'intestazione in `creatures-bestiary-texts/lotto-2.it.json` è ora «Ragnatela di Carne». Il testo della capacità non cita il nome, quindi non c'erano altri punti da cambiare;
  - Play the Pipes (Satiro): l'intestazione in `lotto-1` è ora «Suonare il Flauto». In t04 diventano «Quando il satiro Suona il Flauto…» e «suonati dal flauto di Pan di quel satiro».
  - Il grep di «Cornamuse/cornamuse» nei file delle creature dà 0 risultati. Restano le cornamuse degli oggetti e dei background, che sono davvero cornamuse.
- **Glossario:** riga «lotto T4» in `docs/GLOSSARIO-IT.md`, dopo T3. Contiene gli 8 termini, Ragnatela di Carne, Suonare il Flauto e le rese di Track, Skip Between e counteract.

Controlli dopo la revisione:
- le stesse 10 guardie mirate: 92 test verdi (uno in più, quello della guardia nuova), con `creatureTextGuards`, `nomiDuplicati` e `glossarioVietati`;
- `npm run test:guardie` (sul commit `c80b83b3b`): «tutto verde in 210 s»: principale 63 file in 145 s, audit in 48 s, isolati in 16 s. `git status` pulito dopo la corsa.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<10 percorsi>"`: VERDE. 12 file nell'area; tsc -b 0 errori; eslint 0 problemi su 2 file; fixture QA e test dei file cambiati verdi.

## Misure finali

- **Tempi** (4/12):
  - inizio 05:53;
  - estrazione committata alle 05:54:10;
  - preparazione (nomi, gemelli, manuale) e traduzione: commit alle 06:05:52, cioè 12 minuti dall'estrazione;
  - FL-4 committato alle 06:06:18;
  - guardie mirate e correzione «di stato» (commit 06:08:24);
  - `test:guardie` dalle 06:08 alle 06:12 circa (212 s);
  - allineamento dopo l'advisor: commit 06:14:20;
  - poi `check:delegato`, report e PR.
- **Caratteri:** 55.232 inglesi → 62.262 italiani.
