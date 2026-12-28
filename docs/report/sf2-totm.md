# sf2-totm: le RollOption `toggleable: 'totm'` non sono mai accese di default

## Esito
Fatto. Branch `lavoro/sf2-totm` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push. Verifiche: vedi «Comandi eseguiti».

## Causa
[activeRules.ts](../../src/utils/activeRules.ts) `applyRollOptionRules`: la spunta «situazionale» era riconosciuta solo con `rule.toggleable === true`. Una regola con `toggleable: 'totm'` (stringa) e senza predicato cadeva nel ramo «opzione semplice» e finiva SEMPRE in `facts.rollOptions`. Ogni modificatore con predicato su quell'opzione (`origin:type:hazard`, `target:condition:off-guard`…) risultava quindi deciso a `pass` e finiva nel totale fisso (buff `feat:twitchy:ac`, `feat:twitchy:all-saves`, danno fisso del Colpo Preciso con Lama Volante…).

## File e comportamento
- `src/utils/activeRules.ts`: nuovo `isTotmRollOption(rule)`; in `applyRollOptionRules` una `totm` non entra mai in `rollOptions` né in `toggleableOptions`. L'atomo (`origin:type:hazard`) resta quindi un atomo di contesto del tiro (`conditional`): i modificatori che lo leggono diventano modificatori opzionali sul tiro (spunta con la dicitura della condizione, «Origine: pericolo»), non il totale fisso. Le `toggleable: true` e le RollOption normali sono invariate.
- `src/utils/featPredicates.ts` (`processRollOptions`): salta le `totm` (coerenza con le roll options dei filtri di scelta/competenze).
- `src/utils/classFeatureStrikes.ts`: la spunta di un tiro di danno già condizionata su un Colpo semplice elenca solo le condizioni aperte su quel Colpo (con `finisher` spento): senza, il Colpo Preciso di Lama Volante mostrava «finisher» come condizione (nuova etichetta visibile solo ora che la regola passa da spunta).
- `src/i18n/en.ts` / `it.ts`: `situational.situation.target:range-increment:1` («Bersaglio entro il primo incremento di gittata», termine già nel glossario: «Incremento di gittata»).
- `src/utils/swashbucklerFixes.test.ts` (Flying Blade): il test fissava il danno fisso +2 del Colpo Preciso a distanza (= il bug: «entro il primo incremento di gittata» è una `totm`). Ora verifica danno fisso vuoto + spunta +2 con la condizione `target:range-increment:1`, e nessuna spunta senza il talento. Decisione di design: requisito corrente = decisione utente «totm mai sempre attive»; l'ho confrontata col test e ho aggiornato il test (non solo per il verde). **Da confermare dal coordinatore se vuole un altro trattamento di Lama Volante.**
- Frase della description di Twitchy che il fix rispetta: «+1 circostanza a CA e TS contro i pericoli» (Foundry: `origin:type:hazard`, `toggleable: totm`); di Lama Volante: «within that weapon's first range increment».

