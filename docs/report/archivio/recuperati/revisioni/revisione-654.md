# Revisione #654: seconda classe, PR 7 (privilegi con un solo helper)

Branch `origin/claude/seconda-classe-privilegi-unici`, punta 35aa17ba7 (base 857962b56; commit 9912c910b, 26adbfc66, 35aa17ba7). Report del delegato: `docs/report/seconda-classe-privilegi-unici.md`.

**Esito: 0 alte, 1 media, 0 basse.**

## Fonte della regola
- La Gamemastery Guide non è nella cartella dei manuali .txt: c'è il GM Core, che non ha la variante, e Knights of Lastwall la cita soltanto. Archives of Nethys non ha la pagina (l'indice delle varianti della GMG non la elenca).
- Ho quindi verificato sulle citazioni già nel repo (report delle PR della seconda classe, commenti in `secondClassSkills.ts` / `classFeatureOf.ts`):
  - «add everything from each class [...] class features»;
  - «For starting skills, apply the skills automatically granted by each class, and then apply the larger number of additional skills».
- Ne seguono due cose. Ogni privilegio di ciascuna classe vale, e ogni classe ha la sua CD di classe con la sua caratteristica chiave e il suo grado. Dove le due classi danno lo stesso grado (TS, Percezione, armi, armature) vale il più alto, e questo già lo fa `secondClassStats.ts` dalle PR precedenti.
- L'impianto della PR (ogni sistema di classe gira sulla vista della sua classe) segue la regola.

## Verifiche

### Helper e vista della vista
- `classFeatureOf.ts`:
  - `activeSecondClassView` restituisce `undefined` su una proiezione (`isProjection`);
  - `classViews(proiezione)` restituisce solo `[proiezione]`;
  - `classViewOf` / `viewForClass` / `hasClassFeatureOf` dentro la finestra della seconda classe rispondono solo per quella classe.

  Il test «mai la vista della vista» lo copre.
- `hasClassFeatureOf` è equivalente al vecchio `hasClassOrActiveSecondClass` (prima classe, poi vista attiva; seconda uguale alla prima esclusa da `getActiveSecondaryClassId`). I due chiamanti in `recalcAbilitiesSkills.ts` (abilità divina di Chierico e Campione) non cambiano comportamento.
- Le Lore delle apparizioni (`animistApparitionCasting.ts`): il vecchio cancello non escludeva la seconda classe uguale alla prima, ora sì. Per il resto il comportamento è identico, come dice il delegato.

### CD della seconda classe e ripristino (nessuna fuga nella prima)
- `secondClassDCFields` prende `classKeyAbility` / `classDCProficiency` dalla voce `classDCs` con `dedicated` e `classType` = nome della classe. È l'unica voce `dedicated: true`: la scrive solo `secondClassStats.ts:86`, e le voci di archetipo non hanno il flag.
- Senza la voce giusta (seconda classe appena cambiata) restano `undefined`, e `calculateClassDC` ricade su `resolveClassKeyAbility(view, …)` e `getCharacterClassDCRank(view)`, cioè sulla progressione della seconda classe. È più giusto di prima, quando la vista ereditava caratteristica e grado della prima.
- **Ripristino.** `fromProjection` rimette `classKeyAbility` e `classDCProficiency` del personaggio, e ci passano tutte e due le strade di ritorno: `applySecondaryClassModalUpdate` e `applySecondaryClassViewUpdate`. `mergeSecondaryClassView`, usato da solo, riporta solo lo `spellcasting` e non tocca la CD. Il test della scrittura di ritorno è stato visto rosso senza il ripristino.
- **Nessun circolo col ricalcolo.** `secondClassDCEntries` (`characterRecalculator.ts:200`) costruisce la vista, che ora porta la voce vecchia, ma poi chiama `recalculateClassDC`. Quella funzione rifà da zero sia il grado (`getCharacterClassDCRank`) sia la caratteristica (`resolveClassKeyAbility`, che non legge `classKeyAbility`). Il valore vecchio quindi non si rialimenta e, scendendo di livello, il grado scende (invariante del builder rispettato).

### `recalculateCharacter` resta l'unico punto di ricalcolo
- Nessun file non di test del delta chiama `recalculateCharacter` o un passo del ricalcolo.
- `getSaveDegreeAdjustments`, `collectSituationalEffects`, il Soffio e le CD lavorano tutti in lettura sulle viste. Le viste sono copie superficiali marcate come proiezione, che `recalculateCharacter` restituisce invariate.

