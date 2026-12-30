# Risorse che si spendono e tornano, correttivi 4f1, 4f2 e 4f3

Prima il 4f1 (otto punti), poi il 4f2 (sei punti e tre difetti trovati nel 4f1), in fondo il 4f3 (quattro punti dalla revisione del 4f2).

## Esito

Fatti gli otto punti, ramo `claude/correzione-4f1`, base `daf3bdc2a`. Nessun push, nessuna PR.

| Commit | Gruppo |
|---|---|
| `f162daee4` | Riposo lungo, oggetti alchemici del giorno, Curare Ferite, Ferito (punti 1-4) |
| `2ed177279` | Ammaliatore: livello di ogni incantesimo e Captivating Intensity (punti 5-6) |
| `397c02adc`, `56f5006c6` | Contatori di Mago, Stregone, Oracolo e Fiale Versatili (punti 7-8) |

## File e comportamento

1. **Riposo.** `restUses.ts` (nuovo) ridà gli usi tenuti come spunta o come ora: Consume Thrall, schiavi evocati, tatuaggio runico e scambio di Living Lexicon, Soffio della Furia, Strain Mind, epiteti, cariche di Staff Nexus. `RestModal` riempie tutte le righe del pannello Risorse, anche quelle a scontro.
2. **Oggetti alchemici.** Il riposo toglie quelli di Alchimia Avanzata e Rapida. Quelli comprati restano, anche se è lo stesso elisir.
3. **Curare Ferite.** L'attesa finisce col riposo. Con Continual Recovery non c'è attesa (`getTreatWoundsCooldown`).
4. **Ferito.** Finisce se la notte porta ai PF pieni; altrimenti resta.
5. **Ammaliatore, livelli.** Ogni casella di Basic, Expert e Master Captivator Spellcasting dà l'incantesimo dal suo `minLevel`, che è già nei dati. Sotto quel livello la risposta resta salvata.
6. **Captivating Intensity.** Un uso in più per gli innati occulti di ogni talento con cartella `captivator`, tranne i due ranghi più alti aperti dal livello.
7. **Usi nuovi** e 8. **giù e su.** Una sola funzione, `applyClassResources` in `classResources.ts` (nuovo), con la formula di `updateFocusPool`, ora condivisa (`projectUses`). «Carica risorse classe» usa la stessa regola per le Fiale Versatili. Scroll Adept ha il numero giusto dal primo ricalcolo: il blocco incantesimi creato durante il ricalcolo prende subito il grado della classe.

**Campo nuovo.** `Character.dormantResources`: gli usi lasciati a un altro massimo. Dichiarato in `src/certificazione/contratti/stato.ts`, unica modifica ai contratti. Le schede senza il campo si aprono come prima, `migrateCharacter` scarta le voci rovinate.

**Codice tolto.** `getCaptivatorInnateSpells`, mai usata; le tre copie della ricostruzione delle risorse in `wizardBond`, `sorcererEvolutions` e `oracleExtras`.

**Effetto in più, voluto.** Chi cambia classe perde anche le righe della classe di prima (Drain Bonded Item su un Guerriero): la funzione comune toglie la riga quando la fonte esce dal piano, e il ricordo doveva comunque sparire.

Altri lettori controllati: `ResourcesPanel`, `RestModal`, `WizardModal`, `spendDrainBondedItem`, `alchemistVials`, `applyBardStudiousCapacity`, `processClassSpellExtras` (ricalcolo, `updateSpellSlotsForLevel`, vista della seconda classe), `prepareStoredCharacter`, `clearPreviousClassState`; per gli innati `InnateSpellsTab` e `restInnateUses`, che leggono il massimo già corretto.

## Regole

- Ferito: Player Core p. 447, finisce con Curare Ferite o ai PF pieni più 10 minuti di riposo.
- Curare Ferite: Player Core p. 242, immunità di 1 ora che comprende i 10 minuti della cura; Continual Recovery la porta a 10 minuti.
- Alchimia Avanzata: Player Core 2 p. 58, fino alle preparazioni successive.
- Ammaliatore: Impossible Magic pp. 92-93 e descrizioni JSON, ranghi da 1 a 9 ai livelli 4, 6, 8, 10, 12, 14, 16, 18, 20.
- Dalle descrizioni JSON: Superior Bond un uso in più; Scroll Adept 2 pergamene, 3 da maestro, 4 da leggendario; Greater Vital Evolution e Divine Effusion due volte al giorno; gli altri una.