## Correttivo (pf2e-reviewer, BASSA)
- Merge di `lavoro/seguiti-finali-2` in `lavoro/sf2-totm` (conflitto in `activeRules.ts` risolto: tenuta la riga di `seguiti-finali-2` con `TOGGLE_WITH_PICK_OPTIONS` e aggiunto sotto lo skip delle `totm`).
- `classFeatureStrikes.ts` `conditionalAtoms`: in un `or` si scartano i rami che richiedono `finisher:<slug>` di un talento che il personaggio non ha (`needsMissingFinisher`, su `facts.featSlugs`). La spunta in dadi del finalizzatore sul dardo elenca ora esattamente `['finisher', 'target:range-increment:1']`; con Twirling Throw preso compare anche `finisher:twirling-throw` (resta presentato come elenco congiunto, l'etichetta è il nome prettificato dello slug: nessuna stringa i18n nuova, formulazione «alternativa» non gestita).
- Test: `swashbucklerFixes.test.ts` «the finisher dice tick of a dart…» (rosso prima: 3 condizioni; verde dopo).
- Secondo ricontrollo (BASSA): nel ramo `or` di `conditionalAtoms` si ricavano gli atomi solo dal PRIMO ramo condizionale ammesso (`.find`, non più `.filter().forEach`), così le alternative non si appiattiscono in un elenco letto come congiunto; il filtro `needsMissingFinisher` resta. Con Twirling Throw preso la spunta dei dadi sul dardo elenca ora `['finisher', 'target:range-increment:1']` (test aggiornato in `swashbucklerFixes.test.ts`, rosso prima con 3 atomi). Nessun formato «o». Effetto collaterale possibile: altri `or` con più rami condizionali elencano un solo ramo (la suite completa non mostra test cambiati; vedi esito sotto).
- Esito dopo il secondo ricontrollo: suite completa 879 file verdi, 3 file rossi: `SituationalEffectsPanel.allyBadge` e `sessionCharacter` (verdi da soli, stato condiviso `isolate: false`) e `importCycles.test.ts` (rosso anche da solo): nuovo ciclo `data/customAncestryLoaded … data/pf2e-loader → types/character → utils/customGear → customMaterials → customPack → featSlotUsage`. NON viene dalle mie modifiche (nessun mio file è nel ciclo): `featSlotUsage.ts` è toccato dai commit di base `4cde18e31` / `bbea305e5` (talenti d'archetipo inattivi), entrati col merge di `lavoro/seguiti-finali-2`. Da spezzare nella base. `audit:effects` 18 file / 101 verdi.
- Dopo il merge e il primo correttivo: suite completa 877 file / 12347 verdi (4 skip preesistenti), `audit:effects` 18 file / 101 verdi; i 2 test alleati rossi a rotazione della prima suite questa volta sono verdi.

## Censimento (output: `audit-out/totm-census.json`, generato dall'audit)
Sorgenti con una `totm` (feat, retaggi, privilegi di ascendenza, background, oggetti, privilegi di classe, effetti della libreria): 15 voci, di cui 11 talenti e 4 privilegi di classe; nessun retaggio/oggetto/effetto. Con regola che la legge (cioè modificatore prima sempre attivo):

| Voce | Opzione `totm` | Regola che la legge | Prima → ora |
|---|---|---|---|
| Twitchy (Goblin) | `origin:type:hazard` | FlatModifier +1 circ. CA e TS | fisso → spunta sul tiro |
| Trap Finder | `origin:trait:trap` | FlatModifier +1 circ. CA e TS | fisso → spunta |
| Dragon Grip | `target:trait:dragon` | FlatModifier Diplomazia | fisso → spunta |
| Undead Slayer | `target:mode:undead`, `target:trait:vampire` | FlatModifier + AdjustModifier danno Colpo | fisso → spunta |
| Flying Blade | `target:range-increment:1` | (letta dal Colpo Preciso) FlatModifier danno | fisso → spunta |
| Sneak Attack, Laughing Shadow (privilegi di classe) | `target:condition:off-guard` | DamageDice / AdjustModifier danno Colpo | decisi dai moduli di classe, nessun test cambia |
| Ghost Hunter, Spirit Coffin | `target:trait:incorporeal` | AdjustStrike | nessun effetto numerico oggi |
| Game Hunter Dedication, The Harder They Fall | `target:condition:off-guard` | Note | solo testo |
| Butterfly's Sting, Shadow Sneak Attack | `target:condition:off-guard` | nessuna regola | nessun effetto |

Non toccati (stanno nelle `suboptions`, scelte giornaliere): Geomancer Dedication, Speak for the Gravelands (`terrain-attunement`).

## Comandi eseguiti
- `npx vitest run src/utils/totmRollOption.test.ts` → 4 verdi (Twitchy Goblin: nessun buff `feat:twitchy:ac|all-saves`, buff iniziativa invariato; `rollModifiers` con +1 su `ac`/`all-saves` e condizione `origin:type:hazard`; `listOptionalRollModifiers` lo elenca; opzione non accesa, `twitchy-initiative` ancora spunta; controllo Aquatic Pirouette: RollOption normale ancora accesa, buff `feat:aquatic-pirouette:ac` presente).
- Prova di rosso: prima del fix lo stesso personaggio aveva i buff `feat:twitchy:ac` e `feat:twitchy:all-saves` (misurato con una sonda, poi eliminata).
- `npx vitest run --config vitest.audit.config.ts src/audit/totmRollOption.audit.test.ts` → 3 verdi (censimento; nessun talento con `totm` la tiene accesa e nessuna regola che la legge è `pass`; Furtività non la accende).
- Suite completa (`npx vitest run`, stato finale del fix): 12322 verdi, 2 rossi in `SituationalEffectsPanel.ally.test.tsx` («From allies» vuoto): passano da soli (`npx vitest run src/components/desktop/SituationalEffectsPanel` → 30 verdi). Nella prima suite (prima del fix di Flying Blade) fallivano invece 3 test di `SituationalEffectsPanel.allyBadge.test.tsx`, anch'essi verdi da soli: stato condiviso con `isolate: false` (store alleati/lingua), cambia file a ogni giro, non legato alle `totm`. Non ho confrontato la stessa suite sulla base.
- `npm run audit:effects` → 18 file verdi (include il nuovo audit, che ora controlla anche che `toggleable` valga solo `true`, `false` o `'totm'` in tutti i dati: era la mia segnalazione di strumento, è già chiusa).
- `npx tsc -b`, `npx eslint` sui file toccati: puliti.

## Da ricontrollare nel browser
- Scheda con Goblin + talento Nervoso (Twitchy): CA e TS senza il +1 fisso; il +1 compare come spunta «Origine: pericolo» sulla prova di TS/CA.
- Schermata Colpi di uno Schermidore con Lama Volante e un dardo: nessun +2 fisso al danno; la spunta Colpo Preciso (+2) con «Bersaglio entro il primo incremento di gittata» (senza «Finisher»).
- Talenti Ladro/Cacciatore (Trap Finder, Dragon Grip, Undead Slayer): niente bonus fissi; comparsa delle spunte con la dicitura del bersaglio.

## Non verificato
- Browser (nessun dev server aperto, come da brief). La CA: lo script non ha misurato il totale mostrato in UI, solo i buff.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: `SituationalEffectsPanel.ally*.test.tsx` rossi a rotazione nella suite completa (verdi da soli) → eseguirli con stato dello store azzerato in `beforeEach` o isolarli (stato condiviso con `isolate: false`).
