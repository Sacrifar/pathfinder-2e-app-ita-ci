# Revisione PR #783 (claude/fix-audit-b)

Punta `9afef68e3`, diff contro `61a3a4644`. Sola lettura del ramo. I comandi sono girati in un worktree staccato nello scratchpad, poi rimosso.

## Esito

**Nessun rilievo alto, medio o basso introdotto dalla PR.** La correzione delle Debilitazioni Metodiche è giusta sul JSON e sul Player Core. La base K16 cambia solo nelle voci dichiarate (20 righe), e i conteggi di `k16Occorrenze.known.ts` tornano: il cricchetto della parte 1, che il delegato non aveva potuto lanciare, è verde. C'è un rilievo basso **preesistente**, fuori dal diff, e uno cosmetico.

## Comandi (uno alla volta, `maxForks=2` per i test)

| Comando | Risultato |
|---|---|
| `rogueDebilitationsTable`, `rogueSneakAttack`, `generalActiveFeats` | 3 file, 82 test verdi |
| `k16Occorrenze.audit.test.ts` (parte 1, campione, con cricchetto, KNOWN_CASES e KNOWN_SPLIT) | 7/7 verdi, 173 regole provate, 48 s |
| `AUDIT_FULL=1 k16OccorrenzeParte4.audit.test.ts` (Ladro compreso) | 2/2 verdi, 356 regole, 351 s |
| `k16OccorrenzeParte2.audit.test.ts` (Inventore: tutti gli `effetto`, Muscular compreso) | 2/2 verdi, 81 regole, 20 s |
| eslint sui file `.ts` cambiati | non rilanciato: il delegato lo dichiara a exit 0 e nel diff non c'è niente di nuovo da segnalare |

`audit-out/k16-occorrenze.json` della parte 1: split `{non-osservabile: 1047, niente-da-classificare: 600}`, uguale a KNOWN_SPLIT. `Debilitating Strike#1:RollOption` sta tra le «da classificare» (è il +1).

Non eseguiti: parte 3 del K16, `k16OccorrenzeStabile`, suite completa, `test:guardie`, tsc, build.

## Alte
Nessuna.

## Medie
Nessuna.

## Basse

1. **Preesistente, fuori dal diff: la finestra del Ladro perde le debilitazioni salvate ma non attive.** In `RogueModal.tsx:439-442` la casella scrive `next` partendo da `chosenDebilitations`, cioè `getActiveDebilitations(...)`: solo le scelte valide a questo livello e dentro il massimo. Due schede che lo mostrano:
   - Ladro 10° con Metodiche e «non può fiancheggiare» salvata. Al 9° la voce non è disponibile; se il giocatore spunta «Infiacchito 1», il salvato diventa `['enfeebled']`. Tornando al 10° «non può fiancheggiare» non torna più.
   - Ladro 15° con due scelte, poi abbassato al 14° (massimo 1). Togliere la prima cancella anche la seconda.

   Questo va contro l'invariante del builder (mai togliere scelte per il livello). Il test nuovo «livello abbassato e rialzato: la scelta salvata torna» copre solo le funzioni, non la finestra. Anche il passo 3 di «Da ricontrollare nel browser» del delegato regge solo se al 9° non si tocca la sezione. Rimedio: costruire `next` da `character.rogueDebilitations`, togliendo o aggiungendo solo l'id cliccato.

## Cosmetiche

2. I due id di Muscular Exoskeleton in `conSpunte` sono dedotti, non misurati (il delegato lo dichiara). L'audit non confronta lo stato delle spunte con la base (`changed` guarda solo `outcome`), quindi nessun giro li conferma. Non cambia esiti.

## Schede provate (reggono, una riga ciascuna)

