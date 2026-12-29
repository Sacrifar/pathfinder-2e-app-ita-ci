# sf2-magia-sangue — Magia del sangue in più per lo Stregone

Branch `lavoro/sf2-magia-sangue` (da `lavoro/seguiti-finali-2`). Nessun push.

## Esito
Lo Stregone sceglie quale effetto di Magia del sangue usa tra quello della stirpe (e della stirpe secondaria con Evoluzione Mesosangue) e quelli dei talenti
Propelling Sorcery, Explosion of Power, Terraforming Trickery, Reflect Harm. Gli effetti dei talenti dipendono dal bersaglio o dal terreno: restano promemoria
nel modale, mai modificatori sempre attivi.

## Regola verificata sui manuali
Player Core 2 (`01_PF2R - Player Core 2.txt`): righe 9092/9101 («di norma si può beneficiare di un solo effetto di Blood Magic alla volta»), 9131-9132 (a ogni
lancio si sceglie UN effetto che si conosce; se l'effetto offre una scelta, va fatta prima di risolvere l'incantesimo), talenti a 9363, 9418, 9511, 9528,
Blood Rising a 9281. Descrizioni complete lette anche nei JSON dei talenti. Nessun testo dei manuali copiato nel repo (le stringhe en/it sono parafrasi).

## Modello
- `src/utils/sorcererBloodMagicEffects.ts` (nuovo, modulo foglia, nessun ciclo): `getKnownBloodMagicEffects` (stirpi + talenti in effetto: `getActiveFeats`,
  livello del talento ≤ livello, slug e `_id`; vuoto per chi non è Stregone), `getChosenBloodMagicEffect`, `isLineageBloodMagicChosen`, `setBloodMagicChoice`.