### TS
- `classSaveAdjustments` gira su ogni vista: il grado della classe viene dalla sua progressione, con Rogue Resilience, Bravery, Mental Wards, Guardian Mastery e Divine Health per la sua classe.
- `mergeAdjustment` prende l'OR dei miglioramenti e unisce condizionali e fonti senza doppioni. Il Mutageno Juggernaut è applicato una volta, fuori dal giro.
- Regola: Rogue Resilience di 9° dà il successo critico già col grado esperto (Player Core .txt, righe 13058-13060), quindi la doppia fonte Guerriero + Ladro al 9 («Battle Hardened, Rogue Resilience») è giusta: due privilegi, stesso effetto.
- `situationalEffects.ts`: le regole condizionali di grado si leggono per ogni vista e si deduplicano per `source.id`. Bravery della seconda classe ora ha la spunta, e il test parte dal tiro salvezza armato.

### Lettori della CD
- Ladro, Dazing Blow, Ranger, Alchimista (veleni ed elisir), Barbaro, Esemplare, Inventore, Fabbro delle Rune e Cineticista (`getItemRowStats`) passano da `viewForClass(character, '<Classe>')`.
- Se la classe è la prima, o se manca (talento preso con un archetipo), la funzione restituisce il personaggio: stesso risultato di prima.
- Soffio del Draghetto: il massimo fra CD di classe e CD degli incantesimi di tutte e due le classi, ciascuna sulla sua vista. Corrisponde a «your class DC or spell DC, whichever is higher». La CD degli incantesimi conta solo per una classe incantatrice (`isSpellcasterClass(view.classId)`), quindi il blocco vuoto di una vista non incantatrice non entra.

## Rilievi

### M1 (media): sulla carta dell'arma il Ladro come seconda classe ha le Debilitazioni ma non l'Attacco Furtivo né la specializzazione critica
- **Dove.** `src/utils/weaponOptionalModifiers.ts:274-279`. Il delta passa la vista del Ladro solo a `getDebilitatingStrikeModifiers(viewForClass(character, 'Rogue'))`. Le righe accanto ricevono ancora il personaggio:
  - `getSneakAttackStrikeModifiers(character, gripWeapon)`;
  - `getRogueCriticalSpecializationModifiers(character, gripWeapon)`;
  - `getRogueManualStrikeModifiers(character)`.

  I loro cancelli leggono solo la prima classe (`hasSneakAttack` → `isRogue(character)`, `rogueRacket.ts:197` e 227).
- **Scenario.** Guerriero + Ladro (Classe Doppia accesa), livello 12, carta della spada lunga:
  - compare la spunta «Debilitating Strike» con la CD del Ladro (nuova in questa PR);
  - manca la spunta dell'Attacco Furtivo (Sneak Attack, 3d6 al 12°), che è il privilegio base della classe;
  - manca la specializzazione critica del Ladro.

  La stessa carta mostra un privilegio di 9° del Ladro senza quello di 1°. Il delegato lo elenca fra i «punti non coperti», ma qui l'incoerenza la apre questa PR, nella stessa chiamata. Secondo la decisione dell'utente sulle funzioni mancanti (si assegnano subito), va chiusa qui.
- **Correzione proposta.** Stesso rimedio, alle tre righe accanto. Per un Ladro prima classe, o per l'archetipo, `viewForClass` restituisce il personaggio e non cambia niente.
  ```ts
  const rogue = viewForClass(character, 'Rogue');
  ...getSneakAttackStrikeModifiers(rogue, gripWeapon),
  ...getRogueCriticalSpecializationModifiers(rogue, gripWeapon),
  ...getDebilitatingStrikeModifiers(rogue),
  ...getRogueManualStrikeModifiers(rogue),
  ```
  Test: Guerriero + Ladro al 12, `getWeaponOptionalModifiers` sulla spada lunga con la spunta dell'Attacco Furtivo a 3d6. Da vedere rosso prima del fix.

## Note, non rilievi
- **`viewForClass` dentro la proiezione di un'altra classe ricade sulla proiezione.** Per esempio, la CD di Dazing Blow chiesta dentro la finestra del Ladro di un Guerriero + Ladro userebbe la CD del Ladro. Oggi nessun chiamante fa così: le finestre di classe leggono solo i sistemi della propria classe, e `weaponOptionalModifiers` è chiamato dal personaggio. Va però scritto nel JSDoc di `viewForClass`, perché il ricadere sul personaggio è pensato per gli archetipi, non per le proiezioni.
- **Report del delegato.** `tsc` è stato lanciato prima di `classFeatureOfDC.test.ts`, `situationalEffects.ts` e dei test nuovi; `test:guardie`, `check:delegato` e la suite completa non sono stati lanciati (dichiarato). Vanno fatti nei controlli del coordinatore.
- **Gli altri punti non coperti del report** (Ira del Barbaro, Panache, Monaco, Pistolero, impulsi del Cineticista, velocità di classe, regole non condizionali di `getReachedClassFeatures`…) sono funzioni mancanti della seconda classe, preesistenti e dichiarate. Non sono rilievi di questo delta, ma per la stessa decisione dell'utente vanno assegnate subito, come lotto successivo, con lo stesso rimedio al punto d'ingresso.

