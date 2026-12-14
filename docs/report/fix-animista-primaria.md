# Animista: «Imposta come Primaria», famiglio, seconda classe, setter (QA n264, fuori lista A e difetti trovati correggendolo)

## Esito
Fatto, con un limite sul punto 3 (seconda classe, sotto). Branch `claude/fix-animista-primaria` da `lavoro/migliorie-6` (`8479a9954`, poi unito `b2736b4be`). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/621

## 1. «Imposta come Primaria»
**Causa.** Il pulsante compariva su ogni apparizione spuntata, ma scriveva con `setPrimaryApparition`, che scarta le apparizioni non ancora legate (salvate). Su una scelta non salvata il clic non faceva niente.

**Comportamento ora** (scelta del coordinatore, dopo il primo giro che metteva tutto in bozza):
- lista invariata rispetto al salvato: il clic salva subito (un clic, finestra aperta);
- lista con modifiche in sospeso (o mai salvata): il clic sposta il distintivo nella bozza; «Salva» la scrive, «Annulla» la scarta.

| Apparizioni già legate | Prima del fix | Ora |
|---|---|---|
| Lista invariata, clic | Salvava subito, finestra aperta | Uguale |
| Lista con modifiche in sospeso, clic | Salvava subito la primaria, il resto restava in bozza | Solo nella bozza: serve «Salva» (che chiude la finestra) |
| Idem, poi «Annulla» o chiusura | La primaria nuova restava | È scartata con le altre modifiche |
| Apparizione spuntata ma non salvata | Niente (il difetto) | Distintivo spostato nella bozza |

**Perché.** Al tavolo, con Cerchio degli Spiriti, la primaria si cambia in gioco: con la lista ferma deve bastare un clic. Mentre si preparano le apparizioni, la primaria fa parte di quella scelta.

