# Stampa: «Repertorio N/limite» e righe vuote (QA n274-B1)

## Esito
Corretto, branch `claude/fix-stampa-repertorio-potenziati` (base 4d74a5749). La stampa contava anche le versioni potenziate in automatico dei distintivi.

Ora conta come il pannello (`SpellsPanel`, `renderSpellLevelGroup`): gli incantesimi di quel rango più i potenziati imparati a quel rango. Le potenziate in automatico restano stampate.

## Distintivi gratuiti (sacri e Rianimatore)
Sono gratuiti come **distintivi** (`getCountedSignatureSpells`), non come repertorio, quindi qui `getCountedSignatureSpells` non entra:
- Sacred Spells: i due scelti entrano nel repertorio e il limite del loro rango cresce di 1; contano lì e si bilanciano. La loro versione innalzata da sé non conta.
- Rianimatore: Evoca Non Morto va imparato normalmente (Book of the Dead: «with Summon Undead in your repertoire, it becomes a signature spell»), quindi occupa il posto del suo rango; non quelli superiori.

## File
`src/utils/printSpells.ts` (campo `knownCount`), `src/utils/printSpellPage.ts`, test in `printSpellPage.test.ts` e nuovo `printRepertoireCount.test.ts`.

## Comandi eseguiti
- Test della stampa (22 file), maxForks=2: 222 verdi.
- `tsc -b` ed eslint sui 4 file: puliti.
- test:guardie (base 857962b56 unita): tutto verde.
- check:delegato senza `--audit`: ESITO VERDE.

## Test visti rossi prima del fix
`printSpellPage.test.ts` › «Repertorio N/limite… contano solo chi occupa un posto» (`2/4` invece di `1/4`). I 2 casi di `printRepertoireCount.test.ts` sono stati scritti dopo il fix.

## Checklist
1. Test rosso prima del fix: sì (vedi sopra). 2-3. Stringhe: n.a. 4. Slug e `_id`: n.a. (confronto sugli id risolti, come il pannello). 5. Livello: n.a. 6-7. n.a. 8. Desktop e mobile: la stampa è una sola. 9. Doppia applicazione: n.a. 10. Sì. 11. Regola: sopra. 12. Advisor: non consultato (fix di due righe sul comportamento del pannello). 13. Solo il repertorio di classe ha `knownLimit`. 14. Test della stampa. 15. Pannello già corretto; corretta la stampa. 16. Nessuna chiave nuova a schermo.

## Da ricontrollare nel browser
`SS1-bardo-incantesimi-sacri-L8`, stampa: rango 2 «Repertorio 0/3» con 3 righe vuote, e il sacro innalzato ancora stampato.

## Non verificato
Browser e stampa reale; suite completa, audit, build.
