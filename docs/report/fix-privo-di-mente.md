# «senza mente» → «privo/a/i/e di mente»

## Esito

Fatto. Nei testi italiani mostrati a schermo non resta nessun «senza mente», e la guardia del glossario lo vieta.

## File cambiati e comportamento

- 29 file di testo (`data/ancestryDescriptionsIt.ts`, `classFeatureDescriptionsIt/summoner.ts`, `classSpecializationDescriptionsIt.ts`, `data/i18n/` con background, talenti, oggetti e creature): frasi accordate una per una. Identificatori, chiavi e campi `en` non toccati.
- `i18n/glossario-vietati.json`: regola `senza-mente` (`senza ment[e|i]`, anche dentro il testo dei collegamenti).
- `i18n/glossarioVietati.test.ts`: test della regola; le descrizioni delle stirpi (`ancestryDescriptionsIt.ts`), che prima la guardia non leggeva, ora sono scansionate.
- `docs/GLOSSARIO-IT.md`: la riga di Mindless dice che vale anche nel testo descrittivo.

## Comandi eseguiti

- `glossarioVietati` con la regola e prima delle correzioni: rosso, con l'elenco delle voci da correggere. Dopo: 69 test verdi.
- `vitest run src/i18n src/data/i18n src/utils/seguiti3ItalianResidue src/data/itemSpells.census src/utils/testResetModulesScan`: 52 file, 661 test verdi.
- `npx tsc -b`: pulito. `npm run lint`: 0 errori, 60 avvisi preesistenti.

## Cosa NON è verificato

- Suite completa, `test:isolated`, audit, `test:guardie`, build: li fa la CI.
- Niente prova nel browser.

## Da ricontrollare nel browser

Cambiano solo testi: a 1440 e a 375 basta leggere la frase. In EN non cambia nulla.

1. Sfoglia → Stirpi → Scheletro, descrizione: «creature prive di mente e di molte delle capacità…».
2. Sfoglia → Oggetti → «Horn of Exorcism» (nome italiano mostrato dall'app), «Scuoti i Morti»: «anche una creatura priva di mente con quel tratto».
3. Sfoglia → Talenti → «Necrologist Dedication» (nome italiano mostrato dall'app): «Ha i tratti privo di mente e non morto».
4. Personaggio Evocatore con eidolon Costrutto, descrizione dell'eidolon: «non è un servitore privo di mente».

## Visto di passaggio

- Il commento di `utils/necromancerThrallModel.ts` dice ancora «senza mente»: non va a schermo, lasciato.

## Decisioni

- **«senza anima né mente»** (Osoyo, `l60`): l'originale è «without its soul and mind», non il tratto Mindless; resa così invece di «privo di anima e di mente».
- **«un fungo, una melma o una pianta privi di mente»**: «mindless» vale per tutti e tre, quindi plurale maschile.
- **Scheletro**: «prive di mente e di molte delle capacità», per non ripetere «prive».
- La regola vieta solo «senza mente/menti»: «senza una mente propria» resta possibile.