## Scelte

- **Ferito (punto 4)**: scelta del coordinatore, scritta qui perché `docs/DECISIONI-UTENTE.md` non ha una sezione per le sue scelte.
- **Superior Bond tolto e ripreso**: scelta del coordinatore, si segue K5 come per la riserva di focalizzazione. Una risorsa che resta anche senza il talento tiene la spesa: 0/2, tolto 0/1, ripreso 0/2. Una risorsa nata tutta dal talento, tolta e ripresa, è piena. Cambiato un atteso mio del primo giro, in `classResources.test.ts` (1/2 → 0/2), e la stessa regola nelle sequenze di `ResourcesPanel.usiRicordati`. Tolto il campo `CustomResource.fromFeats`, mai uscito dal ramo. Visti rossi prima: 2 casi di `classResources` e la sequenza del Mago.
- **«Reset giornaliero»** e **«Reset incontro»** dimenticano anche le spese nascoste della loro frequenza.

## Comandi eseguiti

`check:delegato` senza `--audit` contro `claude/correzione-4d9`: verde (tsc 0 errori, ESLint 0 problemi su 22 file, `qaFixtures`, 28 file di test vicini ai file cambiati). Dopo sono cambiati solo report e mappa.

I lanci miei un processo e un fork per volta. test:guardie: non lanciato, vietato dal brief. Suite completa, giro intero e CI: non lanciati, vietati dal brief.

- Riposo: tutti i `RestModal*`, `longRest`, `restEndsEffects`, `treatWounds`, `conditionModifiers`, Alchimista, Runesmith, Negromante, Psichico, Exemplar.
- Ammaliatore: `captivator*`, `innateLevelChanges`, `generalActiveFeats`. Sequenze casuali con 600 casi e un altro seme.
- Contatori: `classResources`, `ResourcesPanel*`, `wizard*`, `sorcerer*`, `oracle*`, `bard*`, `resourceLevelChanges`, `stateRoundTrip`, `dormantSlots`, `recalcIdempotent`, `focusPoolLevelChange`. Sequenze casuali coi pulsanti veri, 250 casi per classe e un altro seme.
- Larghi: `qaFixtures`, `rawFeatsReads.audit`, `eccezioni`, `recalc*`, Creazione, seconda classe, cambio di classe.
- K5: 15 casi minimi di `stato.cert.test.ts` verdi, escluso il giro sui PG. In più, con un file temporaneo poi tolto, Mago con Superior Bond, Stregone e Oracolo di 20° con tre semi: verdi.

## Test visti rossi prima del fix

- `RestModal.usiDiClasse.dom.test.tsx`: 21 rossi su 27; gli altri 6 sono di non regressione.
- `captivatorSpellLevels.test.ts`: 14 rossi su 22.
- `classResources.test.ts`: 38 rossi su 66. Otto lo erano per un errore della prova (la riapertura riscrive gli `_id` in slug), corretto prima del fix; gli altri 30 per il difetto o perché il ricordo non esisteva ancora (cambio di classe, file rovinato). Aggiunti dopo e già verdi i 4 casi della fonte sospesa.
- Scroll Adept al primo ricalcolo: visto con una prova a parte, 2/2 al 15° e al 19°. Le righe nel test sono arrivate insieme al fix.
- `ResourcesPanel.usiRicordati.dom.test.tsx`: rimessa la vecchia formula del pulsante, 6 rossi su 6 fra quelli delle Fiale. Le sequenze di Mago, Stregone e Oracolo sono nate dopo il fix.
- Ordine dei ricordi: rosso in K5 («salti dormantResources»), poi corretto in `56f5006c6`.

## Checklist

