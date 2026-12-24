# Lotto B11: effetti di gittata del Ranger / arco (dopo la revisione)

Fonti: `docs/report/sf2-gittata-seguiti.md:22-23`, `sf2-audit-gittata.md:37`. JSON letti per intero: `effect-impossible-shot`, `effect-favorable-winds`, `effect-featherlight-fletching`, `effect-aquatic-combat`, il talento Favorable Winds, l'oggetto Featherlight Fletching. Manuali: Battlecry! (Featherlight Fletching, uguale al JSON), Ancestry Guide (Favorable Winds).

## 1. Shared Prey / Share Hunter's Edge: già fatto, nessuna modifica
Il branch `sf2-condividi-cacciatore` è già unito (commit 577ee55a4, 627c0278e, 07cd88981, 7328661bc, 5b7895ef9, 70f0704ea): 4 voci nel catalogo degli alleati (`ownedBy` Shared Prey / Warden's Boon / Triple Threat), gittata di Hunt Prey in `getRangePenaltyRules`, compagno animale con i numeri. `allyBuffCatalogShareEdge.test.ts` passa.

## 2. Gli altri quattro (spunte del pannello situazionale, come il Lanciabombe)
La libreria degli effetti scarta `AdjustStrike`/`ItemAlteration` e le scelte su oggetti posseduti: per questo spunte (`rangeToggles.ts`, righe in `situationalEffects.ts`, lettura in `getWeaponRange`).

| Effetto | Spunta | Quando c'è la riga | Cosa cambia |
|---|---|---|---|
| Impossible Shot | nessuna | mai | **non modellato**: viene da una carta del Hero Point Deck che la scheda non modella (decisione del coordinatore dopo la revisione). Riga tolta, lettura tolta; resta eccezione in `rangeRules.known.ts` |
| Favorable Winds | `favorable-winds` | talento + arma con incremento (`hasRangeIncrement`: proprio, tabella, thrown-N) | +10 ft se l'incremento (dopo le altre aggiunte) è ≤ 10, mai su attacco senz'armi |
| Featherlight Fletching | `featherlight-fletching:<slug arma>` | oggetto in inventario (una riga per arma con incremento) **oppure** spunta già accesa | ×2 sull'arma spuntata; la spunta è lo stato «attivata» (dura 1 minuto anche a oggetto consumato: la riga resta finché è accesa, per spegnerla) |
| Aquatic Combat | `aquatic-combat` | **per tutti** (regola d'ambiente) | incremento ×0,5 (non con runa `underwater`); spunta −2 circostanza all'attacco per armi contundenti/taglienti **anche in mischia** (non con runa `underwater`); resistenza 5 ad acido e fuoco (regole `Resistance` in `activeRules.ts`); Fuori Guardia = −2 circostanza alla CA se non c'è velocità di nuoto (buff `effect:Aquatic Combat` via `recalcEffects.ts`, velocità del ricalcolo in corso; non con nuoto solo condizionale; non nella vista di una forma che nuota) |

Test: `src/utils/rangeEffetti.test.ts` (13 test): Favorable Winds (soglia, unarmed, talento), Featherlight (arma scelta, attivata senza oggetto, con Far Shot), Aquatic Combat (gittata, runa, −2 in mischia, riga per tutti, resistenze e CA con/senza nuoto), Impossible Shot (nessuna riga). Baseline `situationalNoChange.baseline.json` rigenerato: solo il gruppo `aquatic-combat` aggiunto. `rangeRules.known.ts`: Favorable Winds (2 righe), Featherlight e Aquatic Combat «gestite», Impossible Shot «eccezione».

## 3. Limiti dichiarati
- **Aquatic Combat, non applicato dalla scheda**: niente incantesimi/azioni di fuoco e danno da fuoco azzerato (scritto nel testo della riga); eccezione delle creature anfibie/acquatiche PNG (il giocatore non spunta il −2 «che attraversa l'acqua»: è una spunta sul tiro). Fuori Guardia si basa sulla velocità di nuoto del ricalcolo in corso (`recalculateSpeed` gira prima di `processEffectBonuses`); una velocità di nuoto solo condizionale (`conditionalSpeeds`) non dà il Fuori Guardia automatico, e la vista di una forma da battaglia che nuota (squalo) non prende il −2 (`battleFormView.ts`); scritto nel testo della riga. Il dimezzamento di un incremento dispari dà un decimale (15 → 7,5 ft), non arrotondato.
- **Featherlight Fletching**: nessun vincolo «una sola arma» (se si spuntano due armi raddoppiano entrambe); la durata di 1 minuto non scade da sola.
- **Favorable Winds**: la durata (un Colpo) non scade da sola; la parte sul vento (nessuna penalità circostanza al tiro) resta testo del talento.
- **Nomi**: «Combattimento Acquatico» da approvare (lo fa il coordinatore); il nome della fonte nella riga resta inglese («Aquatic Combat»). «Venti Favorevoli» e «Impennatura Leggerissima» vengono dai dati.

## 4. Verifiche
`npx tsc -b` pulito; eslint 0 problemi sui file toccati; test mirati (rangeSeguiti, weaponRange, situational*, activeEffects, rangeEffetti, rangeRules.audit) verdi; `check:delegato --audit` e `npm run audit:effects`: vedi il messaggio finale. Non verificato nel browser: **Da ricontrollare nel browser**: la riga «Aquatic Combat» nel pannello (anche senza armi), resistenze e CA da acceso, il −2 sul tiro di una spada, la gittata nella finestra dell'attacco con Favorable Winds e Featherlight.

**Correzione (decisione del coordinatore):** Combattimento Acquatico non è più una riga/spunta del pannello situazionale ma l'effetto della libreria (+Bonus → Effetti, categoria «altro», `effect-aquatic-combat.json`, nome IT «Combattimento Acquatico»); stessi numeri di prima letti da `isAquaticCombatOn` (`rangeToggles.ts`) in weaponRange/activeRules/battleFormView; la regola Resistance viene dall'effetto (errata `Aquatic Combat` tiene solo quella); una vecchia spunta `aquatic-combat` salvata non ha più effetti.

Lezione nuova: nessuna.