## Comandi eseguiti
- `git log` / `git diff --stat` / `git diff 857962b56 35aa17ba7` sui file dell'helper, della vista, dei TS, delle situazionali, del Soffio e dei lettori della CD.
- `git show` di `secondaryClassView.ts`, `secondClassStats.ts`, `characterRecalculator.ts` (righe 185-215), `recalcDefenses.ts` (`recalculateClassDC`), `classProficiency.ts` (`resolveClassKeyAbility`, `getCharacterClassDCRank`, `calculateClassDC`), `rogueRacket.ts` e `weaponOptionalModifiers.ts` (righe 262-290).
- `git grep` di `dedicated`, `secondClassDCEntries` e `hasSneakAttack` / `getSneakAttackStrikeModifiers`.
- Manuali: grep di «Dual-Class» (solo un rimando in Knights of Lastwall) e di Rogue Resilience nel Player Core (righe 13058-13060). Ricerca su Archives of Nethys tramite un subagente web: la pagina non c'è.
- Nessun test lanciato (sola lettura).

## Da ricontrollare nel browser (italiano)
1. Guerriero + Ladro (racket del ladro) di 12°, Classe Doppia accesa. Carta dello stocco: c'è la spunta «Attacco Furtivo» a 3d6 (dopo M1) e la spunta «Colpo Debilitante» con la CD della riga «Ladro» delle CD di classe; con la variante spenta spariscono tutte e due. Sulla spada lunga (né agile né accurata) l'Attacco Furtivo non c'è, come per un Ladro puro.
2. Stesso personaggio, finestra del Ladro (bottone della seconda classe): la CD delle debilitazioni è quella della riga «Ladro», non quella del Guerriero. Chiusa la finestra, la CD di classe del Guerriero nella scheda è invariata (caratteristica e grado).
3. Mago + Ladro di 9°: tiro salvezza su Riflessi con la CD uguale al totale → successo critico («Riflessi Evasivi»); su Tempra → «Tenacia del Ladro».
4. Mago + Guerriero di 3°: tiro salvezza su Volontà, spunta «Coraggio» presente; armata, con la CD uguale al totale → successo critico.
5. Stregone (draghetto) + Guerriero: la CD del Soffio è la più alta tra la CD degli incantesimi dello Stregone e la CD di classe del Guerriero.
6. Guerriero + Animista di 8° con un'apparizione legata: le Lore dell'apparizione sono a grado esperto.

---

# Delta: da 35aa17ba7 a 3e427afe7 (correzione di M1)

**Esito: 0 alte, 0 medie, 0 basse. M1 risolta.**

## Cosa ho controllato
- **`weaponOptionalModifiers.ts:259-281`.** `const rogue = viewForClass(character, 'Rogue')` arriva a tutte e quattro le righe del Ladro: Attacco Furtivo, specializzazione critica, Debilitazioni e tick manuali. Nient'altro della lista cambia (`classStrike`, veleni, mappa dei Colpi restano sul personaggio, come prima).
- **Ladro come prima classe.** `classViewOf` restituisce il personaggio stesso: comportamento invariato.
- **Archetipo senza classe Ladro** (Rogue Dedication, Sneak Attacker, Dread Striker preso via archetipo). `viewForClass` ricade sul personaggio: comportamento invariato, così `hasSneakAttack` vede ancora il talento dell'archetipo.
- **Le funzioni sulla vista.**
  - `getSneakAttackStrikeModifiers` legge sulla vista `hasSneakAttack`, il racket (Ruffian), il Vendicatore e i dadi.
  - `getRogueCriticalSpecializationModifiers` legge `isRogue`, il livello e il racket.
  - `getRogueManualStrikeModifiers` legge i talenti effettivi, che la vista conserva.
  - Nessuna lettura dipende dalla caratteristica o dalla CD della prima classe.