1. Sì, con i limiti scritti sopra.
2. N.a., nessun testo nuovo a schermo.
3. N.a., nomi invariati.
4. Sì, ogni talento con slug e `_id`.
5. Sì, sotto e sopra la soglia, giù al 1° e ritorno, con riapertura.
6. N.a., nessuna spunta.
7. Sì, il campo nuovo è una spesa del giocatore, non un valore derivato.
8. Logica condivisa da desktop e telefono. Nessuna verifica visiva.
9. Sì, un secondo salvataggio non cambia gli usi (controllato a ogni passo delle sequenze).
10. Sì, conteggi presi dai lanci.
11. Sì, vedi «Regole».
12. Sì: K5 sulle tre classi ha trovato l'ordine dei ricordi; le sequenze casuali non hanno trovato altro.
13. Sì, l'uso in più vale per tutti i talenti Captivator perché così dice la descrizione.
14. Sì, elenco in «Comandi eseguiti». Nessun atteso esistente cambiato.
15. Sì, lettori elencati sopra.
16. Sì, una riga per `id`, posizione conservata.

## Da ricontrollare nel browser

- Mago di 14° con Superior Bond: spendere un Drain, scendere al 10°, risalire. Atteso 1/2.
- Alchimista: caricare le Fiale, spenderne due, alzare l'Intelligenza, premere «Carica risorse classe». Atteso un uso in più e due ancora spesi.

## Non verificato

- Nessun controllo nel browser vero.
- Le schede salvate mentre c'era il difetto tengono i numeri sbagliati fino al primo riposo: 1/3 può essere un difetto o due usi spesi, e la scheda non lo dice.

## Trovato e non corretto (fuori dagli otto punti)

- I servitori con Ferito non lo perdono col riposo (descritto nel 4f2).
- Corretti nel 4f2: Forestall Curse, «Reset giornaliero» con Studious Capacity, `inevitableReturnUsed`, trucchetti di Basic Captivator Spellcasting.

# Correttivo 4f2

Ramo `claude/correzione-4f2`, da `96d7db6dc` (Superior Bond come K5, ultimo commit del 4f1). Nessun push, nessuna PR.

| Commit | Punto | Che cosa cambia per il giocatore |
|---|---|---|
| `95d3a164f` | 1 | PF temporanei del Pacchetto personale: vale la fonte più alta, ognuna ha la propria spesa |
| `bd2aa1924` | 2 | Cambiare incantesimo a un oggetto già usato non ridà il lancio |
| `e9934954e`, `20019e257`, `04a22f8ac`, `3d85112b5` | 3 | La spesa di una fonte di focalizzazione tolta non passa a quella che arriva dopo, anche in Doppia Classe |
| `f10682402` | 4 | Una copia più bassa con un'altra risposta, poi tolta, non ridà l'uso speso |
| `c738f1ddd` | 5 | Il fallimento critico di Curare Ferite toglie prima i PF temporanei |
| `7c226775a` | 6 | Le caselle «incantesimo di 1° rango» non offrono più trucchetti |
| `9b4233699` | C1 | La riga di Forestall Curse se ne va con talento, livello o classe |
| `fb8ef46bd` | C2 | «Reset giornaliero» cancella anche la spesa nascosta di Studious Capacity |
| `d3a08ee4d` | C3 | Il riposo lungo ridà al Negromante le reazioni di Inevitable Return |
| `e4acdd608` | ciclo | Nessun cambiamento: `classResources.ts` torna un modulo foglia, `importCycles.test.ts` verde senza toccare la baseline |
| `1d2a31a07` | D1 | Curare Ferite: un'ultima cura nel futuro vale come adesso. Con Continual Recovery si cura subito, senza talento 50 minuti e mai di più |
| `05f579062` | D2 | Mago e Stregone come seconda classe hanno le righe del pannello Risorse, coi numeri del loro blocco |
| `106681b48` | D3 | Dedizione tolta e ripresa: i talenti rimasti nel piano non riprendono gli usi |
| `9aee2721e` | D4 | Il riposo lungo spegne l'uso extra di Bond Conservation |
| `6a337cec7` | D5 | Il riposo lungo libera le reazioni del Guerriero e le Tecniche Immortali del Monaco |
| `cab1a2839` | D2, D3 | Solo prove: le sequenze casuali provano anche la seconda classe e la Dedizione tolta |

D1-D5 sono i cinque punti di `correzione-4f2-aggiunte.md`. D3 è corretto in `resourceSourcePlan`, che `processInnateSpells` legge: lo stesso difetto c'era per i punti focalizzazione, e si chiude con la stessa riga.

I tre commit in più del punto 3 correggono il primo: in Doppia Classe l'elenco delle fonti spariva; a riserva di nuovo piena l'elenco cancellato rompeva K1; `focusPool` vuota era salvata con le chiavi in un altro ordine.

