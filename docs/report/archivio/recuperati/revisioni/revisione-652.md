# Revisione PR #652 (U): «incantesimo distintivo», Distintivo Versatile, «Ripeti ultima preparazione» (n274 B2, B3)

- **Branch:** `claude/fix-distintivo-ripeti-preparazione` → `lavoro/migliorie-6`, 2 commit (`9bd11b0d4`, `69cb39f6c`).
- **File, 13 in tutto:**
  - dizionari: `it.ts`, `en.ts`;
  - testi: `translations.ts`, `feats.it.json`, `_comuni.ts`, `WizardModal.tsx`, `sorcererEvolutions.ts`;
  - codice: `preparedSlots.ts`;
  - guardia: `glossario-vietati.json` e il suo test;
  - test di Ripeti, glossario e report del delegato.

**Esito: 0 alte, 0 medie, 1 bassa.**

## Rilievi

### B1 (bassa): la guardia è permanente, ma non vede due dei posti corretti da questa PR
Le voci `incantesimo-firma` (`\bincantesim[oi]\s+(?:di\s+)?(?:firma|signature)\b`) e `repertoire-inglese` (`\brepertoire\b`) sono entrate in `glossario-vietati.json`, con un test di funzione. Non sono quindi una ricerca fatta una volta sola.

La guardia generale le applica a:
- `it.ts`;
- `src/data/i18n/**/*.it.json`;
- le chiavi `xxxIt` dei moduli `.ts`, compreso `descriptionIt` di `translations.ts`;
- `classFeatureDescriptionsIt`;
- il testo JSX dei componenti.

Due dei posti corretti qui però non sono coperti.
- **`WizardModal.tsx:689-693`**: «Incantesimi Distintivi» e «…incantesimi distintivi.» sono rami italiani di un ternario di lingua (`language === 'it' ? '…' : '…'`). `componentStrings` li salta. Il test «accordi di genere e refusi nei rami italiani dei ternari» applica solo 4 regole, fissate da `expect(regole).toHaveLength(4)`.
- **`sorcererEvolutions.ts:95`**: la `description` bilingue («… come incantesimo distintivo … / … as a signature spell») non è una chiave `*It`, quindi `moduleItStrings` non la vede.

Se uno dei due tornasse a «firma», nessuna guardia lo segnalerebbe.

**Correzione proposta:**
- Aggiungere `incantesimo-firma` (e `repertoire-inglese`) alle regole del test sui rami italiani dei ternari, portando l'atteso a 6.
- Per le `description` bilingui di `sorcererEvolutions` le strade sono due: scansionare la parte prima di « / », oppure accettare il limite e annotarlo nel commento della guardia. Basta la prima parte della correzione se la seconda pesa troppo, ma il limite va scritto.
- Prova sicura: rimettere «Incantesimi Firma» in `WizardModal` e vedere il test rosso.

## Cosa ho controllato (a posto)

### Termini
- **Nessun «incantesimo (di) firma» nei testi.** Nel branch le occorrenze rimaste in `src` sono tutte commenti di codice: `spellHeightening.ts`, `sacredSpells.ts`, `printSpells.ts:38`, `featurePlanChoices.ts:440`, e le note delle fixture di `qaFixturesEvocatore.ts`, che non compaiono nell'app. Nessuna in `it.ts`, nei JSON italiani o nelle descrizioni.
- **«repertoire».** Corretto in `translations.ts` (Deep Lore, Ultimate Polymath, Versatile Signature). Le altre occorrenze in `src` sono identificatori di codice, campi `en` dei testi delle creature, baseline inglesi dell'audit.
- **«signature» isolato.** Nei JSON italiani resta solo nei campi `"en"` delle descrizioni delle creature (`creatures-descriptions/*.it.json`, che hanno `en` e `it` per voce), cioè il testo inglese da tradurre, non l'italiano. Il pattern lo vieta solo dopo «incantesim[oi]», quindi non scatta su quei campi né su «firma» generico (il test lo prova con «le firme del mago»). Niente falsi positivi.
- **Signature Weapon non toccato.** Il diff non tocca né «Arma designata» né il talento: 83 occorrenze prima e dopo. Il delegato nota che il talento in `translations.ts` è «Arma Caratteristica», mentre nel glossario «arma designata» è l'arma scelta. È preesistente e fuori ambito.
- **Signature Spell Expansion (Psychic) = «Espansione di Incantesimo Distintivo (Psichico)».** È coerente con il nome già in `feats.it.json` («Espansione di Incantesimo Distintivo»). La descrizione nuova («Ottieni due incantesimi distintivi aggiuntivi, ciascuno di rango base 3° o inferiore») corrisponde al manuale: Dark Archive Remastered riga 1876 («two additional signature spells… minimum rank of 3rd or lower»). La vecchia descrizione («uno per ogni rango oltre il primo») era sbagliata.
- **Versatile Signature = «Distintivo Versatile».** Approvato dall'utente oggi; descrizione riscritta in italiano (esibizioni, incantesimi distintivi, repertorio) e voce nel glossario. Coerente con «Sinergia Distintiva» e «Artigianato Distintivo» già in `feats.it.json`.
- **Chiave `wizard.signatureSpells`.** Tolta da `en.ts` e `it.ts`: nel branch non ha lettori, quindi la parità delle chiavi resta.