- **Nessun doppione.** Ogni funzione è chiamata una volta sola: un personaggio con Ladro prima classe e archetipo non ha due spunte.
- **Test nuovo** (`classFeatureOfDC.test.ts:59-66`):
  - Guerriero + Ladro (ladro) al 12, stocco: una sola spunta `rogue:sneak-attack:damage` a 3d6;
  - con la variante spenta nessuna spunta;
  - 3d6 all'11°-16° è corretto per la progressione dell'Attacco Furtivo (1d6 / 2d6 al 5° / 3d6 all'11° / 4d6 al 17°);
  - lo stocco (accurato) è l'arma giusta: con la spada lunga, che avevo indicato io nella proposta, l'Attacco Furtivo non si applica nemmeno a un Ladro puro.
  - Il delegato dichiara il test rosso prima del fix e verde dopo; io non l'ho rilanciato.
- **JSDoc di `viewForClass`** (`classFeatureOf.ts:39`): scritta la ricaduta sulla proiezione, come chiesto nella nota.

## Note, non rilievi
- `weaponOptionalModifiers.ts:260`: manca uno spazio in `getClassFeatureStrikeDamage(character,{ ...`. È solo formattazione (ESLint, a detta del delegato, non lo segnala); si sistema al prossimo passaggio sul file.
- Ho corretto la riga 1 del browser: l'arma è lo stocco, non la spada lunga.

## Comandi eseguiti
- `git show 3e427afe7` (stat e diff di `weaponOptionalModifiers.ts`, `classFeatureOf.ts`, `classFeatureOfDC.test.ts` e del report del delegato).
- `git show 3e427afe7:` di `classFeatureOf.ts`, `rogueSneakAttack.ts` (righe 270-330) e `rogueManualTicks.ts`.
- Nessun test lanciato (sola lettura).

## Da ricontrollare nel browser
Restano valide le righe 1-6 sopra (la riga 1 ora indica lo stocco).

---

# Delta: fcdd9c0ae (scanner featSlugUnknown)

**Esito: 0 alte, 0 medie, 0 basse.**

## Cosa ho controllato
- **La correzione** (`src/audit/featSlugUnknownLib.ts:52`). In `HELPER_NAMES` la voce `has\w*Feat\w*` diventa `has\w*Feat(?!ure)\w*`. Lo scanner la usa in `\b(…)\s*\(` (riga 177-178) e in `^(?:…)$` per gli helper locali (riga 64).
  - Un nome resta escluso solo se **ogni** «Feat» che contiene è l'inizio di «Feature». Con un «Feat» vero più avanti nel nome, il `\w*` iniziale torna indietro e il nome è ancora riconosciuto: un ipotetico `hasFeatureFeat` resta un helper dei talenti.
- **Chi esclude oggi.** Ho cercato in `src` (senza `src/data/pf2e`) le chiamate `has…Feature…(`: c'è solo `hasClassFeatureOf`, 9 chiamate. Nessun helper che prende slug di talento sparisce dallo scanner.
- **Il resto dell'elenco è invariato:** `characterHas\w*Feat\w*`, `hasActive`, `featIdMatches`, `getFeatById` e `CORE_HELPER`, cioè gli helper di base a cui inoltrano gli helper locali.
- **Test** (`featSlugUnknownLib.audit.test.ts:27-30`):
  - `hasClassFeatureOf(c, 'Rogue')` non dà rilievi;
  - `hasFeat(c, 'Rogue')` ne dà uno;
  - copre tutte e due le direzioni.
- **Elenco chiuso o secondo argomento.** Il delegato non ha usato nessuna delle due strade suggerite, ma una regola sul nome. Oggi l'effetto è identico a un elenco chiuso con il solo `hasClassFeatureOf`. Resta un rischio futuro, piccolo: un helper nuovo che prende slug di talento e ha nel nome solo «Feature» (per esempio `hasFeatureGrant(c, 'slug')`) sfuggirebbe allo scanner. È accettabile: un tale nome sarebbe fuorviante già di suo.

## Note, non rilievi
- Il commento e il messaggio di commit dicono «come featSlugConstantsLib», ma lì (`featSlugConstantsLib.ts:57`) il primo ramo `has\w*Feat\w*` è rimasto senza lookahead: `hasClassFeatureOf` lo intercetta ancora. Non fa danno, perché quello scanner guarda le costanti/liste passate per nome e `hasClassFeatureOf` riceve stringhe letterali. Se si vuole la parità, basta lo stesso `(?!ure)` anche lì, ma non serve.
- Non ho rilanciato la corsa audit delle guardie né il test.

## Comandi eseguiti
- `git show --stat` e `git show fcdd9c0ae`.
- `git grep -ohE "\bhas[A-Za-z0-9_]*Feature[A-Za-z0-9_]*\s*\("` su `src` (senza `src/data/pf2e`).
- `git show fcdd9c0ae:src/audit/featSlugUnknownLib.ts` (righe 48-64, 170-185).
- `git grep "(?!ure)"` in `src/audit`.

## Da ricontrollare nel browser
Nessuna riga nuova: il delta tocca solo lo scanner degli audit.
