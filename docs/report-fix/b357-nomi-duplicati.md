# B357: nomi italiani duplicati, rinomine approvate (2026-11-14)

Esito: 27 dei 28 gruppi risolti con i nomi di `b357-nomi-approvati.md`; resta Wild Magic/Wildborn Magic (decisione richiesta, vedi sotto). Nessun file fuori area toccato.

## Cosa è cambiato

- `src/data/translations.ts` (`featTranslations`): Ride On «Continua a Cavalcare», Felling Shot «Tiro Abbattente», Bond Companion «Legame col Compagno», Catfolk Dance «Danza dei Felinidi» (Catfolk = «Felinide» in `ancestryTranslations`), Become as Shadow «Divenire come Ombra», Dragon Shape «Forma di Drago», Friendly Fling «Proiezione Amichevole», Fiendish Magic «Magia Immonda», Swift Swimmer «Nuotatore Rapido», Sure Feet «Piedi Sicuri», Scar-Thick Skin «Pelle Spessa Cicatrizzata», Quick Recovery «Ripresa Veloce», Desperate Revival «Risveglio Disperato», Running Recharge «Riattivazione in Corsa»; più i 3 casi verificati sotto (Hybrid Shape, Skillful Climber, Fumesoul).
- `src/data/i18n/feats.it.json` (`names`): Animal Fleetness «Velocità Animale», Cleansing Spell «Incantesimo Mondante», Debilitating Shot «Tiro Debilitante», Fading «Dissolvenza», Fleet «Piè Veloce», Mesmerizing Gaze «Sguardo Ammaliante», One with the Land «Uno con il Territorio», Shape of the Dragon «Sembianze del Drago», Voice of Elements «Voce Elementale».
- `src/data/i18n/backgrounds.it.json`: Deckhand «Mozzo» (Sailor tiene «Marinaio»).
- Chiavi morte tolte da `featTranslations`: `Debilitating Strike`, `Blood And Spirit`. Verifica: nessun talento con quel nome in `src/data/pf2e/feats` (Debilitating Strike è un'azione/privilegio del Ladro, tradotta in `actions.it.json` con lo stesso «Colpo Debilitante», che non cambia); Blood and Spirit esiste (dragonblood, livello 5) e tiene «Sangue e Spirito».
- `src/data/i18n/nomi-duplicati-whitelist.json`: tolte le 27 voci risolte; restano Flagello (voluto), le 2 Manette, Spinta Potente, Continuare la Buona Battaglia, Patto Demoniaco (coppie legacy/remaster) e Wild Magic (bug-candidato, motivo aggiornato).
- `src/data/i18n/nomiDuplicati.test.ts`: 3 test nuovi (rinomine approvate con tutte le coppie nome nuovo / nome che resta e controllo che il nome nuovo non sia di nessun altro; chiavi morte; unico bug-candidato rimasto).
- `docs/GLOSSARIO-IT.md`: non elenca questi termini, non toccato. Nelle descrizioni non ci sono link `@UUID[...Item.<Nome inglese>]{vecchio nome}` da aggiornare (cercati con script).

## I 3 casi «da verificare» (letti i JSON in `src/data/pf2e/feats`): sono talenti DIVERSI, quindi rinominati

- Fumesoul (sylph, lineage, liv. 1): «You gain resistance to poison equal to half your level (minimum 1).» ≠ Smokesoul: «You gain the Smoke Blending reaction.» → Fumesoul «Anima di Fumi», Smokesoul resta «Anima di Fumo».
- Hybrid Form (kitsune, liv. 5): «When you Change Shape, you retain elements of your kitsune form…» ≠ Hybrid Shape (anadi, liv. 5): «When using your Change Shape ability, you can assume a bipedal hybrid shape.» → Hybrid Shape «Sembianze Ibride», Hybrid Form resta «Forma Ibrida».
- Skilled Climber (kashrishi, prerequisito athamasi o xyloshi, liv. 5): «You can navigate vertical surfaces with ease.» ≠ Skillful Climber (vanara, liv. 5): «You can scamper up or down surfaces as nimbly as a monkey.» → Skillful Climber «Scalatore Esperto», Skilled Climber resta «Scalatore Abile».

## Chiusura (2026-11-14, decisioni del coordinatore)

- Wild Magic resta «Magia Selvaggia» (badge dello Stregone); Wildborn Magic (talento elfico) diventa «Magia Selvatica» in `translations.ts`, come nelle descrizioni italiane (es. 3NZSRyoulnzsi3sn). Voce bug-candidato tolta dalla whitelist (ora vuota di bug-candidati); test in `nomiDuplicati.test.ts` aggiornato.
- `useLanguage.names.test.ts`: Dragon Shape «Forma di Drago», Shape of the Dragon «Sembianze del Drago» (approvati dall'utente).
- I punti 1 e 2 qui sotto sono quindi risolti.

## Decisioni richieste / problemi (storico)

1. **Wild Magic / Wildborn Magic (resta bug-candidato in whitelist).** La chiave «Wild Magic» sta in `feats.it.json` (non in `translations.ts`) e NON è morta come ipotizzato: `SorcererModal.tsx:274` mostra `<FeatBadge name="Wild Magic" />` (etichetta italiana tramite `useLocalizedFeatName`) e `useLanguage.names.test.ts` (righe 36 e 63) richiede `getContentNameIt('feat','Wild Magic') === 'Magia Selvaggia'`. Nei dati 8.6.1 però nessun talento si chiama «Wild Magic» (`hasWildMagic` cerca `featId === 'wild-magic'`, che non esiste: il badge non può mai risultare «posseduto»). Togliere la chiave rompe badge (esce in inglese) e test; tenerla lascia il duplicato. Scelte: (a) togliere la chiave e il badge/test dello Stregone (richiede file fuori area); (b) tenerla e marcare la voce «voluto». Non ho deciso io.
2. **Test fuori area da aggiornare.** `src/hooks/useLanguage.names.test.ts` righe 90 e 94 hanno ancora i nomi vecchi e ora falliscono (3 test): `["Dragon Shape", "Forma del Drago"]` → `"Forma di Drago"`, `["Shape of the Dragon", "Forma del Drago"]` → `"Sembianze del Drago"` (il terzo test, «l'hook segue la lingua it per tutti i nomi», dipende dalle stesse due voci). È la conseguenza diretta della decisione approvata (non l'ho modificato: fuori elenco). Il file è escluso dal mio `--allow`.

## Verifiche

- `npx vitest run src/data/i18n src/i18n/glossarioVietati.test.ts src/hooks/useLanguage.names.test.ts`: 155 verdi, 3 rossi (solo quelli del punto 2).
- `npm run check:delegato -- --shared --allow "<file del brief>"`: VERDE (area, residui, stili, parità en/it, dati intatti, `tsc -b` 0 errori, eslint 0 problemi). Aggiunta una riga a `docs/LEZIONI-AGENTI.md`.

## Da ricontrollare nel browser

Nessuno (solo nomi in dizionario). Se il QA vuole un colpo d'occhio: scheda in italiano, selettore talenti, cercare «Sguardo Ammaliante» e «Piè Veloce» (desktop 1440 e mobile 375).

## Rimandi nelle descrizioni

Corretti (testo inglese verificato in `src/data/pf2e/feats`):
- `feats.it.json` Mesmerizing Gaze (`gOHBzx5Rqa6TZcrm`): «immune al tuo Sguardo Ipnotico» → «Sguardo Ammaliante» (l'inglese dice «immune to your Mesmerizing Gaze»).
- `feats.it.json` Mighty Dragon Shape (`DFY3X7Mgl9rESQuu`): «Forma del Drago» → «Sembianze del Drago» (inglese: «Shape of the Dragon»).
- `translations.ts` Dragon Shape: «Incantesimo Forma del Drago» → «Forma di Drago» (inglese: spell «Dragon Form», `spells.it.json:459`).

Scansione degli altri rimandi (descrizioni inglesi di tutti i talenti che citano via @UUID o `<em>` i talenti rinominati): nessun altro da correggere. Trovati Acknowledge Fan → Mesmerizing Gaze (la descrizione italiana non cita il nome), Three Clear Breaths → Fleet e Shape of the Cloud Dragon → Dragon Form (rimandi via @UUID: il nome a schermo non è testo nella descrizione italiana). Nessun dubbio aperto.

Prova: `npx vitest run src/data/i18n src/hooks/useLanguage.names.test.ts src/i18n/glossarioVietati.test.ts`: 158 verdi; `feats.it.json` JSON valido.
