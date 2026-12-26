# SR24 — Tipi di danno in inglese nell'UI italiana

Esito: entrambi i punti corretti, un test per punto verde. Base `lavoro/seguiti-registro` (7296d715).

## Punto 1 — Posizione della Pioggia di Braci: chip «1d4 fire»
- Causa: `localizeStanceDamageType` ([monkStances.ts](../../src/utils/monkStances.ts)) conosceva solo contundente/perforante/tagliente; il Colpo della posizione (STANCE_STRIKES) di Pioggia di Braci ha tipo `fire`, che restava inglese. Il chip è nella tab Posizioni (e nella panoramica) di MonkModal.
- Fix: la funzione ora passa per la tabella dei tipi di danno già in uso (`localizeSpellDamage` di `spellText.ts`, la stessa dei danni degli incantesimi): «1d4 fuoco». `StanceInfo.damageType` allargato a `string` (il tipo stretto escludeva `fire` già oggi, con cast).
- Stessa causa in altre posizioni: Stoked Flame ecc. usano la stessa funzione e ora sono coperte; test sul complesso delle posizioni (nessun tipo inglese in IT).
- Non toccato (fuori incarico): le descrizioni «Stance: Monastic Archer Stance» e «shattering earth» segnalate dal QA come traduzioni; i dati `damageType`/`damageDice` scritti a mano in `rawStances()` (es. Pioggia di Braci 1d6 tagliente) vengono comunque sostituiti da quelli del Colpo in `getAllStances()`.

## Punto 2 — Sconvolgimento Interiore: «force/spirit/vitality/void»
- Colonna: NON è un errore di colonna. Le parole stanno nel `<select>` del tipo di danno dentro `spell-row-damage` ([SpellRow.tsx](../../src/components/desktop/SpellRow.tsx)), non in `spell-row-range`; il QA le ha lette dal testo della pagina senza distinguere la colonna. La gittata dell'incantesimo (`spell-row-range`) resta separata.
- Causa: le `<option>` mostravano il valore grezzo (`{ty}`).
- Fix: nuova `qiDamageTypeLabel(type, language)` in [qiSpellDamageTypes.ts](../../src/utils/qiSpellDamageTypes.ts) (stessa tabella `localizeSpellDamage`, così l'etichetta coincide col testo del danno accanto): forza / spirito / vitalità / vuoto, più i tipi di Elemental Fist ed Entwined Energy Ki (elettricità, contundente, fuoco, tagliente, gelo, acido, sonoro). Termini scelti: quelli già usati nel danno degli incantesimi (`vitalità`, `spirito`); la voce `damage.vitality` di it.ts dice «Vitale»/«Spirituale» (altra tabella, per altri usi): le due tabelle divergono ma non le ho unificate (fuori incarico).

## Punto 3 (aggiunto da Coord-A) — Creatura Mutaforma: «Hybrid»/«Animal» nelle Opzioni dei talenti
- Il select è in `SituationalEffectsPanel` («Opzioni dei talenti»): Werecreature Dedication (flag `changeShape`, valori `hybrid`/`animal`) e Hybrid Shape (solo `hybrid`). Il pannello cerca la chiave `situational.pickOption.<valore>`; mancando, ripiegava sul valore con l'iniziale maiuscola.
- Fix: aggiunte `situational.pickOption.animal` = «Animale» e `.hybrid` = «Ibrida» (en: Animal / Hybrid) in it.ts e en.ts. Valori salvati invariati. «Ibrida» (forma) come da brief; il resto del progetto usa «Forma ibrida» (situazionale) e «Ibrido» (pulsante del modale Werecreature): non uniformati.
- Test: `src/utils/werecreaturePickLabels.test.ts` (2). Limite: non c'è DOM, il test replica la regola di ricerca della chiave del pannello e legge i valori reali dalle regole dei talenti.

## File cambiati
- src/utils/monkStances.ts, src/utils/qiSpellDamageTypes.ts, src/components/desktop/SpellRow.tsx
- test: src/utils/monkStances.test.ts (2 test nuovi), src/utils/qiSpellDamageTypes.test.ts (1 nuovo)
- src/i18n/it.ts, src/i18n/en.ts (2 chiavi `situational.pickOption.animal/hybrid`), test nuovo src/utils/werecreaturePickLabels.test.ts

## Comandi
- `npx vitest run src/utils/monkStances.test.ts src/utils/qiSpellDamageTypes.test.ts`: 10 passati.
- `npx vitest run` su werecreaturePickLabels, archetypeLabels, monkStances, qiSpellDamageTypes: 36 passati.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: VERDE (tsc 0 errori, eslint 0 problemi, i18n allineati, dati intatti; area saltata, manca --allow).

## Da ricontrollare nel browser
- Monaco con Posizione della Pioggia di Braci, in IT: tab Posizioni, chip «1d4 fuoco»; la panoramica con la posizione attiva mostra «1d4 fuoco».
- Monaco con Qi Spells (Sconvolgimento Interiore), tab Focus, in IT: nel selettore del danno opzioni forza/spirito/vitalità/vuoto; il valore scelto coincide col testo del danno accanto.
- PG con Werecreature Dedication, in IT: pannello Effetti situazionali → «Opzioni dei talenti», il select di Cambiare Forma offre «Animale» e «Ibrida».

## NON verificato
- Nessuna prova nel browser. Test dei componenti non scritti (non c'è DOM): provate le funzioni pure usate dal JSX.
