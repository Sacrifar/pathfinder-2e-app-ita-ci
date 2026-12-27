# Controlli L6: prerequisiti e scelte nel testo (K6)

Branch `claude/ctrl-l6-3bfc87` (base `test/controlli-audit`, nessuna modifica all'app). Spec: `docs/audit/ANALISI-BUCHI-AUDIT-2.md` §4 L6.

## Esito
Entrambi i punti consegnati. Sono test d'audit (`*.audit.test.ts`, config `vitest.audit.config.ts`, parte di `npm run audit:effects`).

### 1. `src/audit/prerequisites.audit.test.ts` (nuovo) + `src/audit/prerequisites.baseline.json` (nuovo)
Il parser non lancia più "Unknown prerequisite": una frase che non capisce passa `met:true` con la frase intera nei `warnings` (decisione utente 2026-11-08). Una stringa è quindi **non riconosciuta** se compare tra i warning e non è narrativa (`isNarrativePrerequisite`).
- **Ratchet**: valuta con `checkPrerequisites` i 6486 talenti (4025 con prerequisiti, 4788 stringhe) con 3 personaggi di livello 20 (vuoto, Guerriero, Mago) e tiene le stringhe non riconosciute in TUTTI e 3. Oggi **368 stringhe distinte** (il file del 2026-11-08 ne dava 364). Stanno in `prerequisites.baseline.json` (lista, non solo numero, così il rosso nomina il colpevole). Rosso se compare una stringa non in baseline; rosso anche se la baseline contiene stringhe ora riconosciute (da abbassare con `AUDIT_UPDATE_BASELINE=1`).
- **Frase consumata del tutto** (secondo controllo di K6): nessun prerequisito vero deve essere soddisfatto, senza warning, da un personaggio vuoto di livello 20 (sintomo di B198: il parser controllava solo metà frase). Oggi 19 stringhe lo sono, tutte per scelta e in `VACUOUS_BY_NATURE` con motivo: 17 "member of …" (accettate in silenzio, `met:true` senza warning), la negazione "you don't have an animal companion…" (Captain) e il ramo "…or you've trained with a champion…" (Jalmeri).
- **Casi fissi**: "trained in light armor and simple weapons" (B198), "expert in any Lore skill" (B264), "trained in sawtooth sabres" (B226): riconosciuti (nessun warning), soddisfatti da chi li ha, bloccati a chi manca un pezzo e a un personaggio vuoto. Più una prova del rilevatore (stringa inventata → riconosciuta come non riconosciuta; stringa nota e narrativa → no).
- **Prova rosso/verde** (fatta): baseline attuale verde; togliendo `a familiar` dalla baseline → rosso "expected [ 'a familiar' ] to deeply equal []"; togliendo la regola `member of` da `VACUOUS_BY_NATURE` → rosso (17 stringhe).
- Output: `$AUDIT_OUT/prerequisites.json` (non riconosciute e ingoiate con conteggi ed esempi). Tempo ~2 s.

Famiglie delle 368 non riconosciute (conteggio grezzo, euristica sul testo): ~66 scelte di classe (bloodline/muse/mystery/methodology/school/implement/gate/order…), ~28 compagni/famiglio, ~25 "ability to cast <incantesimo specifico>", ~25 con "spell", ~3 divinità, il resto (~220) eterogeneo (traits, "at least one stance feat", "any feat with the oath trait", privilegi di classe come "arcane bond", ecc.). Sono il lavoro di miglioramento del parser; il ratchet impedisce solo che crescano.

### 2. `src/audit/textchoices.audit.test.ts` + `docs/audit/overrides/textchoices.json`
- Il test ora ha tre `it`: **report** (come prima), **ratchet** (ogni voce di priorità alta, cioè pattern `gain-feat`/`different-each-time`, è risolta o in whitelist), **prova del rilevatore** (talento finto con "You gain one 1st-level fighter feat" senza ChoiceSet → 1 problema; con whitelist motivata o con ChoiceSet → nessuno; whitelist con slug inesistente o senza `reason` → problema). Le funzioni `flagTextChoices`/`ratchetProblems` sono esportate.
- Formato whitelist: `{"<slug>": {"status": "gestita|al-tavolo|falso-positivo|bug-latente", "reason", "system" (obbligatorio per "gestita")}}`. Il ratchet rifiuta anche voci con slug che non corrisponde a un talento, o che l'audit non segnala più, o senza motivo/status.
- **Le "19 alta" sono oggi 8.** I numeri dell'analisi erano del momento della prima generazione; da allora Listener's Boon, Consult the Spirits, Spell Trickster Dedication, Blessing of the Sun Gods, Elemental Overlap, Magical Knowledge, Adept Storyteller, Advanced Seeker of Truths, Archdiabolic Usurpation, Liberty's Devotion e Signature Synergy hanno ChoiceSet o `parseFeatChoices`/`FEAT_SUPPLEMENT_RULES` e non sono più segnalati. Restano 8, tutte in whitelist:

| Talento | Stato | Motivo |
|---|---|---|
| Widespread Fascination | gestita | Necromante: `getWidespreadFeatSlots` (`necromancerThralls.ts`) + `NecromancerModal` |
| Ultimate Flexibility | gestita | Guerriero: `fighterCombatFlexibility.ts` (`hasUltimateFlexibility`) + `FighterModal` |
| Wellspring Mage Dedication | falso positivo | "can't select another dedication feat until you gain two other feats" |
| Basic Red Mantis Magic | falso positivo | "If you gain a Focus Pool from…"; il lancio è in `dedicationSpellcasting.ts` |
| Cascade Bearer's Flexibility | al tavolo | spellshape feat fino a fine turno, 1/giorno |
| Boundless Reprisals | al tavolo | reazione extra a inizio turno nemico |
| Spell Tinker | al tavolo | cambio della scelta dell'incantesimo dopo il lancio |
| **Stronger Debilitating Venom** | **bug latente** | vedi sotto |

- **Difetto trovato nella whitelist esistente**: la chiave `cascade-bearers-flexibility` non corrispondeva a nessun talento (lo slug tiene l'apostrofo: `cascade-bearer's-flexibility`), quindi la voce non faceva niente e il talento restava segnalato. Corretta (ora il test rifiuta chiavi sbagliate).
- Prova rosso/verde (fatta): whitelist completa → verde; tolto `spell-tinker` e aggiunta la chiave sbagliata → rosso.
- `suboptions.audit.test.ts` non toccato (non serviva).

## Bug candidati (non corretti)
1. **Stronger Debilitating Venom (Vishkanya, ascendenza 13)**: "Add one of the following to the debilitations from which you can choose when you Envenom … choosing a different debilitation each time" (Bungling/Devitalizing/Nauseating/Weakening). Nessun ChoiceSet e nessun codice per Envenom/debilitazioni Vishkanya (grep `vishkanya` negli ambiti di codice: solo dati, lingue e `featSkillGrants`): la scelta non si registra e l'azione non ha card. Probabile famiglia più larga (tutti i talenti Vishkanya sull'Envenom).
2. **"member of …" accettato in silenzio** (17 stringhe, `parseAndCheckPrereq` ramo `/^member of\b/ → met:true` senza warning): il giocatore non vede nemmeno l'avviso che il prerequisito va verificato a mano, a differenza delle altre frasi narrative (che mostrano il warning). Da decidere con l'utente se è voluto.
3. Famiglia "ability to cast <incantesimo specifico>" (~23 stringhe, es. "ability to cast fireball/heal/harm/mage hand"): il parser non le riconosce e le lascia come warning; il blocco reale richiederebbe il controllo dell'incantesimo nei registri del personaggio (candidata a un lotto di miglioramento del parser, non un errore di blocco indebito).

## Verifiche
- `npx vitest run src/audit/textchoices.audit.test.ts src/audit/prerequisites.audit.test.ts src/audit/auditLib.audit.test.ts --config vitest.audit.config.ts`: 19 test verdi.
- `npx tsc -b` pulito; `npx eslint` sui due file nuovi/toccati pulito.
- Non eseguita la suite completa (compito del coordinatore).

## Da ricontrollare nel browser
Niente (solo test d'audit).

## Note per il coordinatore
- `docs/audit/CONTROLLI-TESTO-E-SUBOPTIONS.md` (fuori dall'area assegnata) descrive ancora "report solo informativi, whitelist vuota, 485 voci, 19 alta": è superato; va aggiornato (non l'ho toccato).
- Rigenerare la baseline dopo aver migliorato il parser: `AUDIT_UPDATE_BASELINE=1 npx vitest run src/audit/prerequisites.audit.test.ts --config vitest.audit.config.ts`.
