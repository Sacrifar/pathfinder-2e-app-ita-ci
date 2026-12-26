# Revisione PR #645: Esoteric Lore e Undead Lore della seconda classe (riserva V)

Head `32fa9aaae`, base `lavoro/migliorie-6`. Tre file: `src/utils/featSkillEffects.ts` (+13/−15), il test nuovo `classLoreProgression.test.ts` (tabella di 34 casi) e il report del delegato.

**Esito: 0 alte, 0 medie, 0 basse.**

## Regola

- **Esoteric Lore del Taumaturgo** (Dark Archive Remastered, righe 2165-2180 del txt): addestrata al 1°, con il modificatore di Carisma; esperto al 3°, maestro al 7° e leggendario al 15°.
- **Undead Lore del Necromante** (Impossible Magic, righe 1858-1873): addestrata al 1°; esperto al 3°, maestro al 7° e leggendario al 15°.

Entrambe corrispondono a `ESOTERIC_LORE_PROGRESSION` (`[3, expert]`, `[7, master]`, `[15, legendary]`). La caratteristica di Undead Lore, Intelligenza, era già quella del codice.

## Codice

- **Prima della PR** i due rami guardavano solo `character.classId`. Ora una tabella `GROWING_CLASS_LORES` guarda la prima classe e la seconda classe attiva (`getActiveSecondaryClassId`: variante accesa, classe diversa dalla prima).
- **Prima classe Taumaturgo, invariata.**
  - Il vecchio ramo alzava Esoteric Lore solo se esisteva già. La crea la Lore fissa della classe (`classLore`) in `resolveLoreSkills`, quindi c'era sempre.
  - Ora `raiseSkill(list, lore, 1, ability)` la crea se manca, poi impone la caratteristica e la fa salire.
  - Il risultato è identico: addestrata, poi la progressione, sempre con Carisma.
- **Prima classe Necromante:** identica a prima.
- **Variante spenta:** `getActiveSecondaryClassId` restituisce `undefined`, quindi la Lore della seconda classe non c'è più. Riaccesa, torna: è ricavata, quindi rispetta il modo costruttore.
- **Nella proiezione** (vista della seconda classe), `getActiveSecondaryClassId` restituisce la prima classe. Il risultato è l'unione delle due classi, come sul personaggio vero, quindi non ci sono differenze tra la finestra della seconda classe e la scheda.
- **`raiseSkill` non abbassa mai,** quindi nessun grado già più alto (Additional Lore, aumenti di abilità) viene toccato.

## Convivenza con la #644

Nella #644 `recalcAbilitiesSkills.ts` aggiunge la Lore fissa della seconda classe (`getSecondClassLore`, riga 355 della #644) **prima** di `recalculateSkillsFromFeats` (riga 376), che arriva poi ad `applyFeatSkillGrants`. Quindi:

- `normalizeLoreName('Esoteric Lore')` dà `Esoteric Lore`, lo stesso nome usato qui: non ci sono doppioni;
- la #644 crea Esoteric Lore addestrata con caratteristica `int` (valore fisso del suo blocco). Questa PR la porta al grado giusto e corregge la caratteristica in `cha`. Le due PR insieme danno il risultato corretto.

In questo caso la #645 sistema un difetto che la #644 da sola lascerebbe: Esoteric Lore della seconda classe con Intelligenza e senza progressione.

**Correzione alla mia revisione-644.** Lì avevo annotato che Esoteric Lore del Taumaturgo «non sale» nemmeno per la prima classe. Non è così: per la prima classe sale già qui, in `featSkillEffects.ts`. Non saliva solo come seconda classe, cioè il difetto chiuso da questa PR.

## Test

`classLoreProgression.test.ts` controlla Taumaturgo e Necromante, sia come prima sia come seconda classe (Guerriero + classe). La tabella è scritta a mano dal manuale e copre i livelli 1, 2, 3, 6, 7, 14, 15 e 20, con grado e caratteristica. Controlla anche che senza la variante la Lore non ci sia e che, scendendo dal 15° al 2°, il grado torni ad addestrato (modo costruttore). Usa `recalculateCharacter`, quindi l'intera catena.

## Da ricontrollare nel browser

1. **Guerriero + Taumaturgo L7, Classe Doppia accesa:** Conoscenze Esoteriche maestro, con Carisma. Spenta la variante sparisce, riaccesa torna.
2. **Guerriero + Necromante L3:** Conoscenze dei Non Morti esperto.
3. **Taumaturgo solo L15:** Conoscenze Esoteriche leggendario, come prima della PR.

## Comandi eseguiti

- `gh pr view 645` e `git diff origin/lavoro/migliorie-6...32fa9aaae`.
- Lettura di `normalizeLoreName`, `featSkillGrants.ts` e dell'ordine di chiamata in `recalcAbilitiesSkills.ts` (#644).
- grep di Dark Archive Remastered e di Impossible Magic.

**Non eseguito:** test, `tsc` e lint (sono revisore, niente comandi pesanti sul PC).
