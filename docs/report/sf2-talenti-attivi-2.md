# Report sf2-talenti-attivi-2 (chiusura delle 2 BASSE del reviewer su sf2-talenti-attivi)

Branch `lavoro/sf2-talenti-attivi` (merge di `lavoro/seguiti-finali-2` fatto all'inizio). Niente push.

## Esito
Fatto: le 2 BASSE sono chiuse, con un test ciascuna.

## File e comportamento
1. `src/utils/strikeMap.ts` `hasAgileGrace`: tolto l'OR `|| character.feats?.some(f => f.featId === 'agile-grace')` (ridondante: `characterHasFeatId` risolve già slug e `_id`) che scavalcava il filtro dei talenti d'archetipo inattivi. Con Archetipo Gratuito spento e Agile Grace in slot archetipo il passo MAP agile torna 4 (-4/-8); con la variante accesa resta 3 (-3/-6). Firma invariata: i chiamanti passano già un `Character` completo (leggono `variantRules` a runtime).
2. `src/components/desktop/ImpulsePanel.tsx`: `hasSafeElementsFeat` e `getBlastFeatAccess` ricevono `{ level, feats: getActiveFeats(character) }` invece di `character.feats` grezzo; `character.variantRules` aggiunto alle dipendenze dei due `useMemo`. Con FA spento e Safe Elements in slot archetipo la Pacifying Infusion non compare, e le opzioni dell'Esplosione legate ai talenti (Weapon Infusion, Versatile Blasts, ecc.) non si attivano da una voce inattiva. Helper di `kineticistBlast.ts` non toccati (il filtro sta al chiamante, come fa il resto di ImpulsePanel).
   - Regola implementata (description di Safe Elements, già implementata in precedenza): il talento concede l'azione Pacifying Infusion; qui cambia solo quando il talento conta come posseduto (slot archetipo senza Archetipo Gratuito = slot inesistente).

## Test
- `src/utils/strikeMap.test.ts` (+1): Agile Grace come slug in slot 'archetype': FA spento → `hasAgileGrace` falso, passo 4, MAP -4/-8; FA acceso → vero, passo 3, MAP -3/-6.
- `src/components/desktop/ImpulsePanel.test.tsx` (+1): Safe Elements L14 in slot 'archetype': base (slot di classe) mostra «Pacifying Infusion»; FA spento → assente (la voce resta in `feats`); FA acceso → presente.

## Comandi eseguiti
- `git checkout lavoro/sf2-talenti-attivi && git merge lavoro/seguiti-finali-2`, `npm install`: ok.
- `npx vitest run src/utils/strikeMap.test.ts`: 8 verdi. `npx vitest run src/components/desktop/ImpulsePanel.test.tsx src/utils/kineticistBlast.test.ts`: 18 verdi.
- `npm run audit:effects`: verde (17 file, 97 test).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc -b 0 errori, eslint 0 problemi su 10 file; area saltata, nessun `--allow` nel brief).

## Non verificato
Il test sulle opzioni dell'Esplosione (`blastAccess`) non è autonomo: passa dallo stesso filtro `getActiveFeats` del Safe Elements, provato solo via Pacifying Infusion. Suite completa e browser non eseguiti.

## Da ricontrollare nel browser
1. Guerriero L10 con Agile Grace scelto a mano nello slot archetipo e Archetipo Gratuito spento: l'arma agile mostra MAP -4/-8; riaccendendo la variante -3/-6.
2. Cinetista L14 con Safe Elements nello slot archetipo e FA spento: nel pannello Impulsi non c'è Pacifying Infusion; con FA acceso compare.

## Lezione nuova / Candidato hook / Candidato strumento
Nessuna lezione nuova. Candidato strumento: già segnalato in sf2-talenti-attivi.md (confronto FA spento vs assente per ogni lettore); questi due casi (un `||` con lettura grezza accanto all'helper filtrato, helper che riceve `{feats}` nudo) ne sono esempi: un grep di `character.feats` accanto a `characterHasFeatId` li avrebbe visti.
