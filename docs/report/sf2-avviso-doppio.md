# SF2 avviso doppio: due «+» rapidi sul livello (QA SF2-1, P4-b)

## Esito
Fatto, 1 punto, branch `lavoro/sf2-avviso-doppio` (base `lavoro/seguiti-finali-2`). Commit nel messaggio a Coord-A. Area builder-livelli: revisione `pf2e-reviewer` richiesta dal brief (non lanciata da questa sessione).

## Causa
In `DesktopCharacterLayout.tsx` l'effetto che annuncia «Livello N: K scelte da fare» partiva appena il foglio conteneva il personaggio del nuovo livello. A piano nascosto il piano si costruisce subito, quindi ogni clic annunciava il suo livello; a piano visibile succedeva se il piano raggiungeva il livello 2 prima del secondo clic (~100 ms). Nessun accorpamento tra clic.

## Stati limite considerati (prima del fix)
Piano visibile / nascosto × clic singolo; due clic a 50 / 100 / 400 ms; «+» poi «−» che torna al livello di partenza; tre «+» e un «−»; campo Livello mobile digitato (un solo `changeLevel` al blur/Invio); livello uguale all'attuale (già scartato in `changeLevel`).

## File e comportamento
[DesktopCharacterLayout.tsx](../../src/components/desktop/DesktopCharacterLayout.tsx):
- `changeLevel` (punto unico di tutti i comandi: barra in alto, barra del piano, campo mobile) non annuncia più subito: segna il livello da annunciare e riavvia un timer di quiete `LEVEL_NOTICE_SETTLE_MS = 350` ms (`useState` `settledLevelNotice` + timer in ref, pulito allo smontaggio).
- L'effetto di annuncio parte solo quando il livello è «assestato» (`settledLevelNotice === livello atteso`) E il foglio ha il personaggio di quel livello (e, a piano visibile, il piano lo ha raggiunto): invariati i controlli e il conteggio del badge di L-b.
- Più cambi ravvicinati (< 350 ms l'uno dall'altro) → un solo avviso, del livello finale, con K uguale al badge. Una pausa ≥ 350 ms (es. 400 ms) → un avviso per livello, come prima.
- Decisione sul ritorno al livello di partenza («+» poi «−» a 100 ms): **nessun avviso**. Motivo: non è cambiato nulla da annunciare, stessa regola già in uso per una richiesta del livello attuale (`changeLevel` esce senza avviso); il campo livello mostra già il valore. La base si azzera a ogni raffica, quindi il «+» successivo annuncia normalmente (provato).
- Effetto collaterale voluto: l'avviso di un clic singolo arriva ~350 ms dopo il clic (prima: appena il piano era pronto).

Test: [DesktopCharacterLayout.level.dom.test.tsx](../../src/components/desktop/DesktopCharacterLayout.level.dom.test.tsx), nuovo blocco «clic ravvicinati sul livello» con timer finti (solo setTimeout/clearTimeout), per piano visibile e nascosto: un «+» → un avviso; due «+» a 50 e a 100 ms → un solo avviso del livello 3 (a piano visibile = badge); due «+» a 400 ms → due avvisi; «+» poi «−» a 100 ms → nessun avviso e il «+» seguente annuncia; tre «+» e un «−» → un avviso, livello 3. Rossi prima (con attesa a 0 ms: 7 rossi su 11), verdi dopo. Un test mobile esistente («mousedown → … → click … un solo avviso») aspettava l'avviso dopo soli 100 ms: ora aspetta `noticeStarting('Livello 10')` (cambio dovuto al ritardo voluto, non per ottenere verde).

## Comandi eseguiti
- `npx vitest run` su `DesktopCharacterLayout.level.dom.test.tsx`, `levelSections.test.ts`, `ActionNotice.dom.test.tsx`, `src/components/mobile`: 5 file, 150 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 2 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: ESITO VERDE.

## Misure CSS
nessun CSS toccato.

## Non verificato
Nessun browser aperto. Suite completa non lanciata (spetta al coordinatore). Il ritardo percepito dall'avviso (~350 ms) non è provato a occhio.

## Da ricontrollare nel browser
- Desktop 1440, piano visibile: due «+» a ~100 ms → un solo avviso «Livello N+2: K…», K uguale al badge. Idem con «Nascondi piano».
- Un solo «+»: l'avviso compare ~mezzo secondo dopo, uno solo.
- «+» poi subito «−»: nessun avviso. «+», pausa di un secondo, «+»: due avvisi.
- Campo Livello mobile (digitato + Invio/blur): un solo avviso come prima, con lieve ritardo.

## Correttivo (revisione: 1 bassa)
Difetto: un avviso in sospeso restava bloccato se il livello cambiava da fuori durante l'attesa (altra scheda, sync cloud), e la raffica successiva usava la base vecchia.
[DesktopCharacterLayout.tsx](../../src/components/desktop/DesktopCharacterLayout.tsx):
- Effetto di annuncio: a raffica assestata, se il foglio non ha più il livello atteso, `pendingLevelNotice` si svuota (niente avviso di un livello che il foglio non ha, niente blocco della raffica dopo).
- `changeLevel`: la base della raffica si prende dal personaggio al primo clic di ogni raffica e anche quando il livello in sospeso non è più quello del personaggio (cambio da fuori prima che scada l'attesa). Con piano in ritardo e raffica già assestata il comportamento di prima resta (base conservata, nessun avviso se si torna alla partenza).
Test (timer finti), [DesktopCharacterLayout.level.dom.test.tsx](../../src/components/desktop/DesktopCharacterLayout.level.dom.test.tsx), blocco «cambio dall'esterno durante l'attesa e smontaggio»: (1) da 5, «+» (6), da fuori 7 entro 350 ms → nessun avviso del 6; poi «−» e «+» tornano a 7 → nessun avviso; (2) dopo il cambio da fuori, da 7 due «−» → un avviso «Livello 5»; (3) cambio da fuori e nuovo clic prima della scadenza, «−» e «+» tornano a 7 → nessun avviso; (4) smontaggio durante l'attesa → `vi.getTimerCount()` 0 e nessun avviso. 47/47 verdi nel file.
Comandi: vitest sul file verde; `npx tsc -b` pulito; eslint sui 2 file pulito; `check:delegato` verde (vedi esito nel messaggio al coordinatore).
Non verificato: i test nuovi non sono stati rieseguiti sul codice vecchio per vederli rossi (il ragionamento dice che 1 e 2 lo sarebbero); nessuna prova nel browser.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: test-tipi-lint.md — per test con timer finti su layout con piano (`useWarmPlanCharacter`) basta `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })` + `act(async () => vi.advanceTimersByTimeAsync(ms))`; con `toFake` ridotto non si bloccano le fette del piano né le promesse.
- Candidato hook: nessuno. Candidato strumento: nessuno.