## 4f2: regole lette

- PF temporanei: Player Core p. 410, una sola fonte per volta; i danni tolgono prima quelli.
- Oggetti con una sola attivazione contata: GM Core p. 282.
- Focalizzazione: Player Core p. 298, un punto per incantesimo di focalizzazione, al massimo 3.
- Basic Captivator Spellcasting: Impossible Magic p. 92, incantesimo di 1° rango.
- Inevitable Return: né il JSON né Impossible Magic p. 31 scrivono una frequenza. È una reazione, e le reazioni tornano all'inizio del turno (Player Core p. 436): dopo una notte è di nuovo pronta.
- Bond Conservation: Player Core p. 203 e JSON uguali. L'uso extra va speso entro la fine del turno successivo, altrimenti si perde. Nessuna frequenza al giorno: la notte lo spegne.
- Reazioni del Guerriero: tornano a ogni turno (Player Core p. 436); quella in più di Tactical Reflexes arriva all'inizio di ogni turno (p. 148).
- Immortal Techniques: Player Core 2 p. 127, la prima volta in ogni round; i PF temporanei durano fino all'inizio del turno dopo.

## 4f2: dati salvati

- Campi nuovi: `hitPoints.customTempHp`, `spellcasting.focusSpentSources`, `focusPool.dormantNew`. Le schede senza si aprono con gli stessi numeri; i valori rovinati si scartano in `migrateCharacter` (i numeri negativi o con la virgola solo dal 4f3).
- Campo vecchio: `dormantStudiousCapacity: true` diventa una voce di `dormantResources`.
- `src/certificazione/contratti/stato.ts`: aggiunto `focusSpentSources` al parcheggio degli incantesimi. È l'unica modifica ai contratti.
- `scripts/qa/fixtures/O3S2-evocatore-eidolon-L5.json`: ha un punto speso, quindi riceve `focusSpentSources`. Nessun numero cambiato.
- `scripts/qa/fixtures/DC2-guerriero-mago-L5.json`: è un Guerriero/Mago, quindi riceve la riga di Drain Bonded Item (D2). È la sola scheda QA cambiata dai cinque punti.
- Una scheda Guerriero/Mago salvata prima, con la riga ancora presente, si apre con gli usi che aveva.

## 4f2: attesi esistenti cambiati

- `customEffectsLotto1b.test.ts`: tolto l'effetto da 5, 12 PF temporanei messi a mano restano 12 (prima 7). Con una sola fonte per volta quei 12 non sono dell'effetto.
- `treatWounds.test.ts`: il caso con 5 PF temporanei dà 18 PF e 0 temporanei (prima 13 PF).
- `fixQaN265F.test.ts`: più stretto, nella casella di 1° rango nessun trucchetto.
- `RestModal.risorse.dom.test.tsx`: il modello della riserva ora è esatto. Prima saltava il caso «una fonte sostituita da un'altra», che è il punto 3. Con 200 casi e un altro seme la regola vecchia del modello dava rosso su Bardo e Guerriero.
- `oracleExtras.test.ts`, `oracleSimpleFeats.featId.test.ts`, `bardFeatEffects.test.ts`: chiamano la funzione comune o hanno la classe nella scheda; stessi numeri attesi.

## 4f2: codice tolto

`initializeForestallCurseResource`; il conto a parte di Studious Capacity e il suo azzeramento in `RestModal`; in `featChoiceOptions` il caso speciale che aggiungeva i trucchetti al 1° rango (ora decide solo `fitsCantripChoice`); in `processInnateSpells` l'eccezione che saltava i talenti senza `planChoiceId`.

## 4f2: test visti rossi prima del fix

