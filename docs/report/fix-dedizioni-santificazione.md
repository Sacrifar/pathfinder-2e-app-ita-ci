# Dedizioni del Campione e del Chierico, tratto «Concentrazione»

Branch `claude/fix-dedizioni-santificazione`, da `origin/lavoro/migliorie-6` (e9c89f6f1).

## Esito

1. **Aura del Campione con la Dedizione**: in parte mancava (c'era solo possedendo certi talenti). Ora è accesa di partenza, finisce da privi di sensi e arriva ai compagni come per il Campione di classe.
2. **Santificazione con la Dedizione del Chierico**: sì, la dà. Aggiunto il tratto della creatura (non quello dei Colpi).
3. **Concentrate**: 69 occorrenze scritte «concentrare» (57) o «concentrarsi» (12) portate a «concentrazione», più una regola nella guardia del glossario.
4. **Classe Doppia con il Campione seconda classe**: difetto confermato con un test (i Colpi non avevano il tratto sacro/empio) e corretto.
5. **Riga dell'aura nel pannello** (dopo la revisione, M1): interruttore e raggio solo dove l'interruttore cambia qualcosa, cioè con talenti d'aura che toccano la scheda o con un servitore che riceve l'aura. Altrimenti nessuna riga, e l'aura resta accesa.
6. **Finestra del Campione** (bassa preesistente): con il solo possesso di Espandere l'Aura mostrava 9 m; ora 4,5 m con la nota «(9 m con Espandere l'Aura)».

7. **Offerte agli alleati** (preesistente PE1, B752): con l'aura spenta, o da privi di sensi, le voci `aura:champion:*` non si offrono più alla sessione. La riga dell'aura c'è anche quando, in una sessione da giocatore, l'aura ha offerte per gli alleati; fuori sessione no, perché l'interruttore non cambierebbe nulla.

8. **Aura riaccesa** (seconda revisione, preesistente, B753): riaccendere un'aura continua toglie solo `off:` e non salva l'atomo; un atomo salvato da prima si ignora. Vale per tutte le voci di `AURAS`. Con questo, la riga di un Campione privo di sensi con talenti d'aura sarebbe stata una spunta che non si accende: la riga ora non c'è.
9. **Eidolon** (seconda revisione): non riceve i modificatori dei servitori, quindi da solo non fa comparire la riga.
10. **Test della finestra** (seconda revisione): i `not.toContain` passavano a vuoto perché si apriva solo la panoramica. Ora apre Panoramica, Reazione e Aura; visti rossi portando per mutazione le due funzioni del raggio a 30 (4 su 4), poi ripristinate.

