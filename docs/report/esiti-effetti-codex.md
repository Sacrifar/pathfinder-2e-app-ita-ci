# Esiti degli effetti, rilievi 6–9

30 dicembre 2026 · `doppio-2-codex` · `claude/codex-controlli-generali` · base di lavoro `7973b8a42`

Chiusi B1840–B1843 del [registro](../BUG-REGISTRO.md), tutti di gravità media nel [rapporto di partenza](controlli-generali-codex.md). Tolte da `generali/noti.ts` sette eccezioni sugli esiti. Restano distinti i confronti strutturali del rilievo 5. Nessun dato Foundry modificato.

## Test visti rossi prima del fix

`src/certificazione/generali/regole.test.ts` › «conserva tipo e destinazioni dei modificatori delle condizioni e della libreria». Con le sette eccezioni rimosse e il codice dell’app di partenza il confronto ha restituito tutte le sette differenze.

| Rilievo | Prova e risultato rosso | Esito dopo la correzione |
| --- | --- | --- |
| 6 · B1840 | Guerriero 10, Emblazon Energy sul pugnale. Sul fondo rimaneva +1d4 fuoco. | 1d4+3 perforante. In superficie resta anche il fuoco. |
| 7 · B1841 | Mago 10, Palla di Fuoco al 3°. Con ciascuno dei quattro gradi del Sereno restavano 6d6. | 6d6−6 fuoco in tutti e quattro i casi. |
| 8 · B1842 | Minotauro Grande, pugno 1d4+4. Ingrandire a Grande dava 1d4+6. | 1d4+4, portata invariata, nessun Maldestro aggiunto. A Enorme resta 1d4+8. |
| 9 · B1843 | Solo 16 abilità ordinarie nel menu. | Con Navigazione e Pesca addestrate compaiono 18 scelte. Al 10° con alleato esperto si ottengono +14/+12 o +12/+14 secondo la scelta. |

Altri due rossi in `src/utils/esitiEffetti.test.ts` durante il riesame delle vie separate.

- «Element Embodied, fuoco» lasciava tre dadi di fuoco nella linguetta Forma. Ora scompaiono base ed extra di fuoco, resta il Colpo contundente.
- «Il tiro a parte sul critico e il Colpo Magico» mostrava 1d4 persistente sul critico di Ignition quando il danno iniziale era già 2d4−2. Ora il persistente è 1d4−1. Sott’acqua non viene offerto.

Le altre prove di contorno sono nate durante il lavoro, senza un passaggio rosso separato per ciascuna. Due aspettative di prova sono state corrette confrontando le fonti. La posizione Assume Earth’s Mantle legge la taglia in un modulo dedicato. Seguire l’Esperto ha due modificatori, competenza e circostanza, entrambi sulla stessa Sapienza.

## Regole e lettori

### B1840 · Combattimento Acquatico

