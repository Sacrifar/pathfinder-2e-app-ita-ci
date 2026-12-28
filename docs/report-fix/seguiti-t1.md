# T1: Magical Knowledge e Adept Storyteller

Esito: entrambi implementati. Test `src/utils/skillChoiceFeatsT1.test.ts` (6 verdi) + `skillChoiceFeatsLotC` e `featSkillGrantWalk` ancora verdi. `npm run check:delegato` VERDE (tsc 0, eslint 0, i18n allineato).

## Magical Knowledge (`yOybxBkebeeuHWuy`, liv 8)
Testo: una abilità tra Arcana/Natura/Occultismo/Religione da esperto a maestro, un'altra da addestrato a esperto; un talento di abilità "associato" a ciascuna.
- Rango: `featSkillGrants.ts` voce `magical knowledge` con due passi `pick`. Estensioni del motore: `GrantRank 'raise'` (+1 rango) e `pick.fromRank` (si offrono solo abilità esattamente a quel rango; la seconda scelta esclude da sola la prima, già salita). Una scelta salvata non più a quel rango non fa nulla.
- Talenti: due ChoiceSet di talenti di abilità in `featSupplementRules.ts` (secondo distinto dal primo), con il nuovo atomo `item:skillprereq:a|b` (talento il cui prerequisito nomina una di quelle abilità).
- Ordine delle scelte salvate: prima i due talenti, poi le due abilità.

## Adept Storyteller (`Lj39KxIDs7irpOHs`, liv 12)
Due ChoiceSet di talenti di abilità con prerequisito Performance, livello <= 7, il secondo distinto dal primo (`featSupplementRules.ts`).

## File cambiati
`src/data/featSkillGrants.ts`, `src/data/featSupplementRules.ts`, `src/utils/featSkillGrantWalk.ts`, `src/utils/featChoiceParsing.ts`, `src/utils/featChoiceOptions.ts` (una sola aggiunta: filtro `skillPrereq`, fuori dalla lista di area ma necessario), test nuovo. Nessuna stringa i18n nuova (prompt in inglese come gli altri supplementi).

## Prove
Adept: 2 slot, opzioni solo talenti di abilità liv <= 7 con "Performance" nei prerequisiti; scelta salvata resta a livello più basso; il secondo slot non ripete il primo. Magical Knowledge: 2 slot di talenti; Arcana expert + Occultismo trained → master/expert; nessuna scelta o scelte al rango sbagliato → nessun cambio; a livello 7 effetto assente e scelte conservate.

## NON verificato / limiti
- Il talento di abilità non è legato all'abilità scelta nel passo rango: si sceglie tra quelli associati a una delle quattro (il legame richiederebbe slot dipendenti).
- Adept Storyteller: i prerequisiti dei talenti non sono ri-controllati nell'opzione oltre al filtro del piano; la regola "Recall Knowledge vale per i requisiti di Performance" non è modellata.
- Il talento granito resta nel talento di abilità come GrantItem: non provata la visualizzazione come figlio nella scheda.

## Da ricontrollare nel browser
- Bardo liv 12 con Adept Storyteller (Magaambyan Attendant): due menu di talenti Performance, secondo senza il primo.
- Mago liv 8 con Magical Knowledge (Arcana esperta, Occultismo addestrato): due menu di abilità (il primo solo Arcana, il secondo solo le addestrate) + due talenti; dopo la scelta Arcana master, Occultismo esperto in scheda; a liv 7 i valori tornano e le scelte restano.

## Correzione dopo revisione
Test: `skillChoiceFeatsT1.test.ts` (13 verdi), con lotto C, walker e parsing: 94 verdi. `check:delegato` VERDE (37 file, tsc 0, eslint 0).