- Stato di scheda: `blood-magic:<chiave>` in `activeToggles` (chiave = `bloodline_<nome>` o slug del talento; stesso formato dell'opzione Foundry). Nessun
  campo nuovo in `character.ts`. Nessuna scelta valida = effetto della stirpe, come prima. Una scelta non più valida (talento tolto, sopra il livello,
  archetipo spento) si ignora in lettura e non si cancella: al ritorno del livello torna valida (invariante del builder).
- `sorcererBloodMagic.ts`: i modificatori della stirpe (bonus su tiri e danno extra per rango) si offrono solo se la scelta è quel lignaggio o non c'è scelta
  (con Mesosangue senza scelta vale la sola stirpe primaria, vedi «Correttivo»). `sorcererPotency.ts` `getElementalFuryModifier` onora la scelta (Elemental Fury non scatta
  se è scelto un talento). `SpellsPanel.tsx` non toccato: chiama le stesse funzioni con il personaggio vivo.
- `SorcererModal.tsx`: gruppo di radio nella Panoramica (solo se c'è più di un effetto conosciuto) con titolo e promemoria di ogni effetto da talento; per
  Explosion of Power il tipo di danno segue la tradizione della stirpe (se non determinata, elenca le quattro). Stili in `sorcerer-modal.css`.
- Stringhe en/it: `sorcerer.bloodMagicChoose/ChooseHint/Lineage/LineageSecondary`, `sorcerer.bloodMagicFeat.<slug>.title/.text`, `sorcerer.bloodMagicExplosionType.<tradizione>`.
  Italiano non ufficiale, coerente con `feats.it.json` (Stregoneria Propulsiva, Esplosione di Potere, Inganno di Terraformazione, Riflettere il Danno, Evoluzione Mesosangue e i termini sotto «Decisioni richieste»), distanze in metri.
- Audit `situationalToggleCoverage`: le 4 righe `<talento>|blood-magic` passano da «da implementare (bassa)» a «eccezione: gestito altrove (src/utils/sorcererBloodMagicEffects.ts, src/components/desktop/SorcererModal.tsx)».

## File cambiati
`src/utils/sorcererBloodMagicEffects.ts` (+ `.test.ts`), `src/utils/sorcererBloodMagic.ts`, `src/utils/sorcererPotency.ts`, `src/components/desktop/SorcererModal.tsx`
(+ `SorcererModalBloodMagic.test.tsx`), `src/styles/sorcerer-modal.css`, `src/i18n/en.ts`, `src/i18n/it.ts`, `src/utils/situationalToggleCoverage.audit.test.ts`, questo report.

## Test
- Scritti prima (rossi: «Failed to load url ./sorcererBloodMagicEffects», modulo mancante), poi verdi: `sorcererBloodMagicEffects.test.ts` 15 test (effetti conosciuti con slug e
  `_id`, Mesosangue, livello sotto/sopra con talento che resta e riappare, archetipo con Free Archetype spento/acceso, non-Stregone, scelta esclusiva, filtro dei modificatori
  della stirpe e di Elemental Fury, scelta non valida mai cancellata, sopravvive a `recalculateCharacter`, non compare nel pannello situazionale, stringhe en/it) e
  `SorcererModalBloodMagic.test.tsx` 4 test (render statico: nessun selettore senza talenti, radio e testi in it/en, scelta salvata, scelta non valida, tipo di danno per tradizione).
- Test esistenti modificati: `situationalToggleCoverage.audit.test.ts` (testo delle 4 righe `|blood-magic`, richiesto dal brief) e, nel correttivo, tre test di `sorcererCrossblood.test.ts` (vedi «Correttivo», punto 2).
- Eseguiti: i due nuovi; `sorcerer*`, `situational*`, `Spells*`, `Sorcerer*` (26 file, 251 test verdi); `importCycles`, `moduleInitOrder`, `recalcIdempotent`,
  `seguiti3ItalianResidue`, `src/i18n` (13 file, 86 verdi); `npm run audit:effects` (27 file, 210 verdi); `tsc -b` e `eslint` sui file toccati senza output.
- NON eseguita la suite completa (spetta al coordinatore sullo stato integrato).

## Correttivo dopo la revisione (zero alte, 1 media, 3 basse)
1. **Media, etichette grezze**: le stirpi genie, harrow, nymph, phoenix, psychopomp, shadow e wyrmblessed non hanno un titolo ufficiale del Blood Magic (Foundry e manuale dicono solo «Blood Magic»,
   senza nome: `getBloodMagic(...).title` è vuoto), quindi **non ho inventato 7 titoli**: nel selettore l'etichetta della stirpe senza titolo è il nome della stirpe («Effetto della stirpe: Ninfa»);
   con titolo ufficiale resta il titolo. Test nuovo: scorre TUTTE le stirpi in it e en e verifica che nessuna etichetta sia una chiave `sorcerer.bloodMagic…`. Decisione per il coordinatore: se vuoi comunque titoli
   inventati, dimmelo (non sarebbero ufficiali).
2. **Bassa, Mesosangue**: senza scelta salvata la predefinita è ora la stirpe primaria anche con Mesosangue (`getEffectiveBloodMagicEffect`), con la radio corrispondente selezionata; i bonus della secondaria si
   offrono solo se scelta. **Cambia un numero visibile** per gli Stregoni Mesosangue esistenti: prima senza scelta comparivano le spunte e il danno extra di ENTRAMBE le stirpi, ora solo quelle della primaria finché non
   scelgono la secondaria nel modale (nessun dato salvato cambia: si tratta solo di quali opzioni sono offerte). Test esistenti modificati per questo: tre in `sorcererCrossblood.test.ts` («conosce il Blood Magic del
   lignaggio secondario», «Draconic secondario», «Elemental secondario»: aspettavano entrambe le stirpi senza scelta, ora la primaria e la secondaria solo con `setBloodMagicChoice`) e uno dei miei in
   `sorcererBloodMagicEffects.test.ts` (Crossblooded). Nuovo test del modale su Mesosangue (radio primaria selezionata, secondaria dopo la scelta).
3. **Bassa, archetipo Stregone: NON MODELLATO.** Player Core 2 riga 9101 («di norma un solo effetto alla volta» e l'effetto si ottiene lanciando incantesimi di stirpe), 11137 (la Dedizione: «You don't gain any other
   abilities from your choice of bloodline») e 11194 (Basic Bloodline Spell dà l'incantesimo di stirpe iniziale): lo Stregone d'archetipo dovrebbe quindi conoscere l'effetto del talento preso, mentre Foundry limita
   l'opzione a `class:sorcerer`. Non modellato ora: `getKnownBloodMagicEffects` resta vuoto per chi non è Stregone di classe. Il testo del talento resta comunque visibile nel suo dettaglio.
4. **Bassa, maiuscola**: `sorcerer.bloodMagic` e le mie stringhe italiane ora «Magia del Sangue», come in `feats.it.json` e nell'atomo situazionale.

## Non modellato (dichiarato)
- **Blood Rising / Blood Ascendancy / Blood Sovereignty**: restano non modellati. La scelta è unica e serve anche per Blood Rising (reazione); le righe `|second-blood-magic`
  dell'audit restano «toggle condizionato» (nessun codice legge `second-blood-magic`: due effetti insieme non sono offerti).
- Gli effetti dei talenti sono solo promemoria: nessun tiro automatico di danno 1d6/rango (Explosion), attacco di riflesso (Reflect Harm), spostamento o terreno.
- La scelta vale «finché non la cambi», non si azzera al lancio.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole nuove messe in `src/styles/sorcerer-modal.css` perché il file governa solo il modale dello Stregone; token `--desktop-*` esistenti, nessun `!important`, nessuno stile in linea, `min-width: 0` e `overflow-wrap: anywhere` per il testo lungo a 375.
- Elementi toccati (tutte classi nuove, nessuna esistente modificata): `.blood-magic-choice`, `.blood-magic-choice legend`, `.blood-magic-choice-hint`, `.blood-magic-option` (`.selected`), `.blood-magic-option-body` (modale Stregone, scheda Panoramica).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .blood-magic-choice | non misurato: nessun browser (elemento nuovo) | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| .blood-magic-option | non misurato: nessun browser (elemento nuovo) | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

Elementi preesistenti della Panoramica (`.bloodline-info`, `.bloodline-boosts`): CSS non toccato, quindi prima = dopo; il nuovo fieldset si aggiunge in fondo a `.bloodline-info`, solo con più di un effetto conosciuto.

## Da ricontrollare nel browser (1440 e 375)
Modale Stregone → Panoramica con uno Stregone con almeno uno dei 4 talenti: il gruppo «Effetto di Magia del sangue per questo lancio» (radio, uno solo selezionato, testo
che va a capo senza uscire a 375); scegliere il talento e verificare che sulla scheda/incantesimo spariscano le spunte «Magia del sangue» della stirpe e il danno extra per
rango; tornare alla stirpe e rivederle; abbassare il livello sotto quello del talento e verificare che il gruppo sparisca e le spunte tornino. Interfaccia non vista nel browser
(nessun browser o dev server aperto: DELEGA non lo prevede senza richiesta del brief): coperta solo da render statico.

## Decisioni richieste al coordinatore
- **Archetipo Stregone (Sorcerer Dedication + Basic/Advanced Blood Potency)**: ho tenuto il filtro di classe (`getKnownBloodMagicEffects` è vuoto per chi non è Stregone). Player Core 2 riga 11135-11137: la
  Dedizione dà incantesimi come uno stregone ma «You don't gain any other abilities from your choice of bloodline» (quindi niente Magia del sangue di classe); Basic/Advanced Blood Potency (11142, 11196) danno talenti
  da stregone, Basic Bloodline Spell (11191) dà l'incantesimo di stirpe iniziale. I testi dei talenti dicono «You know the following blood magic effect» ma il manuale non dice che l'archetipo benefici del Blood Magic:
  se si vuole il caso opposto, il modale si apre per classe (`ClassModalHost`) e andrebbe aperto anche all'archetipo: non l'ho toccato. La prova «archetipo spento» nei test usa uno Stregone di classe con il
  talento in slot archetipo (caso che vale per l'invariante del builder, non una build reale).
- **Termini italiani**: nessuna terminologia nuova. Allineati alle traduzioni dei talenti già presenti (`feats.it.json`): «terreno difficile maggiore» (19 occorrenze contro 2 di «superiore»), «terreno pericoloso» (16),
  «tiro salvezza base di Riflessi» (6), «tiro per colpire con incantesimo» (32 contro 19 di «attacco con incantesimo»); «emanazione» dal glossario.

## Advisor
Due consultazioni. 1) Prima dell'approccio: confermata la forma (utility foglia + stringa in `activeToggles` + selettore nel modale); ha aggiunto lettura via `getActiveFeats` con slug e `_id`, filtro nelle utility così
`SpellsPanel` non si tocca, Elemental Fury sul percorso della scelta, modulo foglia per non creare cicli (`importCycles` verde), scelta non valida mai cancellata, lignaggio secondario come effetto a sé, Blood Rising e
`second-blood-magic` dichiarati non modellati. 2) Prima di chiudere: ha chiesto di verificare sul manuale il filtro di classe (ora citato sopra, il filtro resta e la domanda va al coordinatore), di allineare i termini
italiani alle traduzioni esistenti (fatto) e di correggere due frasi del report (fatto). Nota: nel report una versione precedente diceva «nessun filtro per chi non è Stregone» in senso opposto al codice: il filtro c'è.
