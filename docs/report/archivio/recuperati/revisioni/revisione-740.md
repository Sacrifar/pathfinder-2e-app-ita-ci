# Revisione #740: fix-mutageni-seguiti-2 (CA, Innervazione Mutante, gradi alti, Conoscenza, pulizia)

## Ricontrollo dei 3 commit dopo 6e13af5e0 (punta 4894423eb)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.** M1 è chiusa. `merge-tree` su `origin/lavoro/migliorie-6`: pulito (e0e9021d9). Nessun test eseguito da me.

- **38a812f4c (M1).** `FEAT_RULE_SHAPE_FIXES['scales-of-the-dragon']` toglie le tre `AdjustModifier` (+2 sugli slug di Fasce di Forza, abiti da esploratore e Armatura Mistica), e il cumulo resta tutto ad `acItemBonus`. Il test nuovo indossa le Fasce come oggetto PRIMA del ricalcolo, quindi esercita davvero `applyAdjustModifierBuffs`. Risultato: Scaglie del Drago + Fasce = natura + 1, come dice il testo.
- **331721a14 (Scaly Hide).**
  - Description: «+1 item bonus to AC with a Dexterity cap of +3. The item bonus to AC increases to +2 at 5th level», cumulativo con runa di potenza degli abiti da esploratore, Armatura Mistica e Fasce di Forza.
  - Prima la `FlatModifier` di Foundry leggeva un flag dell'attore (`@actor.flags.system.scalyHideBonus`) che la scheda non conosce, quindi non dava nessun bonus. Ora `FEAT_RULE_VALUE_FIXES` mette la formula dello stesso flag, `ternary(gte(@actor.level,5),2,1)`: +1, e +2 dal 5°. Giusto.
  - Il predicato `not feat:scales-of-the-dragon` resta: con le Scaglie del Drago la Pelle Squamosa si spegne e vale +2 delle Scaglie, come in Foundry. Il test ha il caso con tutti e due.
  - Le sue tre `AdjustModifier` sono tolte come per il Drago: senza, si sarebbe riprodotto lo stesso doppio conteggio di M1.
- **4894423eb (tetto di Destrezza).** `getItemDexCap` legge ora anche le `DexterityModifierCap` dei talenti con predicato `not self:armored`, quando il predicato passa.
  - Fra i talenti dei dati, le `DexterityModifierCap` sono sei. Solo tre hanno quel predicato: Squame d'Acciaio, Pelle Squamosa e Scaglie del Drago, tutte +3, come dice il testo.
  - Pelle Animale (`self:effect:rage`), Mountain Quake e Mountain Stronghold (`self:effect:mountain-stance`) restano fuori e passano dai loro lettori. Nessun tetto nuovo entra per sbaglio.
- **Con posture, Pelle Animale e armatura:**
  - `getAcDexCap` prende il minimo fra armatura, oggetti, effetti e ora scaglie. La perdita di Destrezza della postura e di Pelle Animale si calcola sul valore già limitato, quindi non c'è doppia sottrazione:
    - scaglie (3) con Montagna (0) danno Destrezza 0 alla CA;
    - scaglie (3) con Pelle Animale (3) danno 3.
  - Fasce di Forza (+5) con scaglie (+3) danno 3, il più basso.
  - Gli abiti da esploratore sono di categoria «senza armatura», quindi il tetto vale; con un'armatura vera non vale. Ci sono test per tutti questi casi.
- **Audit:** `relabel` scende da 21 a 15 (le sei `AdjustModifier` tolte); `adjustModifierCoverage` è aggiornato.
- **Nota che non blocca:** con Forma di Vapore e un'armatura indossata, `self:armored` resta vero e il tetto delle scaglie non vale. Ma in quel caso non valgono nemmeno le scaglie, quindi è coerente.

---

Branch `claude/fix-mutageni-seguiti-2`, punta 6e13af5e0, base `origin/lavoro/migliorie-6`. Solo lettura: diff, `git show`, `git grep`, `merge-tree`. Nessun test eseguito.
`merge-tree`: pulito (b0d0a5fe5).

## Esito: 0 alte, 1 media, 0 basse. Da correggere prima del merge.

### M1 (media). Scaglie del Drago con Fasce di Forza: la CA ha 2 punti in più
- **Talento** (`feats/archetype/dragon-disciple/scales-of-the-dragon.json`). Foundry lo scrive in due parti:
  - una `FlatModifier` +2 di oggetto alla CA, senza slug, quindi il buff prende lo slug `scales-of-the-dragon`;
  - tre `AdjustModifier` `mode: add`, valore 2, **senza predicato**, sugli slug `bands-of-force`, `explorers-clothing` e `mage-armor`.
  In Foundry il cumulo si ottiene così: le Fasce passano da +1 a +3, e +3 contro le Scaglie +2 fa +3.