Rifatto Magical Knowledge sul modello di Skill Mastery (stesso schema: abilità come ChoiceSet, talento dipendente):
1. **Livello e riconoscimento**: i talenti sono al massimo del livello a cui è preso Magical Knowledge (nuovo atomo `lte item:level slot-level`, anche con PG di livello più alto). Il legame con l'abilità usa `prerequisitesNameSkill` (`featChoiceOptions.ts`): conta solo un rango chiesto nell'abilità ("trained in Nature", "expert in Arcana or Nature"), non la parola altrove.
2. **Legame talento/abilità**: quattro ChoiceSet in ordine `skillMaster`, `skillExpert`, `mkFeatMaster`, `mkFeatExpert`; ogni slot di talento (`associatedSkillFlag`) offre solo i talenti dell'abilità scelta nello slot corrispondente, vuoto finché l'abilità non è scelta; cambiare l'abilità svuota il talento. Test: Arcana + Religione → slot 1 solo Arcana, slot 2 solo Religione.
3. **Menu vuoto**: le abilità si offrono solo se, SENZA il talento, sono esattamente al rango di partenza (`baselineRank`: esperto per la prima, addestrato per la seconda). Se nessuna lo è e non c'è scelta salvata, lo slot non compare (niente menu vuoto). Test.
4. **Adept Storyteller**: verificato (e coperto da test) che il piano già filtra per prerequisiti con i ranghi: un addestrato non vede "expert/master in Performance", un esperto vede gli expert ma non i master.
5. `thaumaturgeArchetype.ts`: `hasMagicalKnowledge` ora riconosce anche `yOybxBkebeeuHWuy`.

Cambio di meccanismo scoperto lungo la strada: gli aumenti di livello si applicano DOPO i talenti, quindi il walker (`featSkillGrants`) vedeva "addestrato" dove la scheda finale ha "esperto". L'aumento di rango è quindi in `src/utils/magicalKnowledge.ts`, chiamato in `recalcAbilitiesSkills.ts` dopo gli aumenti (+1 solo se l'abilità è esattamente al rango di partenza; sotto il livello del talento niente effetto, scelte conservate). Tolte le estensioni al walker ('raise', fromRank): `featSkillGrants.ts` e `featSkillGrantWalk.ts` tornano com'erano.

File toccati in più rispetto al primo giro: `featPlanChoices.ts`, `recalcAbilitiesSkills.ts` (2 righe), `magicalKnowledge.ts` (nuovo), `thaumaturgeArchetype.ts` (1 riga), `en.ts`/`it.ts` (3 chiavi `featChoice.skillFeatMaster/skillFeatExpert/performanceSkillFeat`).

Limiti: il filtro "associato" si basa sul prerequisito del talento (un talento senza rango nel prerequisito non è associato); Adept Storyteller non applica la regola che fa valere le abilità di Recall Knowledge per i requisiti di Performance.
Da ricontrollare nel browser: Mago 8 con Arcana esperta e Occultismo/Religione addestrate: scegliere Arcana e Religione → talenti solo di quelle abilità, nomi italiani dei prompt; scheda: Arcana maestro, Religione esperto; a livello 7 effetto sparito.

## Seconda correzione dopo revisione
Test: `skillChoiceFeatsT1.test.ts` 16 verdi.
1. `prerequisitesNameSkill` ora accetta l'abilità ovunque nell'elenco dopo il rango, fino a fine clausola (`;` o `.`): "trained in Arcana, Nature, Occultism, or Religion" vale per tutte e quattro. Test: Religione e Natura come abilità "addestrato → esperto" e Occultismo come "esperto → maestro" offrono Recognize Spell e Quick Identification; una menzione dopo il `;` non conta.
2. Test veri per "cambio abilità": con Arcana+Religione e due talenti scelti, cambiare `skillExpert` in Occultismo svuota solo il talento dell'abilità cambiata (il primo resta); riscegliere la stessa abilità non cancella nulla (ramo `associatedSkillFlag` di `setFeatPlanChoice`). Test con `featId` salvato come slug `magical-knowledge`: Arcana maestro, Religione esperta, slot di talento presenti.