La Panoramica mostra il salvato. Se resta in sospeso solo la primaria (lista modificata, primaria scelta, lista rimessa com'era) c'è l'avviso «Hai modifiche non salvate (nuova apparizione primaria)…» / «You have unsaved changes (new primary apparition)…».

## 2. Menu «Apparizione come Famiglio»
**Causa.** Elencava la bozza, ma `setSpiritFamiliar` accetta solo le legate: sceglierne una non salvata azzerava il famiglio.

**Scelta.** Il menu elenca le **legate** e salva subito, come il resto della scheda Pratica: al tavolo il famiglio scelto vale all'istante, e un'apparizione non ancora legata non può manifestarsi. Se «Salva» slega l'apparizione del famiglio, il famiglio si toglie (`setAttunedApparitions`), come dice il talento: «If you disperse the apparition you have manifested as a familiar, the familiar is destroyed» (Spirit Familiar).

## 3. Animista come seconda classe
**Causa.** `isAnimist` guardava solo `classId`: la finestra si apriva e nessun setter scriveva.

**Ora.**
- Le scelte si salvano per classe principale o seconda, con la stessa lettura con cui `ClassModalHost` apre la finestra (anche con Classe Doppia spenta: la seconda classe resta salvata e la finestra si apre lo stesso).
- Le Conoscenze delle apparizioni contano per la seconda classe **solo con Classe Doppia accesa** (esperto dall'8°, maestro dal 16°); spegnendola spariscono e le scelte restano.

**Limite (lotto a parte, segnalato al coordinatore).** Per la seconda classe restano fuori: repertorio e slot delle apparizioni, incantesimo del vaso, punti di focalizzazione, slot preparati, scelta della pratica animica dal piano. L'app non calcola la magia di `secondaryClassId` per **nessuna** classe. La finestra mostra comunque l'«Incantesimo del Vaso» della primaria, che però non compare tra gli incantesimi.

## 4. Setter immutabili
I sette setter di `animistApparitions.ts` (compreso `initializeAnimistApparitions`, che scriveva proprio sul personaggio ricevuto) restituiscono un nuovo `Character` con un nuovo `animistApparitions`. Unici chiamanti: `AnimistModal` (usa sempre il valore di ritorno) e i test.

## 5. «Salva» a livello abbassato cancellava le scelte
**Causa.** `setAttunedApparitions` tagliava la lista al tetto del livello (2, 3 dal 7°, 4 dal 15°): apparizioni in più, primaria e famiglio su di esse sparivano, contro l'invariante del builder.

**Ora.** `boundApparitions` ha una posizione per posto: al livello corrente valgono le prime fino al tetto, le altre restano salvate. Un posto lasciato vuoto sotto una parcheggiata è salvato come `''`, così la parcheggiata non scende al suo posto. Primaria e famiglio parcheggiati restano salvati e inattivi: intanto la primaria in gioco (distintivo, incantesimo del vaso) è la prima attiva e non c'è famiglio. Scegliere a livello basso un'altra primaria o un altro famiglio sostituisce quello salvato (è una scelta, non il livello).

**Lettori passati alle attive:** Conoscenze, repertorio delle apparizioni, incantesimo del vaso, sintesi, e nella finestra Panoramica, spunte, contatore e menu del famiglio. Anche `initializeAnimistApparitions` (senza chiamanti nell'app) non taglia più; la sua asserzione nel test dei setter è cambiata di conseguenza.

## 6. Avviso senza motivo (osservazione della revisione #621)
Con dati vecchi o importati senza primaria salvata, togliere e rimettere la spunta alla prima apparizione mostrava «nuova apparizione primaria». Il confronto ora è fatto sulla stessa lista della bozza (la riga proposta dal revisore).

## 7. Ricontrollo del delta (B1 e i due consigli del revisore)
- **B1:** i commenti del tipo (`types/character.ts`, `AnimistApparitionState`) descrivono la forma per posizione, `''` = posto vuoto, «leggere solo con getActive*».
- **Setter:** `setPrimaryApparition` e `setSpiritFamiliar` rifiutano `''`, le parcheggiate e le non legate (lo stato resta quello di prima). `undefined` continua a togliere il famiglio (voce «nessuno»). Prima un id non legato toglieva il famiglio.
- **Guardia nuova** `utils/animistBoundReadsScan.test.ts` (in `scripts/test-guardie.mjs`): fallisce se un sorgente di produzione fuori da `animistApparitions.ts` legge `boundApparitions`. Non vede un accesso con nome calcolato o tramite alias dell'intero oggetto destrutturato più tardi.
- **Codice morto tolto:** la guardia ha trovato una sola lettura, in `animistSimpleFeats.ts`, dentro `getApparitionBasedAbilities`: mai chiamata, e il suo aiutante restituiva sempre `[]`. Tolti entrambi.

## File
- `src/types/character.ts` (solo commento), `src/utils/animistSimpleFeats.ts`, `src/utils/animistBoundReadsScan.test.ts`, `scripts/test-guardie.mjs`
- `src/components/desktop/AnimistModal.tsx`
- Test nuovo del punto 5: `AnimistModal.livello.dom.test.tsx` (4)
- `src/utils/animistApparitions.ts`, `src/utils/animistApparitionCasting.ts`
- Test nuovi: `AnimistModal.primaria.dom.test.tsx` (5), `AnimistModal.famiglio.dom.test.tsx` (2), `AnimistModal.secondaClasse.dom.test.tsx` (2), `animistApparitions.immutabili.test.ts` (7)
- `docs/MAPPA-APP.md`: una riga nelle trappole di «Classi» sulla seconda classe

Altri lettori controllati: `processApparitionSpellcasting` (resta solo classe principale), `getApparitionLoreProficiencies` (unico lettore nel ricalcolo: `recalcAbilitiesSkills`), `getVesselSpell`, `getAnimistSummary`, griglia della Panoramica, `classIdChecks.test.ts`.

## Comandi eseguiti (con risultato)
- Ogni correzione: test visto rosso prima, poi verde.
- `npx vitest run` sui file dell'Animista, `classIdChecks`, `classiCondiviseModali` (maxForks=2): 15 file, 301 test verdi.
- Altri test che citano gli stessi dati (12 file, 349 test): verdi.
- `npx eslint` sui file toccati: pulito.
- Unito di nuovo `origin/lavoro/migliorie-6` (fix dell'oggetto personalizzato a 375), senza conflitti.
- Dopo i punti 5 e 6: 23 file di test (Animista e collegati), 551 verdi; eslint pulito.
- Punto 7: visti rossi 3 casi sui setter e la guardia (`animistSimpleFeats.ts:516`); poi 26 file di test, 607 verdi; eslint pulito.
- Stato finale (punti 1-7, con `origin/lavoro/migliorie-6` 9dbf7577b unita): `check:delegato` verde (`tsc -b` 0 errori, eslint 0, 15 file di test); `test:guardie` tutto verde in 561 s (95 file).

## Checklist
1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in entrambe le lingue: sì, l'unico testo nuovo (avviso della primaria) ha EN e IT.
3. Nomi inglesi nell'interfaccia italiana: no, nessuno introdotto.
4. Slug e `_id`: non applicabile (nessun rilevatore nuovo).
5. Livello: sì, provato 16° → 2° → «Salva» → 16° (apparizioni, primaria, famiglio tornano), più cambio e posto vuoto a livello basso.
6. Righe inerti nel pannello situazionale: non applicabile.
7. Dati calcolati salvati nell'inventario: non applicabile.
8. Desktop e mobile: sì, la finestra è la stessa; da guardare a 1440 e 375.
9. Doppia applicazione: no, le Conoscenze passano dalla stessa mappa (resta il grado più alto).
10. Il report dice quello che fa il codice: sì, riletto sul diff.
11. Regola dal manuale: frase della `description` per il famiglio (sopra); Conoscenze: progressione già esistente, non cambiata.
12. Advisor: sì.
13. Estensione ad altri oggetti: no, solo l'Animista (la seconda classe delle altre classi non è toccata).
14. Test di tutta l'area: sì, vedi «Comandi eseguiti».
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: no.

## Test visti rossi prima del fix
- `AnimistModal.primaria.dom.test.tsx` › «apparizioni mai salvate…», «togliendo la primaria dalla bozza…» (rossi sul codice di partenza); «apparizioni già legate, lista invariata…» (rosso sul primo giro del fix). «lista modificata» e «lista rimessa com'era» fissano la bozza e non sono stati visti rossi in questa forma.
- `AnimistModal.famiglio.dom.test.tsx` › entrambi.
- `AnimistModal.secondaClasse.dom.test.tsx` › entrambi, ma il rosso era sulla scrittura di «Salva»: le asserzioni sulle Conoscenze vengono dopo e non sono state viste rosse da sole.
- `animistApparitions.immutabili.test.ts` › tutti e 7.
- `AnimistModal.livello.dom.test.tsx` › «livello giù, «Salva», livello su…», «cambiare un'apparizione…», «lasciare un posto vuoto…». «scegliere un'altra primaria…» era già verde: fissa che una scelta esplicita sostituisce.
- `AnimistModal.primaria.dom.test.tsx` › «dati senza primaria salvata…» (revisione).
- `animistApparitions.immutabili.test.ts` › «posto vuoto…», «apparizione parcheggiata…», «apparizione non legata…» (punto 7); «famiglio senza apparizione…» era già verde.
- `animistBoundReadsScan.test.ts` › «nessun file di produzione legge il campo grezzo…».

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
A 1440 e 375, in italiano. La finestra si apre con «Meccaniche di classe» (a 375 in «Creazione»).

Personaggio `scripts/qa/fixtures/Q262-animista-contrasti-L20.json` (nessuna apparizione salvata):
1. «Apparizioni»: spunta «Artefice nel Caveau», poi «Custode di Boschi e Giardini». Atteso: «★ Primaria» solo su Artefice; «Imposta come Primaria» solo su Custode.
2. «Imposta come Primaria» su Custode. Atteso: subito distintivo e riquadro arancio su Custode, il pulsante passa su Artefice, finestra aperta.
3. «Salva», riapri. Atteso: Panoramica con «★ Primaria» su Custode, «Incantesimo del Vaso»: «Giardino della Guarigione».
4. «Apparizioni» → «Imposta come Primaria» su Artefice → chiudi con la X senza «Salva», riapri. Atteso: primaria Artefice, «Officina Itinerante», nessun avviso.
5. «Apparizioni» → spunta «Eco dei Momenti Perduti» → «Imposta come Primaria» su Custode → «Panoramica». Atteso: primaria ancora Artefice e «Hai modifiche non salvate (3 apparizioni scelte)…».
6. «Apparizioni» → «Annulla». Atteso: distintivo di nuovo su Artefice, «Selezionate: 2 / 4».
7. «Apparizioni»: spunta «Eco dei Momenti Perduti» senza salvare → «Pratica». Atteso: menu «Apparizione come Famiglio» con «Nessuno», «Artefice nel Caveau», «Custode di Boschi e Giardini» (niente Eco).
8. Scegli «Custode» nel menu → «Apparizioni»: «Annulla», togli la spunta a Custode, «Salva», riapri. Atteso: in «Pratica» il menu dice «Nessuno»; in Panoramica non c'è «Famiglio Spirituale».

Seconda classe, personaggio `scripts/qa/fixtures/N259-guerriero-materiale-senza-grado-L8.json`:
9. Menu → «Regole varianti»: accendi «Classe Doppia»; nel piano al 1° livello, «Classe secondaria» → «Animista». «Meccaniche di classe» → «Animista» → «Apparizioni»: spunta Artefice e Custode, «Salva». Atteso: nelle abilità «Conoscenza (Architettura)», «Conoscenza (Ingegneria)», «Conoscenza (Agricoltura)», «Conoscenza (Erboristeria)», tutte Esperto.
10. Spegni «Classe Doppia». Atteso: le quattro Conoscenze spariscono; riaccendendola tornano.

Livello, di nuovo da `Q262-animista-contrasti-L20.json` appena importato:
11. «Apparizioni»: spunta Artefice, Custode, «Eco dei Momenti Perduti» e la quarta in elenco; «Imposta come Primaria» sulla quarta, «Salva». Riapri → «Pratica»: scegli «Eco dei Momenti Perduti» come famiglio.
12. Porta il personaggio al 2° livello. Atteso: in Panoramica solo Artefice e Custode, «★ Primaria» su Artefice, «Officina Itinerante», nessun «Famiglio Spirituale»; in «Apparizioni» «Selezionate: 2 / 2». Premi «Salva».
13. Riporta il personaggio al 20°. Atteso: le quattro apparizioni, «★ Primaria» sulla quarta, famiglio «Eco dei Momenti Perduti».

## Non verificato
- Browser (il brief non lo chiede).
- Suite completa: resta al coordinatore.

## Advisor
Cinque consultazioni (la quinta, a lavoro consegnato: solo precisazioni di questo report). 1: primaria nella bozza, Panoramica sul salvato, i primi test. 2: costo al tavolo del tutto in bozza (Cerchio degli Spiriti), poi deciso dal coordinatore. 3: stato finale riletto, nessuna modifica. 4: ambito della seconda classe (non allargare la magia: rischio sul 10° rango del principale), ordine dei tre fix, famiglio dopo «Salva». Per il punto 5 l'advisor non era disponibile: la forma dei dati (posizioni e `''`) è una scelta mia, non rivista.

## Difetti preesistenti visti, non corretti (letti nel codice, non provati)
- `ClassModalHost` apre la finestra della seconda classe anche con Classe Doppia spenta (vale per tutte le classi).
- La magia e la riserva di focalizzazione della seconda classe non sono calcolate (tutte le classi).
## Candidato strumento
Setter di classe che scrivono sull'oggetto di partenza → un test che congela il personaggio e passa per tutti i setter esportati dei moduli di classe. Lo stesso schema (copia di un solo livello e poi scrittura annidata) compare in `recalcSpells.ts` (6 righe, per esempio `updated.spellcasting.focusPool = …` in `updateFocusPool`) e `featSkillEffects.ts` (1): da controllare, non verificato se lì l'oggetto annidato è già una copia.