Oggetti con interruttore acceso di default: stessa scrittura (riaccendere salva l'atomo), non cambiata. Dopo aver tolto l'oggetto l'atomo resta salvato; per quanto visto con una ricerca (`in-the-chair`) lo leggono solo le regole dell'oggetto, che non ci sono più.

## Regole

- Dedizione del Campione (AoN Feats ID 6196, uguale a Foundry): «gain the champion's aura and sanctification as described in the champion class».
- Aura (privilegio Champion's Aura): «You can suppress or resume the aura as a single action [...] it ends if you fall unconscious».
- Espandere l'Aura (Player Core 2, talento 6): un'azione; 30 piedi fino al prossimo turno, 1 minuto dal 10°, fino al congedo dal 16°.
- Dedizione del Chierico (Player Core .txt e AoN Archetypes ID 212): «can receive that deity's divine sanctification».
- Player Core, riquadro «Sanctification»: le divinità con «must choose» impongono il tratto, quelle con «can choose» lasciano scegliere.
- Dati Foundry, Deity (Cleric): la scelta «nessuna» è offerta solo se la divinità **non** ha «must»; la regola `ActorTraits` non ha predicato di classe.

## File cambiati e comportamento

- `src/utils/auraDefaultOn.ts`: la Dedizione del Campione dà l'aura accesa di partenza. Prima l'aveva solo chi possedeva un talento con la regola `champions-aura`; il Giuramento del Difensore (regola senza nome) restava senza, e il compagno non riceveva la resistenza.
- `src/utils/situationalEffects.ts`: il raggio si aggiunge in testa al gruppo `self:effect:champions-aura` quando i talenti d'aura l'hanno creato; la riga col solo raggio nasce se un servitore riceve l'aura. Da privi di sensi non c'è.
- `src/utils/championAuraAllies.ts` (nuovo, modulo foglia): `championAuraReachesAMinion` legge il catalogo delle offerte `aura:champion:*` (compagni di `pets`, compagni di classe come il destriero, costrutto), anche a interruttore spento; `ownsAuraFeat` è spostato qui da `allyOffers.ts`. Importare `allyOffers` dal pannello chiudeva un ciclo di import (`importCycles` rosso).
- `src/data/allyBuffCatalog.ts`, `src/utils/allyOffers.ts`: `requiresToggle` sulle sette voci `aura:champion:*`; gli interruttori si leggono una volta per chiamata. Con l'aura spenta le righe «Sospendi aura» di quelle aure spariscono da «Le mie offerte», come per lo stendardo.
- `src/utils/situationalEffects.ts` ha l'opzione `inPlayerSession` (la passa solo il pannello; audit e altri lettori restano come prima); `championAuraAllies.ts` espone `hasChampionAuraOffers`.
- `docs/BUG-REGISTRO.md`: righe B752 e B753; dopo l'unione della #762 conteggi di testa ricontati sulle righe (753 bug, B001-B753, nessun doppio).
- `src/utils/auraDefaultOn.ts`, `src/utils/situationalToggles.ts`: `isAuraDefaultOnAtom` sulla lista fissa `AURAS`; l'atomo di un'aura non si salva e, se già salvato, si ignora.
- `src/utils/situationalEffects.ts`: senza l'aura del Campione (privo di sensi) si toglie anche la riga dei talenti d'aura, in fondo alla funzione.
- `src/components/desktop/SituationalEffectsPanel.tsx`: testo del raggio, «Emanazione di 4,5 m intorno a te» (EN «15 ft»); con Espandere l'Aura «… (9 m con Espandere l'Aura)».
- `src/components/desktop/ChampionModal.tsx`, `src/utils/championAuraSystem.ts`, `src/utils/championReactionSystem.ts`: il raggio è 4,5 m anche possedendo Espandere l'Aura; la finestra aggiunge la nota.
- `src/i18n/it.ts`, `src/i18n/en.ts`: tre chiavi nuove (due righe del pannello, la nota della finestra).
- `src/utils/sanctificationTrait.ts`: nuovo `hasSanctifyingDedication` (slug e `_id` delle due Dedizioni; solo talenti in gioco al livello attuale). `getStrikeSanctificationTrait` usa `hasClassFeatureOf`, quindi vale anche per il Campione come seconda classe.
- `src/utils/activeRules.ts`: il tratto della creatura (`self:trait:holy|unholy`) vale per Campione e Chierico, di classe o con la Dedizione. Per il Guerriero con la Dedizione del Chierico ora agiscono Infiacchito 2 delle rune opposte, Prosciugato delle armature e i testi che leggono il tratto.
- `src/data/i18n/equipment.it.json` (43), `src/data/i18n/equipment-combat.it.json` (26): cambiata solo quella parola (confronto col file di partenza).
- `src/i18n/glossario-vietati.json`: regola `tratto-concentrare` (elenchi di tratti tra parentesi e dopo «tratto/tratti»; il verbo nella prosa resta valido).
- Test nuovi: `src/utils/dedizioniDivine.test.ts`, `src/components/desktop/SituationalEffectsPanel.championAura.dom.test.tsx`, `src/components/desktop/ChampionModal.expandAura.dom.test.tsx`; un caso in `src/utils/runeSacre.test.ts`. `src/utils/auraSelfEffects.test.ts` è identico alla base.

## Comandi eseguiti

- Primo giro: `dedizioniDivine` prima della correzione 5 rossi e 2 verdi; `glossarioVietati` con la regola nuova rosso con 57 stringhe, poi verde; 89 file dell'area con un rosso (`nomiOggettiInDescrizione`, spazio perso in una mia sostituzione), corretto e verde.
- Dopo la revisione: prima del codice 6 rossi su 49; dopo, 67 verdi in 7 file (pannello, finestra del Campione, aura). Poi 295 file collegati e guardie sui testi: un ciclo di import (rotto con il modulo foglia) e, al rilancio, i 2 rossi di `featLevelReaders` (la chiamata spostata di file, elenco aggiornato); il resto verde.
- Destriero del Campione (compagno di classe): test rosso, poi verde; 26 file su compagni e fixture, 4046 verdi e 32 saltati.
- `gameDataModuleScan` (config isolata): 2 verdi.
- Offerte agli alleati (PE1): 4 test rossi, poi verdi; 329 file collegati (offerte, sessione, servitori, pannello, fixture, guardie) e `gameDataModuleScan` verdi.
- Seconda revisione: 9 test rossi prima del codice, poi verdi; test della finestra rosso per mutazione (4 su 4, non sul vecchio codice); 374 file collegati e `gameDataModuleScan` verdi, sulla base precedente a #759 (con la base nuova `merge-tree` è pulito, test non rifatti lì).
- `npx tsc -b`: 0 errori. `npm run lint`: 0 errori, 60 avvisi preesistenti.

## Lezione nuova

`docs/lezioni/shell-comandi.md`: `$?` letto dopo `$(basename …)` in un `echo` dà sempre 0.

## Candidato hook

- Elenco di 311 file di test passato a `npx vitest run` in un colpo → «La riga di comando è troppo lunga»: passarli a blocchi. La lezione c'è già (`docs/lezioni/shell-comandi.md`).
- `Edit` con `replace_all` e `old_string`/`new_string` che finiscono con uno spazio («(concentrare, ») → lo spazio di `new_string` è andato perso: rimedio, includere il carattere successivo. La lezione c'è già (`docs/lezioni/modificare-file.md`).

- `npx vitest run --config vitest.isolated.config.ts … --poolOptions.forks.maxForks=2` → RangeError minThreads/maxThreads: aggiungere `--poolOptions.forks.minForks=1`. La lezione c'è già (`docs/lezioni/test-tipi-lint.md`).

## Cosa NON è verificato

- Suite completa, `test:isolated`, audit degli effetti, build e `test:guardie`: li fa la CI (non lanciati).
- Nessuna prova nel browser.
- Il conteggio di «concentrare»/«concentrarsi» copre elenchi tra parentesi e «tratto ...»; altre grafie del tratto nella prosa libera non sono state cercate.

## Da ricontrollare nel browser

1. Fixture: Guerriero 12°, divinità Apsu (santificazione imposta: sacra), Dedizione del Campione, con Devozione di Base il Giuramento del Difensore (nemico: non morti), un compagno animale. Passi: apri il pannello situazionale, poi la carta del compagno. Atteso: una sola riga «Aura del campione», accesa, con «Emanazione di 4,5 m intorno a te (Aura del Campione)» (EN «Champion's aura», «Emanation of 15 ft around you»); sul compagno c'è «Giuramento del Difensore» con la resistenza; senza altre spunte accese il contatore del pannello segna 1. 1440 e 375.
2. Stessa fixture, spegni la riga e ricarica. Atteso: resta spenta e il Giuramento non è più sul compagno; riaccesa torna. Con «Privo di sensi» la riga non c'è; tolta la condizione ritorna come era. Tolto il compagno, la riga sparisce. 1440 e 375.
3. Fixture: Guerriero 12°, divinità Abraxas (empia), Dedizione del Chierico, Spada Lunga con runa Sacro. Atteso: tra le condizioni Infiacchito 2, fonte «Sacro (Spada Lunga)» (EN «Holy (Longsword)»), Colpo di Forza −2; il Colpo non ha il tratto «empio». 1440 e 375.
4. Inventario: Lama Lampo, Armatura Umbrale, Lamina di Brina (descrizione). Atteso, nell'ordine: «(concentrazione)», «(concentrazione, ombra)», «(concentrazione, manipolare)», con lo spazio dopo la virgola; in EN invariato «(concentrate…)». 1440 e 375.
5. Fixture: Campione 14° senza talenti d'aura né compagni, nessun'altra spunta. Atteso: nessuna riga «Aura del campione» e nessun contatore sul pannello. Con il Giuramento del Difensore e il solo destriero (Destriero Fedele) la riga c'è e il contatore segna 1. Senza compagni, aggiunta Aura della Determinazione: una sola riga, prima il raggio e sotto gli effetti del talento; con Espandere l'Aura «Emanazione di 4,5 m intorno a te (9 m con Espandere l'Aura)». 1440 e 375.
6. Fixture: Campione 8° con Espandere l'Aura, finestra del Campione (panoramica, reazione, aura). Atteso ovunque «4,5 m (9 m con Espandere l'Aura)» (EN «15 ft (30 ft with Expand Aura)»); senza il talento «4,5 m» e nessuna nota. 1440 e 375.
7. Fixture: Mago/Campione (Classe Doppia, Campione seconda classe) 5°, divinità Apsu. Atteso: i Colpi hanno il tratto «Sacro» (EN «Holy»); spenta la Classe Doppia sparisce. 1440 e 375.

8. Sessione da giocatore (serve il login: sessione fissa). Fixture: Campione 4° con il Giuramento del Difensore, senza compagni, entrato in sessione. Atteso: riga «Aura del campione» accesa (contatore 1) e in «Le mie offerte» «Giuramento del Difensore … Sospendi aura»; spenta la riga, l'offerta sparisce da «Le mie offerte» e dagli alleati, la riga resta; riaccesa torna. Fuori sessione nessuna riga. 1440 e 375.

9. Fixture 1, spegni la riga, riaccendila, poi aggiungi «Privo di sensi». Atteso: niente riga e niente «Giuramento del Difensore» sul compagno; tolta la condizione tornano, accesi. Evocatore con la Dedizione del Campione e il solo eidolon: nessuna riga «Aura del campione». 1440 e 375.

## Visto di passaggio

- `getChampionAuraRadius` (in `championAuraSystem`), `getActiveAuras` e `getChampionCause` guardano solo la prima classe (la finestra del Campione per la seconda classe lavora sulla sua vista, non provata qui).
- Con la sola Dedizione del Comandante lo stendardo è acceso di partenza **senza riga** nel pannello (fixture `O3S2-campione-aure-L14`).

## Decisioni

- **Chierico, divinità «must»**: santificazione automatica (dati Foundry e regola della classe), anche se il talento dice «can receive».
- **«Aura della causa»**: nelle regole l'aura è una, quella del Campione; la causa decide la reazione (per la Dedizione serve il talento Reazione del Campione). Non aggiunto nulla per la causa.
- **Riga dell'aura** (revisione M1, regola utente 2026-11-13): solo dove l'interruttore cambia qualcosa. La richiesta precedente del coordinatore di averla sempre è ritirata da lui stesso.
- **Privo di sensi**: sparisce tutta la riga dell'aura, anche con talenti d'aura: la spunta non potrebbe più riaccendere nulla (oltre i tre punti chiesti).
- **Espandere l'Aura**: raggio di base 4,5 m ovunque, il 9 m come nota; nessun interruttore proprio (niente nell'app legge il raggio).

## Checklist

1. Rosso prima del fix: sì, tranne il caso col `_id` (aggiunto dopo); quello di `runeSacre` visto rosso togliendo la condizione nuova.
2. EN e IT: tre chiavi nuove in `it.ts` ed `en.ts`.
3. Nomi inglesi in IT: nessuno nuovo.
4. Slug e `_id`: sì, `dedizioniDivine` › «le due Dedizioni valgono anche salvate con il _id Foundry».
5. Livello: sì, sotto il livello della Dedizione niente.
6. Righe inerti: nessuna; i tre casi senza effetto hanno un test.
7. Dati salvati: niente, tutto derivato.
8. Desktop e mobile: `DesktopCharacterLayout` monta lo stesso pannello nella sezione difesa del telefono e nella colonna desktop; ricette a 1440 e 375.
9. Doppia applicazione: il tratto viene da un solo punto; l'aura da `auraDefaultOn`, un solo atomo e una sola riga (test con Aura della Determinazione); la riga non diventa un modificatore dei tiri (test).
10. Report = codice: conteggi da script e da `git diff`.
11. Regola: citazioni in «Regole».
12. Advisor: consultato prima della scrittura e prima di chiudere (ha trovato, tra l'altro, il destriero e la riga che un blocco successivo poteva ricreare).
13. Estensione: stesso errore del tratto in 69 punti, tutti nei due file degli oggetti; il raggio a 9 m corretto in entrambe le funzioni che lo calcolavano.
14. Test dell'area: vedi «Comandi eseguiti», più le guardie sui testi.
15. Lettori: `self:trait` passa da `buildSheetFacts`; l'aura da `isToggleOn`, pannello, offerte e compagni.
16. Collisioni e doppioni: nessuna chiave o riga doppia; il tratto è aggiunto una volta sola (una condizione in `activeRules`).

## Test visti rossi prima del fix

- `src/utils/dedizioniDivine.test.ts` › è accesa di partenza, si sospende, finisce da privi di sensi e non c'è sotto il livello della Dedizione
- `src/utils/dedizioniDivine.test.ts` › arriva agli alleati: con il Giuramento del Difensore (la sua regola Aura non ha il nome dell'aura) il compagno la riceve
- `src/utils/dedizioniDivine.test.ts` › con una divinità che la impone (holy) dà il tratto alla creatura, ma non ai Colpi
- `src/utils/dedizioniDivine.test.ts` › con una divinità che la impone (unholy) dà il tratto alla creatura, ma non ai Colpi
- `src/utils/dedizioniDivine.test.ts` › con una divinità che la permette si sceglie
- `src/utils/runeSacre.test.ts` › un Guerriero con la Dedizione del Chierico di una divinità empia ha il tratto: Infiacchito 2
- `src/utils/dedizioniDivine.test.ts` › i Colpi hanno il tratto della santificazione, e lo perdono spegnendo la Classe Doppia
- `src/components/desktop/SituationalEffectsPanel.championAura.dom.test.tsx` › in italiano: nome, raggio in metri, interruttore acceso che la spegne
- `src/components/desktop/SituationalEffectsPanel.championAura.dom.test.tsx` › in inglese: raggio in piedi
- `src/i18n/glossarioVietati.test.ts` › nessun termine vietato fuori dalla whitelist
- `src/utils/dedizioniDivine.test.ts` › Campione senza talenti d'aura né compagni: nessuna riga (non cambierebbe nulla), l'aura resta accesa
- `src/utils/dedizioniDivine.test.ts` › Campione con un compagno che non riceve nulla: nessuna riga (non cambierebbe nulla), l'aura resta accesa
- `src/utils/dedizioniDivine.test.ts` › Guerriero con la Dedizione senza compagni: nessuna riga (non cambierebbe nulla), l'aura resta accesa
- `src/components/desktop/ChampionModal.expandAura.dom.test.tsx` › con Espandere l'Aura: 4,5 m, e 9 m solo come nota
- `src/utils/dedizioniDivine.test.ts` › il destriero del Campione (compagno di classe, fuori da `pets`) riceve l'aura: la riga c'è
- `src/utils/dedizioniDivine.test.ts` › accesa le offre; spenta o da privi di sensi no; riaccesa tornano
- `src/utils/dedizioniDivine.test.ts` › ogni voce aura:champion del catalogo chiede l'interruttore dell'aura
- `src/components/desktop/SituationalEffectsPanel.championAura.dom.test.tsx` › in sessione: riga accesa, contatore 1
- `src/components/desktop/SituationalEffectsPanel.championAura.dom.test.tsx` › spenta in sessione, la riga resta per riaccenderla
- `src/utils/dedizioniDivine.test.ts` › i 9 casi di «Aure continue: «acceso» non si salva» e di «L'eidolon non riceve l'aura»