Player Core p. 437, [errata Paizo](https://paizo.com/pathfinder/faq) e [Archives of Nethys, Aquatic Combat](https://2e.aonprd.com/Rules.aspx?ID=2438). Il manuale locale precede la modifica alla gittata e agli attacchi a distanza. In `other-effects/effect-aquatic-combat.json` il criterio è «any part of the effect that's unrelated to fire still works». La runa Underwater fa eccezione sulla propria arma, come specifica `equipment/underwater.json` (Rage of Elements, «its fire functions underwater as well»).

| Posizione sulla carta | Fuoco proprio | Incremento | Resistenze e Impreparato senza nuoto |
| --- | --- | --- | --- |
| Sott’acqua, anche vecchia carta senza scelta | escluso salvo runa | metà salvo runa | sì |
| Solo bersaglio sott’acqua | invariato | metà salvo runa | no |
| Solo attraversamento | invariato | intero | no |
| Carta spenta | invariato | intero | no |

La spunta di circostanza −2 resta sul tiro contundente o tagliente che passa nell’acqua. Nessuna seconda riga nel pannello situazionale. La nuova scelta è sulla carta. Il vincolo sull’uso di azioni con tratto fuoco resta al tavolo.

Su 545 file grezzi della libreria, 4 carte hanno `DamageDice` o `FlatModifier` con tipo fuoco fisso (Funeral Flames, Sun’s Fury, Flaming Star – Weapon, Oath of the Devoted). Altre 10 hanno il tipo indiretto. Otto offrono fuoco nel ChoiceSet (quattro Energy Mutagen, Conduct Energy, Energized Cartridge, Energizing Rune, Emblazon Energy). Due leggono un valore esterno (Consume Energy e Helpful Tinkering). Conteggio delle fonti, senza assumere che tutte le regole grezze siano già automatizzate.

- `rangeToggles`, `weaponRange`, `activeRules` ed `effectLibrary` distinguono chi è immerso. `strikeData`, `pf2e-math` e `strikeDamageSources` seguono base, Furia, danni di classe, extra di regole, effetti e personalizzazioni fino alla riga e ai dadi.
- `conditionalDamage`, `damageBreakdown`, `weaponStrikeView` e `weaponOptionalModifiers` filtrano rune ed extra per tipo senza toccare l’inventario. `battleFormView` tratta i Colpi della forma. Prova mista con fuoco e freddo, runa Underwater e ritorno in superficie.

### B1841 · Mutageno Sereno

Player Core 2 p. 290 e quattro descrizioni in `equipment/`. Il passo decisivo è «per damage die to all weapon, unarmed attack, and spell damage». Le carte dell’effetto si fermano ai Colpi.

| Oggetto | File JSON | Esito in regole.test.ts |
| --- | --- | --- |
| Serene Mutagen (Lesser) | `serene-mutagen-lesser.json` | 6d6−6 |
| Serene Mutagen (Moderate) | `serene-mutagen-moderate.json` | 6d6−6 |
| Serene Mutagen (Greater) | `serene-mutagen-greater.json` | 6d6−6 |
| Serene Mutagen (Major) | `serene-mutagen-major.json` | 6d6−6 |

`mutagenRules` usa le stesse esclusioni della carta per fiala e Mutageno Perfetto. `spellRollModifiers` legge i dadi finali di ogni parte, conserva la cura e lascia intatte le quantità fisse. `spellFailurePersistent`, `spellTextRollFormulas`, `buildSpellRollData`, `SpellsPanel` e `SpellBrowserModal` coprono formule del testo, dettagli, tiri ed esiti separati. `magusSpellstrikeStrike` e `eldritchShotStrike` condividono il calcolo per gli incantesimi infusi. Il testo inglese della carta è integrato in `errataSystem`. Una nota bilingue segue lo svantaggio attivo.

**Confronto degli oggetti.** 74 oggetti con tratto mutageno in 22 famiglie. Le 65 carte di 20 famiglie corrispondono a 66 oggetti perché Prey Greater e Major condividono una carta. Restano senza carta nella libreria i quattro Martial Mayhem e i quattro Megaphone. Il controllo riguarda il testo completo rispetto alla carta. Non certifica tutte le azioni di ciascun oggetto.

- Otto oggetti parlano di penalità per dado. I quattro Bendy-Arm la limitano ad armi e attacchi senz’armi. Il grado Lesser è anche il controesempio dinamico sugli incantesimi.
- Il Bestiale esclude le rune Poderose dai propri attacchi (`alchemistPhysicalMutagens` e `pf2e-math`). Per Prey la reazione e le condizioni del nemico passano da `errataSystem`. Hydra ha un esito di Volontà dedicato. Per Drakeheart ed Energy si vedano anche le azioni in `mutagenActions`.
- Differenze di testo distinte da B1841 da tenere presenti al tavolo. Nei quattro War Blood le descrizioni degli oggetti specificano le CD 25/30/40/50 per rimuovere l’arma e la prova semplice CD 5 per le azioni di concentrazione. Le carte grezze riportano solo scelta e bonus. Nei quattro Juggernaut l’oggetto specifica anche il recupero dei PF temporanei dopo un minuto a PF pieni. Nessun automatismo aggiunto per queste condizioni.

### B1842 · Ingrandire

Player Core p. 329 e `spells/spells/rank-2/enlarge.json`, «This spell has no effect on a Large or larger creature». Il 4° rango sposta la soglia a Enorme. Al 6° si sceglie una delle due versioni. `activeRules` calcola la taglia prima dell’incantesimo escludendo le sue copie, poi filtra insieme regole e opzioni di tiro. La carta resta salvata. Il controllo raggiunge danni, portata e condizioni derivate.

Cinque file grezzi hanno `CreatureSize`. Solo Ingrandire perde tutti gli effetti. I tre Applereed modificano la taglia di un passo senza allungare la portata. Assume Earth’s Mantle applica il limite di taglia con `characterSize` e `strikeReach` e conserva gli altri benefici. Per questo nella libreria elaborata restano quattro carte con la regola diretta. Prove con ascendenza, mutageno, posizione e bersaglio già Enorme.

### B1843 · Seguire l’Esperto

Player Core p. 438 e `actions/exploration/follow-the-expert.json`, «the associated skill check, even if you're untrained». Solo `other-effects/effect-follow-the-expert.json` ha la scelta generica `lore`. `EffectLibraryPicker` usa le voci di `sheetSkillDefinitions` per offrire le singole Sapienze. `effectChoiceLabels` ed `effectDescribe` mostrano il nome localizzato. `recalcEffects` riconosce l’abilità selezionata anche per il grado di competenza. L’identificativo conserva il soggetto indipendentemente dalla lingua. In `EffectLibraryPicker.choiceFacts.dom.test.tsx` la scelta Pesca si conserva alla rilettura della scheda in entrambe le lingue.

## Verifiche

- Vitest mirato, massimo due processi e cache disattivata. Ricerca per import dei lettori interessati e per nomi e identificativi nei test. 93 file, 1.917 prove verdi in 155,88 s. Inclusi `regole.test.ts`, `esitiEffetti.test.ts`, selettore DOM, intervalli di gittata, forme, danni, mutageni e incantesimi. Nessun giro del banco.
- API TypeScript, diagnostica sintattica e semantica limitata ai 34 file TS/TSX cambiati, zero errori con il contesto di tipi del progetto. Caricando solo un sottoinsieme dei tipi appariva TS2550 su una chiamata preesistente a `replaceAll` in `errataSystem.ts`. Il controllo con il contesto del progetto l’ha escluso.
- test:guardie: **rosso alla sola esecuzione** con `--skip-audit` (646 s). Principale 6.367 verdi, 33 saltati e un rosso in `src/utils/importCycles.test.ts`. Isolati 15 verdi. Il nuovo riferimento da `activeRules` a `characterSize` allargava un ciclo. Ho spostato la funzione accanto al lettore delle regole in `activeRules` e mantenuto l’esportazione pubblica da `characterSize`, senza cambiare la lista dei cicli ammessi.
- Dopo la correzione, 351 prove verdi in 21 file (76,94 s), inclusi i 9 casi di `importCycles.test.ts`, i lettori della taglia, i quattro rilievi e il registro. Nessuna seconda esecuzione delle guardie.
- `check:delegato` senza audit, con `--no-tsc` e l’elenco dei 36 file assegnati. Esito finale del comando riportato di seguito.

```text
check:delegato — 36 file cambiati
OK   area: tutti i file cambiati sono nell'area consentita
OK   residui: nessun .skip/.only/debugger/console.log/file sonda
OK   stili: nessun !important nuovo
OK   misure CSS: nessun .css cambiato
OK   sezioni di consegna: «Checklist», «Test visti rossi prima del fix» e test:guardie presenti nel report
OK   @import remoti: nessuno nei .css cambiati
OK   chiavi i18n: en.ts e it.ts allineati
OK   dati: src/data/pf2e/ intatto
OK   eslint: 0 errori e nessun avviso nuovo su 34 file (1 avvisi già sulla base)
OK   fixture QA: src/utils/qaFixtures.test.ts verde
OK   test dei file cambiati (config principale): 46 file verdi
NOTA tsc: SALTATO (--no-tsc)
ESITO: VERDE
```

## Checklist

1. **Sì per i quattro difetti.** Sette differenze sul codice iniziale e due rossi aggiuntivi, dettagli sopra. Le altre prove ampliano la copertura.
2. **Sì.** Chiavi in `en.ts` e `it.ts`. Menu delle Sapienze provato nel DOM in entrambe le lingue.
3. **Sì nei casi provati.** Navigazione e Pesca usano il dizionario della scheda.
4. **Non applicabile.** Nessun nuovo registro di talenti o oggetti. Carte identificate tramite la libreria e rune tramite i valori delle armi.
5. **Non applicabile alle soglie.** Nessun nuovo sblocco di livello. La taglia si rilegge senza cancellare la carta.
6. **Sì.** Nessuna riga aggiunta al pannello. Copertura in `rangeEffetti.test.ts`.
7. **Sì.** Danni e rune filtrati nella proiezione. In superficie la stessa arma conserva tutti gli extra.
8. **Parziale.** Lettori di scheda condivisi, selettore montato nel DOM. Verifica visiva indicata sotto.
9. **Sì nei casi provati.** Le vie di forma e di incantesimo infuso non passano due volte per la sottrazione. La competenza e il bonus di circostanza finiscono su una sola Sapienza.
10. **Sì.** Conteggi dal catalogo e dai risultati Vitest. I limiti sono riportati separatamente.
11. **Sì.** Regole, fonti, testi determinanti e casi limite nelle sezioni B1840–B1843.
12. **Sì.** Il riesame ha fatto emergere il fuoco della forma e il persistente sul critico di Ignition.
13. **Sì.** Quattro gradi del Sereno provati. Nessuna estensione della penalità di incantesimo al Bendy-Arm.
14. **Sì.** Selezione per import e ricerca testuale, inclusi i controlli precedenti. Per il rilievo 9 il menu si costruisce con le Sapienze reali e si misurano entrambi i totali.
15. **Parziale.** Lettori indicati sopra, compresi attacchi, formule, finestre dei dadi e persistenti. Nessuna certificazione delle opzioni manuali di ogni classe.
16. **Sì nei casi provati.** Nessuna scelta generica che assegni il bonus a tutte le Sapienze. Nessuna nuova chiave di salvataggio globale. Le scelte sono associate alla singola istanza.

## Da ricontrollare nel browser

A 1440 e 375 px in italiano e inglese, aprire la libreria da +Bonus e confrontare carta, scheda e finestra dei dadi.

- Selezionare le tre posizioni di Combattimento Acquatico con arma infuocata, poi spegnere la carta. Verificare anche la leggibilità delle etichette.
- Attivare Mutageno Sereno, verificare Palla di Fuoco e il persistente di Ignition, poi sopprimere lo svantaggio.
- Sul minotauro scegliere Grande ed Enorme e verificare danno, portata e Maldestro.
- Con due Sapienze scegliere Pesca in Seguire l’Esperto, ricaricare e controllare il bonus e la traduzione della carta.

## Non verificato

Nessuna prova visiva su browser o dispositivo reale. Nessuna simulazione di tutti i possibili incroci tra capacità, forme, oggetti e classi. Le differenze testuali degli altri mutageni sono un confronto di catalogo, senza simulare le singole azioni al tavolo. Come richiesto, esclusi suite, build, `tsc -b`, audit e giri del banco.

## Ritocco 1

Base `101c22ad5`, 30 dicembre 2026. Riprodotti i tre bloccanti e i due seguiti richiesti. B3 è diviso in due voci del registro perché gli attacchi magici usano la finestra dei dadi, mentre i Colpi di forma partono dalla linguetta Forma. S3–S7 rimangono al coordinatore.

### Test visti rossi prima del fix

Prima delle modifiche all'app, 11 prove rosse fra `esitiEffettiRitocco.test.ts` e `BattleFormTab.damageType.dom.test.tsx`, più una in `useDiceRollerOutcome.test.tsx` nella configurazione isolata.

| Registro | Caso del revisore | Rosso sulla base | Verde dopo la correzione |
| --- | --- | --- | --- |
| B1844 · B1 | Ignition a distanza, Sereno Moderato, due 1 su 2d4−2 | 0 sia con risultati 3D sia nel tiro ordinario | 1 al successo, 2 al critico. Il critico era già corretto. Minimo una volta anche per l'attacco magico infuso con due tipi |
| B1845 · B2 | Drake Rifle (Fire), Emblazon Energy freddo, tiratore immerso | Riga vuota in IT e EN, tiro vuoto | 1d4 freddo anche nella finestra, raddoppiato sul critico. Con runa di freddo 1d6+1d4. Nessun fuoco persistente |
| B1846 · B3 | Hydraulic Push, attacco +7 | Nessuna spunta in ciascuna delle tre posizioni | Una spunta −2 di circostanza, primo attacco +5, secondo +0 con la penalità per attacchi multipli |
| B1847 · B3 | Forma Animale, scimmia di 3° rango | Pugno +14 senza scelta nelle tre posizioni | +12 col modificatore selezionato. Il pulsante invia 1d20+12 e la spunta si spegne. Con −1 di circostanza preesistente si arriva ancora a +12 |
| B1848 · S1 | Forma di Insetto, ragnatela del ragno | Con un estremo immerso incremento 6 m, massimo 36 m | Incremento 3 m, massimo 18 m. A 4,5 m attacco +11 anziché +13. Il solo attraversamento mantiene +13. Gittata massima fissa invariata |
| B1849 · S2 | Fattucchiera 16, Spiritual Secret prima di Palla di Fuoco al 3° | Sott’acqua formula vuota | 6d6 spirito, come in superficie. Guarire conserva il tipo della cura |

### Regole e lettori

- [Player Core p. 406](https://2e.aonprd.com/Rules.aspx?ID=2301), Player Core 2 p. 290 e `spells/spells/cantrip/ignition.json`. Il minimo riguarda il danno dell’attacco dopo le penalità, prima della moltiplicazione. `GlobalDiceDisplay` identifica il tiro iniziale. `useDiceRoller` e `rollFrom3DResults` condividono il controllo. Restano esclusi d20, cure, danni separati e magie senza attacco. Per il danno infuso `optionalRollStore` distingue le magie senza tiro per colpire e `splitSpellDamage` considera insieme le componenti dell’attacco.
- [Player Core p. 437 con errata](https://2e.aonprd.com/Rules.aspx?ID=2438), `other-effects/effect-aquatic-combat.json`, `equipment/drake-rifle-fire.json` e `feat-effects/effect-emblazon-energy.json` («The weapon deals an extra 1d4 damage of that type»). `pf2e-math` distingue la base soppressa da un’arma priva di danno. `strikeDamageSources`, `damageBreakdown` e `weaponStrikeView` mantengono gli extra indipendenti fino a riga, tiro e critico.
- Player Core pp. 336, 339 e 437, descrizioni di Hydraulic Push, Animal Form e Insect Form. `aquaticAttack` riusa la spunta di `weaponRange` e le esclusioni dei Colpi ordinari. `buildSpellRollData` la assegna all’attacco magico. `battleFormView` calcola la differenza di penalità e usa lo stesso fattore di gittata delle armi. `BattleFormTab` mostra la scelta locale. Nessuna riga aggiunta al pannello situazionale.
- `feats/archetype/seneschal/spiritual-secret.json` («it deals spirit damage instead of its normal type»). È bastato applicare la conversione del tipo al ramo del danno prima del filtro in `spellRollModifiers`, anche per le alternative in `spellTextRollFormulas`. Nessuna eccezione per Palla di Fuoco o per il talento.

### Confronto senza le quattro carte

**0 differenze su 336 casi.** Stessa prova temporanea prima e dopo, stessi dati di gioco. Confronto delle impronte SHA-256 dei risultati ordinati per ciascuno dei tre gruppi. Nessun confronto tra estrazioni casuali.

- 84 armi, una ogni 13 del catalogo più casi espliciti, alternando nessuna runa e rune di fuoco e freddo. Confrontati attacco, riga IT/EN, formula, tipi dei gruppi di dadi, danni extra e piano del critico.
- 58 viste di forma con Colpi, confrontati tutti i campi dei Colpi.
- 194 coppie incantesimo/rango, campione delle magie con formula ai ranghi iniziale e 10. Confrontati danni, persistenti, valore di attacco, identificativi delle spunte e piani normale, doppio e triplo.

Il campione misura la parità per questi ingressi. I 518 confronti del revisore sono una misura distinta.

**Estensione del controllo B3.** Dei 74 JSON di incantesimo con tratto attacco sotto `spells/spells`, 19 indicano direttamente almeno una parte contundente o tagliente nel campo del danno. Altri due lasciano il tipo al giocatore. La prova in `esitiEffettiRitocco.test.ts` ha mostrato una spunta mancante per il tipo scelto al tiro. Il caso con tipo fisso Slashing Gust era già verde dopo B3.

| Trucchetto | Fonte e scelta | Risultato atteso |
| --- | --- | --- |
| Gouging Claw | `cantrip/gouging-claw.json`, «your choice of 2d6 slashing damage or 2d6 piercing damage» | Spuntare solo per il tagliente |
| Telekinetic Projectile | `cantrip/telekinetic-projectile.json`, «bludgeoning, piercing, or slashing damage» | Spuntare solo per contundente o tagliente |

Una sola spunta per tiro. Se la formula ha già il tipo definitivo, per esempio dopo conversione in spirito, si usa quello. Il giocatore dichiara attraversamento e tipo quando i dati non lo determinano.

### Checklist del ritocco

1. **Sì.** Rossi elencati sopra per ogni punto richiesto. Le verifiche di contorno coprono anche i casi già corretti.
2. **Sì.** Condizione nuova in `en.ts` e `it.ts`. Verificata anche la spunta della forma in italiano e inglese.
3. **Sì nei casi provati.** Controllate entrambe le righe dell’arma e il testo del tiro di forma.
4. **Non applicabile.** Nessun nuovo registro di talenti o oggetti. I due trucchetti usano il nome di catalogo.
5. **Non applicabile.** Nessuna nuova soglia di livello o scelta salvata.
6. **Sì.** La penalità è selezionabile sul tiro, senza voci informative duplicate nel pannello.
7. **Sì.** Nessuna modifica dell’arma salvata, delle rune o dei dati grezzi.
8. **Parziale.** Componenti condivisi e DOM della forma, nessuna prova visiva su dispositivo.
9. **Sì.** Una sola penalità per tiro. Il −2 non si somma a un −1 di circostanza già applicato. Minimo verificato anche con due tipi.
10. **Sì.** Confronto distinto dal campione della revisione.
11. **Sì.** Fonti indicate nelle sezioni precedenti.
12. **Sì.** Il controllo delle varianti dei trucchetti ha fatto emergere le scelte di tipo.
13. **Sì.** I due casi con danno a scelta e il loro fondamento sono elencati separatamente.
14. **Sì.** Test individuati per import dei lettori interessati, nomi e identificativi.
15. **Parziale.** Riga, pulsanti della forma, formule, risultati del tiro e ricalcolo 3D. Nessun lancio fisico sul browser.
16. **Sì nei casi provati.** Controllati consumo e unicità delle spunte. Nessuna nuova chiave di persistenza.

### Da ricontrollare nel browser

A 1440 e 375 px in italiano e in inglese. Controllare il dado e il totale al successo e al critico con Ignition e il Sereno. Verificare che il Drake Rifle immerso mostri il solo freddo anche nella finestra dei dadi. Provare la spunta dell’attacco di Hydraulic Push e del pugno della scimmia, l’incremento della ragnatela e il tipo spirituale di Palla di Fuoco.

### Non verificato

Nessuna prova visiva nel browser né simulazione esaustiva delle combinazioni di classi e capacità. S3–S7 esclusi dal ritocco. Esclusi suite completa, build, `tsc -b`, audit e giri del banco.

### Verifiche del ritocco

- 90 file e 1.809 prove verdi (187,23 s), incluso il confronto temporaneo senza carte. Separatamente, le 6 prove isolate di `useDiceRollerOutcome.test.tsx` verdi.
- Dopo il controllo dei tipi a scelta, altre 169 prove verdi in 11 file (51,05 s), compresa la ripetizione del confronto sui 336 ingressi. Prova temporanea rimossa.
- Diagnostica con l’API TypeScript limitata ai 22 file TS/TSX cambiati, zero errori.
- test:guardie: **verde** in 530 s, unica esecuzione con `--skip-audit`. Principale 106 file, 6.368 prove verdi e 33 saltate. Isolati 3 file e 15 prove verdi.
- `check:delegato` senza audit, con `--no-tsc` e l’elenco dei 24 file interessati.

```text
check:delegato — 24 file cambiati
OK   area: tutti i file cambiati sono nell'area consentita
OK   residui: nessun .skip/.only/debugger/console.log/file sonda
OK   stili: nessun !important nuovo
OK   misure CSS: nessun .css cambiato
OK   sezioni di consegna: «Checklist», «Test visti rossi prima del fix» e test:guardie presenti nel report
OK   @import remoti: nessuno nei .css cambiati
OK   chiavi i18n: en.ts e it.ts allineati
OK   dati: src/data/pf2e/ intatto
OK   eslint: 0 errori e nessun avviso nuovo su 22 file (4 avvisi già sulla base)
OK   fixture QA: src/utils/qaFixtures.test.ts verde
OK   test dei file cambiati (config principale): 58 file verdi
OK   test dei file cambiati (config isolato): 1 file verdi
NOTA aspetto toccato (1 file): controlla a 1440 e 375 px (docs/CSS-MAPPA.md)
NOTA tsc: SALTATO (--no-tsc)
ESITO: VERDE
```