- Punto 1, `customTempHp.test.ts`: più di 25 su 33. Punto 2, `usoDopoLaScelta.dom.test.tsx`: 7 su 8.
- Punto 3, `focusPoolSources.test.ts`: 21; poi 9 su 49 in Doppia Classe. K1 «fuoco tagliato» rosso prima di `04a22f8ac`; `qaFixtures` 244 rossi prima di `3d85112b5`.
- Punto 4, `innateCopieRisposte.test.ts`: 4 su 5. Punto 5, `treatWounds.test.ts`: 7 su 24. Punto 6, `incantesimiPrimoRango.test.ts`: 13 su 29.
- C1, `classResources.test.ts` e i due file dell'Oracolo: 13 su 88. C2: 3. C3, `RestModal.usiDiClasse.dom.test.tsx`: 3.
- Ciclo: `importCycles.test.ts`, 1 su 9. D1, `RestModal.usiDiClasse.dom.test.tsx`: 6 (attesa di 3, 53, 120 e 170 minuti). D2, `classResources.test.ts`: 20 su 26; i 6 di Oracolo e Bardo erano già verdi.
- D3, `dedizioneTolta.test.ts`: 12 su 18, compresi il primo talento innato e il primo di focalizzazione provati. D4 e D5, `RestModal.usiDiClasse.dom.test.tsx`: 2 e 5.

## 4f2: comandi eseguiti

Un processo e un fork per volta. test:guardie: non lanciato, vietato dal brief. Suite completa, giro intero e CI: non lanciati, vietati dal brief.

- Sequenze casuali contro una regola scritta a parte: PF temporanei 700 casi, copie 500, riserva 250, contatori 150, riposo 250; semi diversi da quelli della CI.
- PF temporanei, Furia, effetti, innati, contatori, `rawFeatsReads.audit`: 45 file, 732 verdi.
- Oggetti, scelte del piano, Oracolo, Bardo, pannello Risorse, `eccezioni`: 86 file, 1326 verdi.
- `ArchetypeModals`, telefono, Creazione, migrazioni: 9 file, 754 verdi.
- Riserva, `stateRoundTrip`, `recalcIdempotent`, `resourceLevelChanges`, seconda classe: 19 file, 359 verdi.
- `qaFixtures`: 3479 verdi, 32 saltati.
- K5: i 15 casi minimi verdi sullo stato finale del punto 3. Con un file temporaneo poi tolto, Mago, Stregone, Oracolo e Bardo di 20°: verdi, prima di `04a22f8ac`. K1: 6 casi su 6 verdi.

Dopo il ciclo e i cinque punti, sullo stato finale:

- Classi, incantesimi, talenti concessi, Dedizioni, `eccezioni`: 117 file, 2306 verdi. Componenti, dati, `qaFixtures`, `importCycles`: 99 file, 5362 verdi, 32 saltati. `rawFeatsReads.audit`: 11 verdi.
- Sequenze casuali con seconda classe, Classe Doppia spenta e riaccesa e Dedizione tolta: 150 e 300 casi con due semi. Riserva di focalizzazione e riposo: 250 casi.
- K5: 15 casi minimi verdi. K1: i 6 casi sullo speso verdi (gli altri 20 no: comprendono il giro intero, vietato).
- `dedizioneTolta.test.ts` prova tutti gli archetipi: 58 talenti con un innato a usi contati e 36 che danno un punto focalizzazione.

## 4f2: checklist

1. Sì, numeri sopra. 2. N.a., nessun testo nuovo. 3. N.a., nomi invariati. 4. Sì, slug e `_id`. 5. Sì, giù al 1° e ritorno, con riapertura. 6. N.a., nessuna spunta.
7. Sì, i campi nuovi sono spese del giocatore. 8. Logica condivisa da desktop e telefono, nessuna verifica visiva. 9. Sì, un secondo salvataggio non cambia nulla (controllato a ogni passo delle sequenze).
10. Sì, conteggi presi dai lanci. 11. Sì, «regole lette». 12. Sì: il giro di critica ha trovato i tre correttivi del punto 3. 13. Punto 6: vale per ogni casella con un rango, provate una a una in `incantesimiPrimoRango.test.ts`.
14. Sì, attesi cambiati elencati sopra. 15. Sì, lettori in `docs/MAPPA-APP.md`. 16. Sì, una riga per `id`.

## 4f2: da ricontrollare nel browser

- Guerriero con Campfire Chronicler Dedication e Listener's Boon al 10° e al 14°: al 10° spendere il punto, togliere il primo Listener's Boon, salire al 14°. Atteso 1/1.
- Bacchetta generica usata: cambiare incantesimo. Atteso ancora 0 lanci.
- Guerriero/Mago di 9° della Teoria Magica Unificata: due Drain dal modale del Mago, poi Classe Doppia spenta e riaccesa. Atteso 5/5, 3/5, nessuna riga, 3/5.
- Guerriero di 5° con Captivator Dedication e Basic Captivator Spellcasting: lanciare l'incantesimo, togliere la Dedizione e riprenderla. Atteso 0/1.

