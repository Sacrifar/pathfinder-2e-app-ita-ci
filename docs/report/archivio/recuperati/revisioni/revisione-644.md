# Revisione PR #644: seconda classe, PR 6 (gradi, PF, CD, abilità iniziali, talenti di abilità e aumenti)

Head `e0a840b8b`, base `claude/seconda-classe-talenti` (PR #638). Delta rivisto: i tre commit `29311eef6`, `99393a0ec` e `e0a840b8b`, 25 file, +753/−59.

**Esito: 0 alte, 0 medie, 0 basse.**

## Regola (GMG pp. 192-193)

Il Gamemastery Guide non è tra i manuali in txt. Ho letto la regola su Archives of Nethys, sezione «Dual-Class PCs» (Rules.aspx?ID=1327-1331, fonte GMG p. 192).

- **PF:** «Use only the higher Hit Points per level from the two classes». Quindi **solo i più alti, non la somma**: confermato. Anche l'esempio Chierico/Ranger dà i PF di una sola classe.
- **Gradi:** «use the highest proficiency granted for a given statistic».
- **Abilità iniziali:** quelle automatiche di **ogni** classe, più il **numero maggiore** di abilità aggiuntive.
- **Avanzamento:** aumenti, talenti generali, talenti di abilità e aumenti di abilità «only once per level». Eccezione del Ladro: il talento di abilità e l'aumento in più arrivano ai livelli in cui l'altra classe non li dà.
- **CD di classe:** la pagina non la nomina.

Il codice segue tutto questo: `recalcDefenses.ts` (massimo dei PF per livello), `withSecondClass` (grado più alto), `getAdditionalStartingSkills` (massimo delle aggiuntive), `getCharacterSkillIncreaseLevels` e `getAllFeatSlotsUpToLevel` (unione dei livelli, uno per livello).

## Codice controllato

- **`withSecondClass`.** Esegue il passo del ricalcolo sulla vista della seconda classe (`secondaryClassModalView`, attiva solo con la variante e con una classe diversa) e fonde col grado più alto. Su una proiezione esce subito, quindi non può ricorrere.
  - `mergeProficiencyLists` tiene l'ordine della prima classe e aggiunge le categorie nuove: non ci sono doppioni.
  - Anche `armorClass.proficiency` usa il massimo.
- **PF.** `Math.max(prima, seconda)` solo con `getActiveSecondaryClassId`. Con una classe sola il risultato è identico (massimo con 0).
- **CD della seconda classe.** È una voce `dedicated` in `classDCs`, che parte dalla lista e non più da `[]`: le CD delle dediche si aggiungono dopo, come prima.
  - `refreshSecondClassDCAbility` riallinea solo la caratteristica dopo il blocco incantesimi della seconda classe. Era il caso dello Psichico al primo ricalcolo. Il grado non viene toccato.
  - L'avevo verificato anche sul test esistente `projectionMark.test.ts` citato nel report.
- **Abilità iniziali.**
  - `getSecondClassTrainedSkills` usa sulla vista le stesse funzioni della prima classe: fisse, scelta di livello 1, specializzazione, stirpe, epiteto, Warrior of Legend.
  - Le stesse abilità entrano anche nella finestra dell'addestramento, nel conteggio delle sovrapposizioni e nel ricalcolo.
  - La Lore fissa usa `classLoreRank`, estratta senza cambi di comportamento da `resolveLoreSkills`.
  - L'abilità della divinità di Chierico e Campione usa `hasClassOrActiveSecondClass`.
- **`secondaryClassSkillChoice`.**
  - Nella vista (`secondaryClassView`, `secondaryClassModalView`) si scambia con `classSkillChoice`, e `fromProjection` la rimette al suo posto.
  - Cambiando la seconda classe si azzera.
  - Un valore che non è tra le opzioni della classe viene ignorato, non cancellato (`validClassSkillChoice`).
- **Talenti di abilità con la variante spenta** (`isSecondClassOnlySkillFeat`, dentro la regola unica `isInactiveArchetypeFeat`).
  - Un talento in uno slot `skill` di un livello che **solo** la seconda classe dà diventa inattivo, con la nota esistente «Inattivo: Classe Doppia disattivata». Riaccendendo la variante torna attivo.
  - Se i livelli dei talenti di abilità della prima classe non sono noti (`own.length === 0`), la funzione non spegne nulla. È la scelta prudente.
  - `characterHasFeatId` passa ora anche le due classi.

## Modo costruttore (variante spenta e riaccesa)

Tutto è ricavato col controllo unico della seconda classe attiva. Con la variante spenta:

- restano PF, gradi, abilità e calendario della sola prima classe;
- la CD della seconda classe sparisce;
- gli aumenti già scelti ai livelli solo del Ladro restano in `skillIncreases` e non contano, perché il ricalcolo scorre solo i livelli che valgono;
- `secondaryClassSkillChoice` e le scelte restano salvate.

Riaccendendo la variante torna tutto. Si salva solo `secondaryClassSkillChoice`, quindi non c'è nessun dato ricavato salvato.

## Prima classe da sola (regressioni)

Senza la Classe Doppia (o con `secondaryClassId` assente o uguale alla prima) ogni funzione nuova restituisce il valore di prima:

- `withSecondClass` restituisce `step(character)`;
- `secondClassDCEntries` restituisce `[]`;
- `getCharacterSkillIncreaseLevels` restituisce i livelli della classe;
- `getAdditionalStartingSkills` restituisce quelle della classe, Vendicatore compreso;
- `getSecondClassTrainedSkills` restituisce `[]`;
- `isSecondClassOnlySkillFeat` restituisce `false`;
- `hasClassOrActiveSecondClass` equivale al vecchio confronto sul nome della classe.

Nessun ramo cambia il calcolo a classe singola.

## Fixture rigenerate

Cambiano solo i campi attesi, e ho verificato i valori sul Player Core:

- **DC1** (Mago + Chierico L5):
  - PF da 48 a 58 (8 del Chierico contro 6 del Mago, per 5 livelli);
  - Tempra esperto (Chierico);
  - Percezione esperto («Perception Expertise 5th» del Chierico, Player Core riga 8954);
  - CD del Chierico addestrata con Saggezza.
- **DC2** (Guerriero + Mago L5):
  - Arcano addestrato (abilità fissa del Mago);
  - CD del Mago addestrata con Intelligenza;
  - PF invariati (10 del Guerriero).
- **DC3** (Mago + Stregone aberrante L5):
  - Intimidire e Occultismo addestrati (stirpe aberrante);
  - Tempra esperto («Magical Fortitude 5th» dello Stregone, Player Core 2);
  - CD dello Stregone con Carisma.

## IT/EN

Non ci sono stringhe nuove. La riga del piano riusa `builder.classSkillChoice`, la nota dei talenti inattivi riusa `feats.inactiveDualClass`. Nell'interfaccia non compaiono nomi inglesi nuovi.

## Note (non rilievi)

- **CD di classe come voce separata.** Il GMG non parla della CD di classe. La regola «grado più alto per statistica» potrebbe far pensare a un'unica CD al grado più alto, ma le due classi hanno caratteristiche chiave diverse. Due voci, ognuna col suo grado e la sua caratteristica, sono la lettura più utile al tavolo e coerente con le CD delle dediche. Al coordinatore solo se vuole fissare la decisione nel glossario delle regole.
- **Lore fissa del Taumaturgo.** `classLoreRank` fa salire solo Warfare Lore. Esoteric Lore resta addestrata anche per la prima classe: è un comportamento preesistente, estratto senza cambi. Se il Taumaturgo ha una progressione della Lore, va verificata a parte. Non è di questa PR.
- I limiti dichiarati dal delegato (miglioramenti di grado dei TS dai privilegi, CD dei privilegi, Lore delle apparizioni dell'Animista) sono rimandati alla PR 7.

## Da ricontrollare nel browser

Le righe sono quelle del report del delegato. Le più importanti:

1. **DC1:** PF 58. Spenta la variante scendono a 48, Tempra e Percezione tornano addestrate e la CD del Chierico sparisce. Riaccesa, torna tutto.
2. **Guerriero + Ladro L6:**
   - talento di abilità a ogni livello e aumenti dal 2 al 6;
   - spenta la variante, il talento di abilità del livello 3 è «Inattivo: Classe Doppia disattivata» (EN «Inactive: Dual Class is off») e gli aumenti dei livelli 2, 4 e 6 non contano;
   - riaccesa, torna tutto.
3. **Mago + Guerriero (Guerriero come seconda classe):** riga «Abilità di classe (scegline una)» sotto la seconda classe; scelta Atletica, Atletica è addestrata.
4. **Guerriero + Psichico nuovo:** la CD dello Psichico usa Intelligenza o Carisma già subito dopo la scelta della seconda classe.

## Comandi eseguiti

- `gh pr view 644` e `git diff origin/claude/seconda-classe-talenti...e0a840b8b`.
- Lettura del report del delegato.
- Archives of Nethys tramite un agente di lettura web (GMG «Dual-Class PCs»).
- grep del Player Core per i gradi di Chierico e Stregone.

**Non eseguito:** test, `tsc` e lint (sono revisore, niente comandi pesanti sul PC).