- Ladro 10° con le sole Metodiche: offre enfeebled, speed-penalty, prevent-flanking, reduce-cover (test `it.each`, slug e `_id`).
- Tattiche e Metodiche insieme: `prevent-flanking` compare una volta (una riga della tabella con `feat` o `orFeat`).
- Metodiche al 10° e personaggio al 9°: `getEffectiveFeats` scarta il talento, quindi la voce non c'è e l'id salvato resta in `rogueDebilitations`.
- Classe Doppia, Ladro come seconda classe: `isRogue` la vede, la spunta sull'arma c'è.
- Dopo `migrateFeatIds` il `featId` è lo slug: `hasFeat` confronta slug e `rawId` anche per `orFeat` (`CkK7WwaWnrLXK9sW` = `_id` del JSON).
- Spunta sull'arma: l'id `rogue:debilitating-strike:prevent-flanking` e i testi IT/EN sono invariati, e `weaponOptionalModifiers` la legge come prima.
- Guardia dei letterali di talento (`featSlugConstantsLib`): scende negli oggetti annidati di qualunque proprietà, quindi anche `orFeat: { slug, rawId }` è controllato.
- Regola: JSON di Debilitating Strike, sotto-opzione `prevent-flanking` con `or: [tactical, methodical]`; Player Core, Methodical Debilitations (Mastermind) con le due debilitazioni, flanking e copertura. Coincidono.
- Base K16: tra le due punte cambiano solo `conSpunte` (+2 Muscular), `effetto` (+2 Muscular), `atteso` (+1 DS#0) e `senza-possessore` (−17 DS); inventario e impronta sono invariati. Conti: −17 +1 −2 +15 = −3 su KNOWN_CASES, −4 +1 = −3 su KNOWN_SPLIT, e la parte 1 li conferma.
- Lezione in `docs/lezioni/test-tipi-lint.md`: torna con il codice. `sample()` prova le `niente`/`senza-possessore` solo a campione; `UPDATE` salta le parti 2-4 e fa riscrivere tutto alla parte 1.

## Confronto col report del delegato (`docs/report/fix-audit-b.md`)

- Quello che dichiara, il codice lo fa: `orFeat` solo su `prevent-flanking`, base modificata a mano solo nelle voci elencate, sei conteggi uguali alla sua tabella.
- «Parte 1 non verificata»: ora è verificata, verde.
- Non detto nel report: la finestra del Ladro scarta le scelte non attive (basso 1, preesistente).
- Attribuzione dei commit: non ricontrollata commit per commit. Gli esiti che ne derivano (Debilitating Strike con un possessore, Muscular `effetto`) sono confermati dalle parti 4 e 2.

## Correttivo `9afef68e3` → `3557f5922` (bassa 1)

Elenco chiuso: solo le righe cambiate (`rogueDebilitations.ts`, `RogueModal.tsx`, `character.ts`, test DOM nuovo).

**Esito: la bassa 1 è chiusa, nessun difetto nuovo.**

| Comando | Risultato |
|---|---|
| `RogueModal.debilitazioni.dom.test.tsx` (nuovo), `rogueDebilitationsTable`, `rogueSneakAttack` e una sonda mia | 4 file, 40 test verdi |
| eslint sui file `.ts`/`.tsx` cambiati | pulito |

1. **Chi legge `character.rogueDebilitations`.** A `3557f5922` l'unico lettore è `rogueDebilitations.ts` (`getActiveDebilitations`, `toggleDebilitation`); gli altri passano da `getActiveDebilitations` (spunte sull'arma, finestra) o copiano il campo senza guardarlo.
   - `''` viene filtrato dopo `placesAtLevel`: sonda `['']` e `['', '']` al 15° → nessuna debilitazione attiva, nessuna spunta sull'arma.
   - Il disabilitato della finestra conta solo le attive, quindi un posto vuoto non conta come scelta fatta.
   - Ricalcolo, stampa e scheda non leggono il campo.
   - `migrateCharacter` non lo tocca, l'esportazione JSON lo copia, e `sanitizeForFirestore` (`JSON.parse(JSON.stringify)`) conserva `''`.
   - `gmSession` non lo legge. La Doppia Classe (vista e `applySecondaryClassModalChange`) è provata nel test DOM.
2. **Schede vecchie senza `''`.** Il calcolo delle attive è identico a prima: prima si filtrano le disponibili, poi si taglia al massimo. I casi «scheda vecchia senza il campo» e «con Sanguinante del 12° e livello 10» sono verdi.
3. **Invariante del builder.** Sonda al 10° con salvato `[prevent-flanking, enfeebled]`, dove `enfeebled` è la scelta fatta al 9°: tolgo `prevent-flanking` e il salvato diventa `['', 'enfeebled']`, con nessuna attiva né al 10° né al 9°. L'invariante **non è violato**:
   - nessuna scelta è cancellata (`enfeebled` resta salvata);
   - il solo cambio di livello non cambia mai il salvato;
   - l'effetto al 9° nasce da un'azione esplicita del giocatore (ha liberato il posto), non dal livello;
   - spuntando di nuovo al 9° il posto vuoto si riempie.

   È una scelta di comportamento documentata dal delegato. L'alternativa (`enfeebled` che al 10° prende il posto liberato) sarebbe peggiore.

Nota preesistente, non introdotta qui: un salvato con un id ripetuto (`['enfeebled', 'enfeebled']`) dà due attive uguali. Era così anche prima; `toggleDebilitation` non crea doppioni, perché toglie l'id prima di rimetterlo.