## 4f2: non verificato

Nessun controllo nel browser vero. Le schede salvate mentre c'era un difetto tengono i numeri sbagliati fino al primo riposo.

## 4f2: trovato e non corretto

- **Servitori con Ferito.** `RestModal` applica ai servitori solo `applyLongRestToConditions`, che non toglie Ferito. Player Core p. 447: finisce con Curare Ferite, o ai PF pieni più 10 minuti di riposo. Un servitore che dopo la notte è ai PF pieni dovrebbe perderlo, come il personaggio (`endWoundedAtFullHP`).
- **Core Attunement.** Il testo permette un incantesimo di rango 2 o inferiore, poi 5 o inferiore, poi 6 o inferiore. Le caselle offrono solo il rango esatto, perché così filtrano i dati.
- **Fonte concessa che cambia genitore.** Un talento ripetibile di focalizzazione concesso, che passa a un altro genitore a un altro livello (`withGrantParent`), conta come fonte nuova: il punto arriva pieno.
- Unleash Psyche dopo la notte: corretto nel 4f3.
- La descrizione della riga di Forestall Curse è solo in inglese.
- Un incantesimo salvato con lo slug compare due volte nel menu della sua casella.
- «Reset giornaliero» resta spento se l'unica spesa della sua frequenza è nascosta.

# Correttivo 4f3

Ramo `claude/correzione-4f3`, da `ead24e103`. Nessun push, nessuna PR. Due rilievi e due preesistenti (c, d) della revisione del 4f2.

| Commit | Punto | Che cosa cambia per il giocatore |
|---|---|---|
| `f99821961` | 1 | Un recupero ridà un punto focalizzazione anche se dopo l'ultima spesa è arrivata una fonte nuova (prima due) |
| `65fdfa7fd` | 2 | Un file con un ricordo negativo o con la virgola si apre coi numeri giusti (prima 5/2) |
| `fa9c5b238` | 3 | Il riposo lungo libera la reazione del Campione usata nel round |
| `e97b591cc` | 4 | Il riposo lungo spegne la Psiche scatenata, il recupero e l'effetto della sua azione |

**Punto 1.** L'elenco delle fonti della spesa restava dopo il recupero, e il punto della fonte nuova contava due volte. Un solo posto scrive il recupero: `withFocusPoints` in `focusRecovery.ts`, modulo foglia. Lo usano Rifocalizzarsi e la notte (`RestModal`), Consume Thrall, Infuse Void e il Rifocalizzarsi del Negromante (`necromancerThralls`), Linked Focus (`wizardBond`, che era già giusto). Cercato `focusPool` in tutto `src`: nessun altro comando ridà punti, e nessun pulsante li alza a mano. Tolte `withFocusCurrent` e `restFocusPool`.

**Punto 2.** `focusSpentSources.other`, `focusPool.dormantNew` e `dormantResources` accettano solo numeri interi da zero in su. `customTempHp` scartava già i negativi e tiene i numeri con la virgola: una formula del Pacchetto personale può darli, e scartarli cancellerebbe una spesa vera.

**Punto 4, che cosa lo stato porta con sé.** Bonus ai danni, Mental Buffer e la spunta della Psiche derivano dallo stato e finiscono con lui. Calculate Threats è un bonus a round, già tolto dalla notte. Fade Into Daydreams mette la condizione Occultato, che restava: ora finisce col riposo, anche se la Psiche era già calata.

## 4f3: scelte

- Uno Psichico con Fantasticheria Vagante perde col riposo anche un Occultato messo a mano: sulla scheda è la stessa condizione. Agli altri personaggi resta.
- Stupefatto 1 dopo la Psiche: l'app non lo mette. Uno messo a mano resta, perché non si sa da dove viene.

## 4f3: regole lette

- Rifocalizzarsi: Player Core p. 298, un punto. Reazioni: p. 436, tornano all'inizio del turno; quella in più di Divine Reflexes è in Player Core 2 p. 98, uguale al JSON.
- Unleash Psyche: Dark Archive (Remastered) p. 12 e JSON uguali. 2 round, o fino a Privo di sensi; poi 2 round senza poterla riusare e Stupefatto 1. Fade Into Daydreams: fino all'inizio del turno dopo.

