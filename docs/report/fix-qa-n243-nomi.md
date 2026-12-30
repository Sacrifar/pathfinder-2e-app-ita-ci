# Fix QA n243: nomi delle creature e Intrattenimento Versatile

Lotto piccolo, fuori lista, dal QA n243. Branch `claude/fix-qa-n243-nomi` da `origin/lavoro/migliorie-6` (9c3752179).

## Esito

| Punto | Prima | Dopo |
| --- | --- | --- |
| Nomi di 5 creature (nome in inglese, testo in italiano) | Orc Hunter, Gigantic Bee Drone, Aspis Striker, Brain Guzzler, Bastion Archon | Cacciatore Orco, Fuco dell'Ape Gigantesca, Assaltatore dell'Aspis, Trangugiacervelli, Arconte Bastione |
| Creature con la stessa parola base | in inglese | 18 nomi in più (elenco sotto) |
| Varianti Élite/Debole, tag di fonte | in inglese | tradotte da sole (`creatureNameIt` toglie Weak/Elite e le parentesi) |
| Ricerca «arconte bastione» nel bestiario del GM | nessun risultato | trova Bastion Archon (la ricerca italiana usa già `creatureNameIt`) |
| Talento Versatile Performance | «Performance Versatile» | «Intrattenimento Versatile» |
| FL4: Bone Ship con l'app in EN | «(Divine, Evil) The bone ship…» | «(Divine) The bone ship…»; i dati salvati restano «(Divine, Evil)» |

Le rese erano già tutte nel glossario, tranne Enhanced Brain Guzzler. Ho usato quelle e non le proposte del brief. Per esempio Brain Guzzler = «trangugiacervelli», come nel glossario e nei testi del l74, non «ingozzacervelli». Gigantic Bee Drone = «fuco dell'ape gigantesca», non «fuco d'ape gigantesca».

## File cambiati

- `src/data/i18n/creatures-summon.json`: 23 chiavi nuove in `names`, nessuna toccata.
  - Orc: Hunter, Raider, Spinecracker, Doomsayer, Rampager, Vagabond, Agriculturist, Gamekeeper, Veteran Master (riga del glossario della Tranche 2).
  - Gigantic Bee: Drone, Guard, Royal Guardian.
  - Aspis: Striker, Warden, Enforcer, Oppressor, Usurper, Guard, Veteran Guard.
  - Brain Guzzler ed Enhanced Brain Guzzler.
  - Bastion Archon e Star Archon.
- `src/data/i18n/creatures-bestiary-texts/lotto-1.it.json`: la capacità Cybernetics diceva «un brain guzzler» tre volte nel testo italiano. Ora dice «un trangugiacervelli».
- `src/data/translations.ts:904`: nome «Intrattenimento Versatile». Ho corretto anche la descrizione, che usava «Performance» come nome dell'abilità e «Fare Bella Figura». Ora dice «Intrattenere» e «Fare Buona Impressione», come nel glossario.
  - Lo stesso nome compare anche nella capacità omonima delle creature (lotto-2, l11, l13, l14, l42, l65), perché il nome della capacità viene da `getContentNameIt('feat', …)`. I testi di quei file non contengono il nome del talento: non c'era niente da cambiare.
  - Il link `@UUID[…Versatile Performance]` di `classFeatureDescriptionsIt/bard.ts` prende il nome dalla stessa tabella.
- `src/data/classSpecializations.ts:284`: Musa Polimatica, «Ottieni il talento Intrattenimento Versatile».
- `versatilePerformance.ts`, `prereqValidator.ts`, `it.ts`: nessuna modifica, perché non mostrano il nome italiano. Contengono solo commenti in inglese, e in `it.ts` il nome non c'è.
- `docs/GLOSSARIO-IT.md`: riga nuova nella sezione 6.8 (Versatile Performance = «Intrattenimento Versatile») e Enhanced Brain Guzzler = trangugiacervelli potenziato.
- `src/i18n/glossario-vietati.json`: regola nuova `performance-versatile`, che vieta «Performance Versatile» nei testi italiani.
- `src/utils/creatureQaN243.test.ts` (nuovo) controlla:
  - i 5 nomi;
  - le varianti Élite/Debole, i tag di fonte e le parole base;
  - la ricerca di «arconte bastione» in italiano;
  - il nome del talento, anche come capacità delle creature (`abilityNameIt`).

### FL4: tratti di allineamento nella vista inglese

Il prefisso «(Divine, Evil) » lo crea `convertAction` (foundryCreatureToGMMonster.ts) dagli slug dei tratti dell'azione. Il testo con il prefisso è anche il testo inglese da cui `creatureTextKey` ricava la chiave dei testi italiani (l04 #61 per Skeleton Crew). Per questo non ho toccato né `convertAction`, né `cleanCreatureText`, né `cleanAndParseDescription`.