- **Cosa fa la scheda:**
  - `applyAdjustModifierBuffs` (`characterRecalculator.ts:234`) applica già quelle regole ai buff con lo stesso slug;
  - il buff delle Fasce indossate porta lo slug della regola, `bands-of-force` (`recalcModifiers.ts:523`), quindi diventa +3;
  - ora `acItemBonus` somma l'armatura naturale a quel +3: `skin` (2) + `onSkin` (max(potenza, Fasce 3)) = **5**.
- **Atteso dal testo:** «+2 item bonus… cumulative with… bracers of armor» = 2 + 1 = **3**. Prima della PR veniva 3: max(0, 3, 2).
- **Perché i test non lo vedono:** in `acItemStacking.test.ts` i buff delle Fasce si aggiungono a mano DOPO `recalculateCharacter`, quindi l'`AdjustModifier` non passa mai. Il caso delle Scaglie d'Acciaio usa un buff costruito a mano.
- **Le altre armature naturali:** le Scaglie d'Acciaio e la Pelle Squamosa non hanno il problema. Le loro `AdjustModifier` non hanno `slug` (hanno solo il tag `bonus:slug:…` nel predicato), e `applyAdjustModifierBuffs` le salta.
- **Correzione consigliata:**
  - togliere in errata (`EFFECT_RULE_FIXES` o la tabella delle regole dei talenti) le tre `AdjustModifier` di Scales of the Dragon, perché ora `acItemBonus` modella da solo il cumulo;
  - aggiungere un test che indossa le Fasce di Forza come oggetto e poi ricalcola, senza buff costruiti a mano: Discepolo del Drago 4°, senza armatura, CA = base + 3.
- Verificato leggendo il codice, non eseguito.

## 1. Il cambio di getAC
**Regola.** In PF2e il bonus alla CA dell'armatura è un bonus di oggetto, e la runa di potenza lo alza. Quindi «armatura + potenza» è UN bonus di oggetto, e gli altri bonus di oggetto non vi si sommano: vale il più alto. Prima la scheda faceva armatura + max(potenza, buff). Ora fa max(armatura + potenza, buff). È giusto.

**Equivalenza col calcolo vecchio:**
- **Bonus non di oggetto:** prima passavano da `combineItemBonus`, ora da `combineSelectedBuffs` sugli stessi buff: circostanza, status, senza tipo e penalità, comprese quelle di oggetto negative, che restano fuori da `isItemUp`. Il filtro nuovo `!condition && !weaponTraits` è lo stesso di `filterBuffsBySelector` senza tratti d'arma. Il risultato non cambia.
- **Scudo alzato, Mettersi al Riparo, Raise Haft, Posizione della Gru:** restano bonus di circostanza nel pool, come prima.
- **Forma di Vapore e Corpo d'Aria:** `noItem` coincide con `isArmorSuppressedByForm`. `calculateACWithABP` toglie già armatura, potenza e bonus manuale, quindi `armor` = 0; i buff di oggetto sono filtrati e `natural` = 0. Il risultato non cambia.
- **Bonus manuale dell'armatura** (`bonusAC`): resta in `baseAC` e si somma come prima.
- **ABP:** il potenziamento di difesa sta con l'armatura; c'è un test.
- **Unica fonte:** `getACItemBonus` e `calculateACWithABP` sono lette solo da `getAC`, oltre alla carta dell'armatura che mostra armatura + potenza. Nessun altro calcolo della CA resta col cumulo vecchio.

**I casi della richiesta:**

| Caso | Prima | Ora | Giusto |
|---|---|---|---|
| Armatura +4 con runa +1, nessun buff | 5 | 5 | sì |
| Armatura +1, Armatura Mistica +1 (bonus di oggetto, voce preimpostata `type: 'item'`) | 2 | 1 | ora (non si sommano) |
| Armatura +1, Fasce di Forza +1 | 2 | 1 | ora |
| Senza armatura, Fasce +2 | 2 | 2 | sì |
| Cuore di Drake +2 su armatura +4 | 4 | 4 (senza `competesWithArmor`) | sì |
| Scudo alzato +2 | +2 di circostanza | uguale | sì |
| Shield Other | nessun bonus alla CA (divide i danni) | non toccato | sì |
| Posizione della Montagna +4 con Armatura Mistica o Fasce | 4 + max(…) | 4 + 1 | sì, per testo |
| Pelle Animale e Scaglie d'Acciaio con potenza degli abiti da esploratore | | natura + potenza | sì, per testo |
| Scaglie del Drago + Fasce di Forza +1 | 3 | **5** | no: M1 |