## 4f3: test visti rossi prima del fix

- Punto 1, `RestModal.rifocalizzarsi.dom.test.tsx` (nuovo): 10 su 14, tutti 3/3 invece di 2/3; i 4 verdi sono Linked Focus e i casi già giusti. Col difetto rimesso apposta, rosse anche le sequenze casuali di `RestModal.risorse` e `focusPoolSources`, che ora contengono i due gesti.
- Punto 2: 7, in `focusPoolSources.test.ts` (6) e `classResources.test.ts` (1).
- Punto 3, `RestModal.usiDiClasse.dom.test.tsx`: 6. Punto 4, stesso file: 6.

## 4f3: attesi esistenti cambiati

Nessun numero. `focusPoolLevelChange`, `focusPoolSources` e `resourceLevelChanges` chiamano `withFocusPoints` al posto delle due funzioni tolte.

## 4f3: comandi eseguiti

Un processo e un fork per volta. test:guardie, suite completa, banco, build e CI: non lanciati, vietati dal brief.

- Vicini in tre gruppi: 118 file e 2320 verdi; 99 file, 5377 verdi e 32 saltati (`qaFixtures`, `importCycles`); 65 file e 963 verdi.
- Sequenze casuali su riserva e riposo: 250 casi, seme 431. K5: 15 casi minimi verdi. K1: i 6 casi sullo speso verdi.

## 4f3: checklist

1. Sì, numeri sopra. 2-3. N.a., nessun testo né nome nuovo. 4. Sì, slug e `_id`. 5. Sì, giù al 1° e ritorno, con riapertura. 6. N.a. 7. Sì, nessun campo nuovo. 8. Logica condivisa da desktop e telefono, nessuna verifica visiva. 9. Sì, nelle sequenze. 10. Sì, conteggi presi dai lanci. 11. Sì, «regole lette». 12. Sì. 13. Sì, provati tutti i comandi che ridanno punti. 14. Sì. 15. Sì, `docs/MAPPA-APP.md`. 16. N.a.

## 4f3: non verificato

Nessun controllo nel browser vero. Una scheda che ha già ricevuto il punto in più lo tiene.

## 4f4: il punto recuperato non si perde togliendo una fonte

Rilievo della verifica del 4f3, portato da `withFocusPoints`. Riserva a 3, due punti spesi, poi una quarta fonte: recuperato un punto (2/3) e tolta una fonte di prima, restava 2/3 invece di 3/3. Senza l'elenco delle fonti della spesa, il ricalcolo contava la quarta fra le vecchie.

- **Regola.** Un recupero parziale in una riserva che non ricorda altro continua la stessa spesa, quindi `focusSpentSources` resta. Condizioni: manca ancora un punto, stesso massimo, nessun `dormantCurrent`. In ogni altro caso l'elenco se ne va, come nel 4f3.
- **Perché basta.** Dopo un ricalcolo con punti spesi, `dormantCurrent` manca solo se il massimo è quello della spesa e le fonti di allora lo coprono tutto. `dormantNew` c'è solo insieme a `dormantCurrent`. `spentBeyondMax` è delle schede vecchie, che non hanno l'elenco, e il primo ricalcolo lo toglie. Il confronto sul massimo serve al Negromante, che passa il proprio.
- **Rossi prima del fix.** `RestModal.rifocalizzarsi`: 8 su 8 (Negromante 2°->4° prima e seconda classe, Bardo 5°->7°, Mago 7°->8° con Linked Focus; slug e `_id`). Le sequenze fisse nuove di `RestModal.risorse` (Bardo di 18°) e `focusPoolSources`.
- **Sequenze casuali.** `focusPoolSources` 1350 casi con tre semi, più 2800 coi pesi spostati per l'occasione su recuperi e fonti tolte, senza le sequenze fisse. `RestModal.risorse` 1300 per classe. Tutte verdi. Controprova sui 2800 casi: togliere sempre l'elenco (4f3) e tenerlo sempre (4f2) danno rosso con entrambi i semi.
- Nessun atteso cambiato. Vicini: 48 file, 838 verdi. K5 minimo 15 e K1 sullo speso 6, verdi.
