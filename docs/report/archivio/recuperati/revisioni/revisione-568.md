# Revisione #568: rilevatori dei talenti con il filtro di livello

Branch `claude/rilevatori-livello-961ee4` (`b30b84a1b`, base `9a699b3b2`), PR in bozza verso `lavoro/migliorie-6`. La revisione è in sola lettura.

## Esito: 0 alte, 1 media, 0 basse

## Merge
`git merge-tree --write-tree` con `origin/lavoro/migliorie-6`, che ora contiene #565, #566 e #567, è pulito.

## Moduli corretti: devono filtrare? Sì, tutti
Ho letto tutte le righe cambiate. Ogni punto convertito è un rilevatore che dà un effetto, non un elenco:
- **Bonus:** Well-Versed.
- **Barbaro:** istinto della Dedizione e Raging Thrower.
- **Colpi con incantesimo:** tradizione dalla Dedizione dello Stregone.
- **Campione:**
  - aura e reazione (Expand Aura);
  - slot della Second Blessing;
  - `hasChampionFeatSlug`, con filtro `(f.level ?? 1) <= level` identico a `getEffectiveFeats`.
- **Chierico:** conteggio di Domain Initiate, Expanded Domain Initiate, Advanced Domain e Domain Focus.
- **Druido:** Deep Lore, forme della Forma Selvatica.
- **Punti Focalizzazione.**
- **Forme da battaglia e linguetta della forma.**
- **Compagno animale e linguetta Compagno.**
- **Trappole e gadget preparati.**
- **Danni inline, `feat:` nei danni degli incantesimi, bonus alla guarigione.**
- **Signature Spell Expansion.**
- **Versatile Performance:** sul piano passa dalla vista `characterAtLevel`.
- **Tratto santificato:** prima leggeva `character.feats` grezzo, ora toglie anche gli archetipi inattivi.

**Tipi e firme:**
- i parametri delle funzioni convertite sono `Character`, oppure `Pick` con `'level'` aggiunto, quindi nessun chiamante passa un oggetto senza livello che scivolerebbe in silenzio su 1;
- `getEffectiveFeats` accetta `Partial<variantRules>`, ma la scelta è voluta e il commento lo spiega.

## Invariante del builder: rispettato
Nessuna voce di `feats` viene scritta o tolta: il filtro è solo in lettura. Ho controllato i chiamanti delle funzioni convertite:
- `setDeepLoreExtraSpell` non fa nulla, non cancella;
- `applyDeepLoreEffects` aveva già il filtro di livello;
- `getTotalDomainSelections` e `hasDomainInitiate` finiscono solo nei dati di presentazione (r. 792-798);
- `getBlessingSlots` e `getSelectedBlessings` leggono e basta.

I fixture dei test sono corretti nel livello del personaggio, non nelle asserzioni.

## Moduli lasciati senza filtro: giusti
Ho seguito le 12 righe `elenco` fino ai chiamanti:
- i `*FeatsByLevel` e `count*ByLevel` (Campione, Guerriero, Ranger, Oracolo) sono riepiloghi per livello;
- i contatori finiscono solo nei modali: `getDruidFeatCount`, `getRangerFeatCount`, `getMagusFeatCount`, `getEvolutionFeatCount`, `getCurseboundFeats` (OracleModal);
- `get*OrderFeats` del druido servono solo al DruidModal (`getWildShapeFeats` non ha chiamanti);
- `getMultifariousMuseCount >= 3` vale per «già presa 3 volte», cioè per il piano;
- `featFrequency` è una nota mostrata.

Le righe `callee`, `derivato` (B723, generatori `ensure*`), `misto` e `aperto` hanno un motivo coerente.

## Casi limite
- **Talenti concessi da classe, ascendenza e background:** la voce porta il proprio `level` (livello di acquisizione), quindi lo stesso filtro di `getEffectiveFeats` vale anche per loro.
- **Archetipi:** il filtro passa da `getActiveFeats` e toglie anche le voci con l'Archetipo Gratuito spento.
- **Talenti doppi:** `redundantFeatCopies` toglie le copie superflue.
- **Second Blessing:** prima c'era solo `level >= 8`, ora conta anche il livello dello slot.

## Rilievi

**M1: il cricchetto si aggira con un import rinominato** (`src/utils/featLevelReaders.audit.test.ts`, `codeOf`, circa r. 175-178)
- **Cosa:** `codeOf` svuota le righe `import`, quindi `import { characterHasFeatId as hasActiveFeat } from './featIdMatch'` non viene visto, e le chiamate `hasActiveFeat(…)` nemmeno.
  - È proprio lo schema che la PR corregge in `championAuraSystem.ts`, `championBlessingSystem.ts` e `championReactionSystem.ts`: una regressione uguale tornerebbe verde.
  - Lo stesso vale per `import { getActiveFeats as x }` e per l'uso come riferimento senza parentesi (`.map(getActiveFeats)`).
- **Correzione:**
  - scansionare anche gli import: rosso per qualsiasi `characterHasFeatId` fuori da `featIdMatch.ts`, import compresi;
  - rosso per `getActiveFeats as`;
  - contare `getActiveFeats` anche senza `(`, esclusa la riga di import.

## Note
- Il report dice «Lato scrittura: nessuno». In `ChampionModal.tsx:120-123` `toggleBlessing` scrive però `blessingSelections` partendo da `getSelectedBlessings`, che è filtrato per slot e, dopo la PR, anche per livello della Second Blessing. Il caso dannoso è teorico: la scelta della Second Blessing sta nelle `choices` del talento, e lo schema `slice` esisteva già sotto l'8° livello. Basta correggere la frase del report.
- Il caso `aperto` di `featPredicates.ts` (`processRollOptions`) è dichiarato bene. La proposta di separare chiamata del piano e chiamata degli effetti in un lotto a parte mi sembra giusta.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git diff`, `git show`, `git grep`, `git merge-base`;
- `git merge-tree --write-tree`, che non scrive nel worktree.

## Non verificato
- Nessun test eseguito (`featLevelDetectors`, audit, suite).
- Non ho seguito una per una le 95 righe `livello-inline` (mi sono fidato del conteggio e del report).
- Non ho verificato il `level` delle voci figlie (`grantedBy`) concesse da un talento sopra il livello: è un comportamento di `getEffectiveFeats` già esistente, fuori da questa PR.
- Nessuna prova nel browser.
