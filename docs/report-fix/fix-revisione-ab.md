# Fix revisione lotti A e B

Esito: 3 punti chiusi. Test: `archetypeDomainFeats.test.ts`, `grantedFeatChoiceLotA.test.ts`, `featChoiceParsing.test.ts`, `classFeatFocusSpells.test.ts` verdi (69). `npx tsc -b` pulito, eslint senza errori sui file toccati, `check:delegato --shared` VERDE.

## 1. Claim Cardinal Domains (godling)
Frase: "each day during your daily preparations, decide which of your domains you are currently drawing power from; you gain access to this domain for the day and can cast its domain spells as normal, while your ability to access the power of your other domains lies dormant. You learn the advanced domain spell for any domain that you have claimed" + "up to three additional domains, to a total maximum of four".
- Il dominio della Godling Dedication ("Choose one domain to claim") non era modellato: aggiunta la scelta `godlingDomain` sul talento (`featChoiceParsing.ts`) e il suo incantesimo iniziale + 1 PF (voce in `ARCHETYPE_SPELL_FEATS`, come da testo della Dedication).
- Dominio attivo giornaliero: `choiceMap.activeGodlingDomain` sul talento Claim Cardinal Domains, mostrato nel pannello situazionale tra le scelte giornaliere (`listFeatDailyPicks`, voce aggiunta in `featDailyPicks.ts`; nel pannello select senza opzione vuota e con nomi di dominio IT/EN). Senza scelta vale il dominio della Dedication.
- Incantesimi: iniziale solo del dominio attivo; avanzato di tutti i domini del portafoglio (dedizione + rivendicati) quando c'è Claim Cardinal Domains; i dormienti non danno l'iniziale.
- Il dominio della dedizione non è tra le opzioni di `claimedDomainN` e non conta due volte; totale max 4 (dedizione + 3). I domini rivendicati non sono riofferti per la scelta della dedizione.
- Interpretazione: "learn the advanced spell" = appreso anche se il dominio è dormiente (decisione mia, il testo non dice altro).
- FUORI: slot libero con Mythic Point (rivendicare un dominio in azione singola) e overcharge (tutti i domini per un minuto): non modellati.
- Prova: 4 test in `archetypeDomainFeats.test.ts` (attivo X → iniziale di X e non degli altri, avanzati di tutti; cambiando attivo cambia; default dedizione; pannello; esclusione dedizione; max 4).

## 2. Spell Trickster Dedication
Frase: "Choose up to two 4th-level spell trickster archetype feats".
- `featSupplementRules.ts`: la seconda ChoiceSet ha `optional: true` e `distinctFromFlags: ['spellTricksterFeatA']`; `featChoiceParsing.ts` li porta su `FeatChoice`; `getChoiceOptions` (wrapper) esclude il valore già scelto nelle altre scelte indicate.
- Una sola scelta → un solo talento concesso, nessun GrantItem irrisolto (test).
- FUORI: controllo "ability to cast X" (prerequisito di lancio).
- DIPENDENZA: la UI delle scelte del piano (`featPlanChoices.ts`, file escluso dal mio brief) non legge ancora `choice.optional`: se oggi segnala come "in sospeso" la scelta vuota, lì va aggiunto `if (choice.optional) <non contarla come mancante>`. Da verificare nel browser.

## 3. Devout Magic + dipendenza circolare
Frase: "a devotion spell of your choice listed in the devotion spells class feature, following the same restrictions".
- Nuova `isDevoutMagicSpellAllowed(character, spell)` in `archetypeDomainFeats.ts` (unica lista `DEVOUT_MAGIC_SPELLS` + blocco per font); usata da `archetypeSpellFeats.ts` al posto del doppione. La scelta resta in `choiceMap` quando la divinità cambia; l'incantesimo non è concesso finché non torna valido (test: heal → concesso, harm → no con scelta presente, di nuovo heal → concesso).
- Circolarità: `getFeatChoiceValue` dipende da `parseFeatChoices`, quindi non si sposta senza trascinare mezzo `featChoiceParsing`. Il ciclo regge perché entrambi i moduli usano gli export dell'altro solo dentro funzioni, mai in fase di valutazione. Commento corretto (era falso) e spiegazione nell'intestazione.

## Da ricontrollare nel browser (1440 e 375 px)
- Scheda di un Godling (Godling Dedication + Claim Cardinal Domains con 2-3 domini): pannello situazionale → "Scelte giornaliere" mostra la select "Claim Cardinal Domains" con i nomi dei domini; cambiandola cambia l'incantesimo di dominio iniziale tra i focus.
- Scelta del talento Godling Dedication: compare la scelta del dominio; Claim Cardinal Domains non offre quel dominio.
- Spell Trickster Dedication: la seconda scelta non offre il talento della prima e si può lasciare vuota senza avvisi.
- Devout Magic con Lay on Hands: cambiare divinità in una solo-harm toglie l'incantesimo dai focus senza cancellare la scelta.