- `src/utils/monsterDisplay.ts`: nuova funzione `withoutEnglishAlignmentTraits`. Toglie Good/Evil/Lawful/Chaotic dalle liste di tratti fra parentesi.
  - Una lista conta come lista di tratti solo se ogni voce è un'etichetta di tratto con la maiuscola.
  - Una voce sola, come «(Evil) …», si toglie solo all'inizio del testo, dove `convertAction` mette i tratti. Così «Manipulate Luck (Good)» resta com'è.
  - Se la lista resta vuota, sparisce con la parentesi.
- `src/components/desktop/GMMonsterStatBlock.tsx:1075`: è l'unico punto in cui si mostra il testo inglese delle capacità dei mostri. Ora passa da questa funzione, sia con l'app in EN sia con l'app in IT quando manca la traduzione e si vede l'inglese. Il testo italiano (`textIt`) lo cerca sempre dal testo salvato.
- Non l'ho messa in `cleanDescriptionForDisplay('en')` / `parseDescriptionBlocks('en')`: le capacità dei mostri del GM non passano di lì. In quei percorsi la regola avrebbe cambiato le descrizioni di talenti e incantesimi, che FL4 non riguarda.
- Test:
  - `creatureQaN243.test.ts`: casi della funzione e casi che restano uguali. Controlla anche che `cleanCreatureText` lasci «(Divine, Evil)» e che `creatureTextKey` non cambi.
  - `GMMonsterStatBlock.qaN243.dom.test.tsx` (nuovo): la Bone Ship vera dall'archivio, statblock in EN. A schermo «(Divine) The bone ship is compelled…» e nessun Evil/Good/Lawful/Chaotic; nei dati ancora «(Divine, Evil)».

Il grep finale di «Performance Versatile», fuori dai dati Foundry, trova tre righe: la riga del glossario che lo vieta e due report storici (`tranche2-l64-l66.md`, `UX-2026-11-18-telefono-bardo-l20.md`) che citano il nome vecchio. Lasciate come sono.

## Comandi

- `npx vitest --run --poolOptions.forks.maxForks=2` su 13 file: creatureQaN243, creatureNames.unique, creatureNamesFl, summonLocalization, creatureSearch, glossarioVietati, creatureTextGuards, prereqValidator, SkillActionsModal.versatilePerformance.dom, sf2AttiviEffetti, pf2eAnnotationParser, scansioneIt, creatureQaN242. Esito: 13 file e 369 test verdi.
- Dopo FL4, sempre con `maxForks=2`: creatureQaN243, GMMonsterStatBlock.qaN243.dom, GMMonsterStatBlock.qaN241.dom, GMMonsterStatBlock, GMMonsterStatBlock.resaItaliana.dom. Esito: 5 file e 110 test verdi.
- `npm run test:guardie -- --skip-audit`, sullo stato finale: tutto verde in 215 s (72 file, 4.326 test passati e 30 saltati; isolati 1 file, 2 test).

## Non verificato

- Suite completa, `tsc -b`, lint e audit: lasciati alla CI e al coordinatore.
- Restano senza resa altre creature con le stesse parole: Aspis Agent / Bulwark / Defender / Recruit / Technician, Orc Alchemist / Child, Burning Sun Orc, Scorched Earth Orc, Wounded Orc Brute.
  - Non sono nel glossario, quindi le lascio al lotto dei nomi base ancora da tradurre (circa 2.670 dopo questo lotto).
  - I testi del Technician dicono già «tecnico Aspis», senza «dell'».

## Da ricontrollare nel browser

1. GM, bestiario in italiano: cerca «arconte bastione». Atteso: compare «Arconte Bastione» (livello 16). Aprilo: il titolo è «Arconte Bastione».
2. GM, bestiario: cerca «cacciatore orco», «fuco dell'ape», «assaltatore dell'aspis», «trangugiacervelli». Atteso: una riga ciascuno, con il nome italiano.
3. Apri Brain Guzzler. Atteso: la capacità Cybernetics dice «La cibernetica di un trangugiacervelli…».
4. Giocatore, bardo con Musa Polimatica, scheda in italiano. Atteso:
   - il talento nella tab Talenti si chiama «Intrattenimento Versatile»;
   - la descrizione dice «Puoi usare Intrattenere al posto di Diplomazia per Fare Buona Impressione…»;
   - la musa dice «Ottieni il talento Intrattenimento Versatile».
5. GM, apri la creatura Charlatan. Atteso: la capacità si chiama «Intrattenimento Versatile».
6. App in inglese, GM, bestiario: apri Bone Ship. Atteso:
   - Skeleton Crew comincia con «(Divine) The bone ship is compelled…», senza Evil;
   - Blood Wake resta «(Aura, Divine, Fear, Mental) 30 feet.»;
   - ripassando all'italiano, Skeleton Crew è in italiano (la chiave non è cambiata).

## PR

https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/520 (bozza verso `lavoro/migliorie-6`)