Due armature naturali insieme, come Montagna e Scaglie, non si sommano: vale la più alta. C'è un test.

## 2. Gradi nuovi (description di Foundry contro regole)
Le regole sono quelle dei JSON `equipment-effects`, non toccati. Coincidono tutte con la description:
- **Juggernaut G/M:** oggetto +3/+4 a Tempra, 30/45 PF temporanei, −2 a Volontà, Percezione e iniziativa, 1 ora. Successo → successo critico; nel Maggiore anche fallimento critico → fallimento.
- **Sanguigno G/M:** +3/+4 a Tempra e Riflessi. Nel Superiore +4 contro malattie, veleni e affaticato; nel Maggiore non c'è la variante, e il testo lo conferma. I gradi di successo sono condizionati; 1 ora.
- **Sereno G/M:** +3/+4 (Volontà, Percezione, Medicina, Natura, Religione, Sopravvivenza). Il Superiore sale a +4 contro gli effetti mentali (`sereneMentalUpgrade` aggiunto); il Maggiore non ha la variante, come dice il testo. Gradi di successo sugli effetti mentali; −1 ai danni per dado; 1 ora.
- **Teatrale G/M:** oggetto +3/+4 ad Acrobazia, Artigianato e Intrattenere; il livello come competenza da non addestrato (`untrainedProficiencyPerSkill` aggiunto); +3/+3 m (10 ft) alla Velocità; −1 a Percezione e Volontà. Durata 10 minuti per il Superiore e 1 ora per il Maggiore.
- **Energetico M/G/M:**
  - resistenza 10/15/20, debolezza 5 agli altri tre tipi, dadi 1d4/1d6/2d6 sui Colpi da mischia non a mani nude;
  - cono: 2d6 o 3d6 ogni 10 minuti interi, massimo 8d6 o 12d6, CD 25 o 32, tiro salvezza base su Riflessi.
  - I quattro pulsanti ×2 e ×3 danno esattamente 8d6 e 12d6, e chiudono il mutageno (`endMutagen`). Con la dose della fiala da 1 minuto non compaiono: giusto, il cono chiede almeno 10 minuti.

## 3. Innervazione Mutante e Conoscenza nel Cognitivo
- **Innervazione Mutante:** il testo del talento coincide. Le otto abilità sono Inganno, Diplomazia, Intimidire, Medicina, Natura, Intrattenere, Religione e Sopravvivenza; il valore è il bonus del grado bevuto. Si attiva solo dal 14° e torna risalendo di livello.
- **Note del Sereno e della Lingua d'Argento:** sono solo note sulla carta, il che va bene. La telepatia del Cognitivo è descritta nei due sensi.
- **Termini:** «individuazione, rivelazione, scrutamento» coincidono con `TRAIT_IT`.
- **Conoscenza:**
  - il Superiore offre Conoscenza tra le abilità di Intelligenza, il Maggiore tra tutte (17 voci);
  - la riga «Conoscenza (mutageno)» esiste solo mentre la carta è accesa, e non viene salvato nulla sulla scheda;
  - il test controlla addestrato + 3 al 17°.

## 4. Pulizia e dono del GM
- In `src` non resta nessun lettore di `alchemist.itemBonus`, `alchemist.endMutagenEarly`, `.mutagen-feat` (solo il test che ne verifica l'assenza), `competesWithArmor` o `drakeheartArmor`. MAPPA-APP è aggiornata.
- **Dono del GM:** cambiano solo il commento e il test. È coerente con quanto scritto nel report: nessun mutageno è donabile.

## Testi italiani nuovi, per l'elenco dell'utente
- «Conoscenza (mutageno)».
- `effects.innervationCognitive`, `effects.innervationSerene`, `effects.innervationSilvertongue`.
- `effects.mutagenCone` («Cono di 9 m (2 azioni)… tiro salvezza base su Riflessi CD {dc}») e `effects.mutagenConeRoll`.
- Coerenti col glossario: metri, «su Riflessi», nomi dei tratti.

## Non verificato
- Nessun test eseguito da me; M1 è dedotto dal codice.
- Nel browser restano le quattro voci del report del delegato.
