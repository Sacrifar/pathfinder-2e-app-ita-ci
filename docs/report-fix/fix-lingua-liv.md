# Fix lingua: "Lv" diventa "Liv."

Branch `fix/lingua-liv` (base `test/controlli-audit`). Decisione utente 2026-11-13: in italiano "Livello" abbreviato è "Liv.", mai "Lv"/"Lv.".

## Punti cambiati
1. Nuova chiave `ui.levelAbbr` (en "Lv.", it "Liv.") in `src/i18n/en.ts` e `it.ts`. Valori italiani corretti in `it.ts`: `champion.lv`, `monk.lv`, `oracle.greaterRevelation`, `oracle.greater`, `druid.elementalShape`, `druid.dragonShape`, `druid.plantShape`, `druid.monstrosityShape`.
2. Componenti con la sigla cablata, ora via `t('ui.levelAbbr')` o, dove c'era già il ramo `language === 'it'`, con "Liv." nel ramo italiano: `CharacterListPage`, `BrowsePage`, `FeatsPanel`, `WitchModal`, `DruidModal`, `OracleModal`, `CommanderModal`, `ChampionModal`, `ClericModal`, `FighterModal`, `GuardianModal`, `GunslingerModal`, `MagusModal`, `RogueModal`, `WizardModal`, `TopBar` (fallback). Il ramo inglese resta "Lv.".
3. Regola `lv-livello` in `src/i18n/glossario-vietati.json` (`\bLv\b\.?`, correct "Liv."), caso in `glossarioVietati.test.ts`, riga "Abbreviazioni" in `docs/GLOSSARIO-IT.md`.
4. `docs/audit/lingua-baseline.json` rigenerata (desktop e mobile): le 14 voci "Lv" sono sparite.

Non toccato: `ui.levelShort` ("Liv" senza punto, non è "Lv") e `armor.levelAbbr`, già "Liv.".

## Segnalazione
In `OracleModal.tsx` (righe 472 e 475) "Sblocca: Liv. 11 (Major Curse)" / "Liv. 17 (Extreme Curse)": non esiste in `it.ts` né in `translations.ts` una traduzione italiana di "Major Curse"/"Extreme Curse", quindi resta l'inglese tra parentesi. Terminologia nuova da decidere all'utente.

## Verifiche
- `npx tsc -b`: pulito.
- `npx vitest run src/i18n src/data/i18n`: 6 file, 43 test verdi (incluso "termini vietati nei testi attuali": nessun "Lv" nei testi italiani).
- `npm run qa:lingua` (dev server su porta 5197, perché la 5183 era occupata da un altro server con codice vecchio): 14 voci risolte, 0 nuove; poi aggiornata la baseline e due giri di controllo, vedi sotto.

## Da ricontrollare nel browser
- `/characters`: il tag del livello sulla card del PG dice "Liv. 5", non "Lv 5".
- Scheda, tab Talenti: le etichette di livello dei talenti dicono "Liv N".
- Modale Strega (clic sul nome classe), tab Talenti/Lezioni: "(Liv. 2)", "Lezioni Base (Liv. 2)"... Modali Druido, Oracolo, Comandante, Guerriero, Guardiano: intestazione "Classe - Liv. N" e badge di livello.
- Nessun doppio punto ("Liv..") o spazio mancante.
