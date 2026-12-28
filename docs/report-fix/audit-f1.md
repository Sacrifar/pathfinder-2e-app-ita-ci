# Report lotto F1: audit scelte-nel-testo e parità suboptions

Esito: fatto. Due audit nuovi in `src/audit/` (`textchoices.audit.test.ts`, `suboptions.audit.test.ts`), libreria pura `auditLib.ts` con test `auditLib.audit.test.ts` (9 test verdi: le 3 prove attese più varianti), tabella `suboptions.handlers.ts`, whitelist `docs/audit/overrides/textchoices.json` (vuota), riassunto `docs/audit/CONTROLLI-TESTO-E-SUBOPTIONS.md`.

- `npm run audit:effects` scrive `audit-out/text-choices.json` (485 segnalati su 6486 talenti: alta 19, media 174, bassa 292) e `audit-out/suboptions.json` (30 fonti segnalate).
- Perimetro suboptions: solo talenti/gear/armi/armature/scudi/retaggi (il loader non carica class feature/azioni/ascendenze/incantesimi): la sez. 3.1 dell'analisi ne conta di più.
- `SUBOPTION_HANDLERS`: solo Weapon Infusion (commit 1e5238ab; NON riverificato le 8 varianti in questa sessione: fidato del commit). Le altre voci "gestite da codice" restano "da verificare".
- Falsi negativi noti del controllo testo: Holy Flower, Special Sentinel Technique, Future Spell Learning.
- Modifica a package.json: non necessaria (`audit:effects` raccoglie già `*.audit.test.ts`).
- Lezione: un `node -e` con `\b` dentro doppi apici bash scrive il carattere backspace nel file; usare uno script `.cjs` con `String.fromCharCode(92)`.

Da ricontrollare nel browser: nulla.