### B3: «Ripeti ultima preparazione» (`preparedSlots.ts:224-235`)
- **Incantesimo principale non più preparabile.** Si mette tra i «non ripristinati» solo se lo slot ora contiene altro (`current.spellId !== s.spellId`). Lo slot resta comunque com'è (`candidate = current`), come prima.
- **Secondo incantesimo.** Se non è più disponibile ma lo slot contiene ancora la stessa coppia (`current.spellId === s.spellId && current.altSpellId === s.altSpellId`), viene tenuto con il suo `combined`; altrimenti va tra i saltati come prima.
- **Stato «speso».** `candidate !== current` vale come prima, quindi il passaggio di `expended` e `freed` non cambia.
- **Test.** Due casi nuovi: principale non disponibile ma ancora nello slot (saltato solo l'incantesimo tolto davvero), e coppia di Spell Combination non disponibile ma ancora nello slot (nessun saltato).

### Note (non rilievi)
- Caso preesistente: se il principale non è più disponibile e lo slot ha lo stesso principale ma un secondo incantesimo diverso da quello salvato, il secondo salvato non compare tra i «non ripristinati». Prima era uguale ed è un caso raro.
- Il report del delegato dichiara test:guardie e check:delegato da fare.

## Comandi eseguiti
- `git diff origin/lavoro/migliorie-6...origin/claude/fix-distintivo-ripeti-preparazione`, `git show` del test del glossario e di `preparedSlots.ts`.
- `git grep` di «firma», «signature», «repertoire», «Arma designata/Signature Weapon», `wizard.signatureSpells`.
- Grep di Signature Spell Expansion su Player Core 2 e Dark Archive.
- Tutto in sola lettura; nessun test lanciato.

## Da ricontrollare nel browser (italiano)
1. Stregone o Bardo: casella e titoli «Incantesimo distintivo» nel pannello; descrizione del privilegio Signature Spells con «incantesimi distintivi».
2. Bardo con Versatile Signature: nome «Distintivo Versatile» e descrizione nuova, senza «repertoire» né «firma».
3. Psichico di 10° con Signature Spell Expansion: nome e descrizione «due incantesimi distintivi aggiuntivi… rango base 3° o inferiore».
4. Mago (modale, libro degli incantesimi): sezione «Incantesimi Distintivi», se presente.
5. Mago con Ripeti ultima preparazione:
   - un incantesimo tolto dal libro ma ancora nel suo slot non compare tra i «Non ripristinati»;
   - uno tolto dallo slot sì.

---

## Delta `69cb39f6c` → `4db0b1680`: correzione di B1 e del caso raro di Ripeti

**Esito: 0 alte, 0 medie, 0 basse. B1 è chiusa.**

### Guardia
- **Ternari di lingua.** Il test sui rami italiani ora applica 6 regole: le 4 di prima più `incantesimo-firma` e `repertoire-inglese` (`toHaveLength(6)`). Copre `WizardModal.tsx`. Il delegato dichiara di averlo visto rosso.
- **Descrizioni bilingui.** `bilingualStrings()` legge i `.ts` non di test in `src/utils` e `src/data` (solo il primo livello) e prende di una `description:` solo la parte prima di «. / Maiuscola» o «) / Maiuscola». È inclusa nella scansione generale. Un controllo «non vuoto» verifica che la descrizione di Greater Physical Evolution («forma da battaglia») sia letta.
- **Falsi positivi, controllati applicando la stessa regex ai file del branch (script nello scratchpad).**
  - Trova 9 descrizioni: `sorcererEvolutions.ts` (4, cioè tutte quelle con « / »), `wizardBond.ts` (3), `oracleExtras.ts` (1), `bardFeatEffects.ts` (1). Sono tutte in italiano prima della barra; nessuna parte catturata è inglese.
  - Le 4 `description` con « / » che la regex non prende (`magusHybridStudy.ts`, 3; `classSpecializations.ts`, 1) sono testi solo inglesi con una barra in mezzo, non preceduta da punto o parentesi. Restano fuori, ed è giusto.
  - «Frequenza 1/minuto» e simili non contano, perché manca lo spazio intorno alla barra.
  - La scansione generale è verde con le eccezioni esistenti (dichiarato dal delegato), quindi oggi non ci sono falsi positivi.
- **Limite residuo (nota, non un rilievo).** Una descrizione bilingue scritta all'inverso («English. / Italiano») passerebbe la parte inglese alle regole italiane, per esempio `spell-strike-feat-inglese`. Darebbe però un rosso visibile, non un silenzio. Il limite «serve quel separatore» è scritto nel commento; si può aggiungere «italiano prima».

### Ripeti ultima preparazione
- **Principale ancora nel suo slot.** Ora vale come ripristinato anche se non è più preparabile (`isAvailable(s.spellId) || current.spellId === s.spellId`). Si passa quindi al ramo del secondo incantesimo:
  - se il secondo salvato è disponibile o ancora nello slot, si ripristina;
  - altrimenti finisce tra i «non ripristinati».
  
  Chiude il caso raro della mia nota, «principale non disponibile e secondo cambiato».
- **Principale né disponibile né nello slot.** Va sempre tra i saltati, e lo slot resta com'è.
- **Stato «speso».** Il ramo nuovo crea un `candidate` diverso da `current` con lo stesso `spellId`, quindi `expended` passa come per ogni ripristino (`{ ...candidate, expended: true }`). Altre proprietà dello slot (per esempio `swappedFrom` del Rianimatore) qui non c'entrano: uno slot sostituito ha uno `spellId` diverso da quello salvato, quindi non entra in questo ramo.
- **Test nuovo.** Due casi: secondo cambiato e disponibile, ripristinato senza saltati; secondo non disponibile, elencato. Il delegato l'ha visto rosso.

### Comandi eseguiti
- `git show 4db0b1680`.
- Copia dei `.ts` di `src/utils` e `src/data` del branch nello scratchpad e `node bil.js`, con la stessa regex di `bilingualStrings` più la ricerca delle `description` con « / » non prese.
- Nessun test del repo lanciato.
