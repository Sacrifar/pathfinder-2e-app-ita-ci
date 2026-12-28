# Revisione #525: incantesimi Legacy delle creature nella versione Remaster (claude/creature-spell-remaster-3d88f4)

Testa `15593c425`, base `lavoro/migliorie-6`, già unita nel branch: `git merge-tree` non dà conflitti. Report del delegato: `docs/report/creature-spell-remaster.md`.

La revisione è in sola lettura. Ho letto:
- il diff di `creatureSpellLookup.ts`, `monsterSpellNames.ts`, `GMMonsterStatBlock.tsx`, del generatore e dei testi IT;
- nel worktree del delegato, con script node, i dati del Monster Core e i testi delle creature.

## Esito: 0 alte, 1 media, 1 bassa

## Controlli
- **Rinomini (138 coppie):** la tabella generata cambia solo in una riga, Planar Binding → Binding Circle. La correzione è giusta: Planar Servitor sostituisce Planar Ally, che resta nell'alias a mano. Il resto della tabella è quello di prima: la PR la usa, non la rigenera.
- **Le 7 sostituzioni del Monster Core:** ho controllato le prove sui dati (`pathfinder-monster-core`, `-2`). In ogni creatura citata c'è il nuovo incantesimo e manca il vecchio:
  - Winter Hag: Frostbite e Howling Blizzard;
  - Undine Hydromancer: Caustic Blast;
  - Water Scamp: Acid Grip;
  - Vaspercham: Howling Blizzard;
  - Ifrit: Ignition;
  - Theletos, Vulpinal e Zuishin: Cleanse Affliction.
  - **Faerie Fire → Revealing Light** è la riga «Merged» del journal.
  - `needsDc` sulle tre coppie da attacco a TS e su Faerie Fire è corretto.
- **Rango, CD, attacco e usi invariati:**
  - `remasterSpellcastingForDisplay` copia i gruppi con il loro `rank` e cambia solo `name`.
  - CD e attacco vengono ancora da `casting.dc` / `casting.attack`, con gli aggiustamenti Élite/Debole.
  - `times` si somma solo quando due voci si fondono, e solo nelle voci preparate e innate. Il caso Guardian Naga (spontaneo) è coperto da un test.
  - L'ingresso non viene modificato: la funzione restituisce l'oggetto originale se nulla cambia.
- **Chiavi IT dei testi invariate:**
  - `remasterSpellNamesInEnglishText` agisce solo sulla resa inglese, dentro `withoutEnglishAlignmentTraits(...)`.
  - `action.text` salvato, cioè la chiave, non cambia.
  - Nei JSON cambiano solo 5 valori `it` di l06, l42, l43 e l45, e corrispondono all'inglese della voce (Cone of Cold, Acid Arrow, Acid Splash).
- **Regex di Spellstrike:** l'ho passata su tutti i testi delle creature. Scatta su:
  - Spellstrike di Nathatel, Onyiji, Iobane Magus, Mpondo, Ivarsa, Bloodshroud, Arodeth, Blade Magus, Sappil e Yollen;
  - Spell-Imbued Blade (Svartalfar Killer);
  - Channel Magic (Graveknight Champion);
  - Energy Conversion (Calikang).
  Le ultime due sono falsi positivi, ma innocui: quelle creature non hanno Ray of Frost, Acid Splash né Acid Arrow, e la regola blocca solo quelle sostituzioni. Le 9 creature escluse dal delegato sono tutte Spellstrike o Spell-Imbued Blade veri.
- **Mostri salvati:** la conversione non cambia e la sostituzione avviene solo alla resa. Le voci di lancio (`monster.spellcasting`) le leggono solo lo statblock e `describeSpellcasting`, chiamata solo dallo statblock: quindi valgono anche per i mostri salvati, le copie Élite/Debole e le evocazioni. L'editor mostra il testo salvato, cioè la chiave, ed è giusto così.

## Rilievi

### M1: nelle creature con Spellstrike, in italiano Ray of Frost si chiama «Morso Gelido», ma funziona col tiro per colpire
- **Dove:**
  - `spells.it.json:1229`: «Ray of Frost» = «Morso Gelido», dalla #524, con la coppia nella whitelist (`nomi-duplicati-whitelist.json:8`);
  - testi delle creature escluse: Onyiji `l37.it.json:189`, Ivarsa `l40.it.json:155` e Blade Magus `l45.it.json:39`.
- **Perché è un problema:**
  - Il pulsante e il testo di Spellstrike dicono «Morso Gelido», come il Frostbite del Remaster (TS su Tempra), ma il dettaglio aperto è il Ray of Frost legacy col tiro per colpire. Un GM che conosce Morso Gelido tira un TS dove serve il risultato del Colpo.
  - Le altre due sostituzioni da attacco a TS restano distinte nelle stesse creature: Acid Splash = «Spruzzo Acido» (non Esplosione Caustica), Acid Arrow = «Freccia Acida» (non Presa Acida). Ray of Frost è l'unico dei tre con il nome Remaster.
  - Dopo questa PR la legacy Ray of Frost compare solo dove il Remaster non va bene: le creature con Spellstrike e le voci senza CD. Il motivo della #524 per dare il nome Remaster (è sempre lo stesso incantesimo) non vale più proprio lì.
- **Correzione consigliata:**
  - legacy Ray of Frost = **«Raggio di Gelo»**: era il nome prima della #524, quindi non è un termine nuovo, e nessuna guardia lo vieta;
  - `spells.it.json:1229` → «Raggio di Gelo»;
  - togliere la riga 8 della whitelist, che altrimenti resterebbe una voce inutile;
  - nei testi delle tre creature escluse, «Morso Gelido» → «Raggio di Gelo»:
    - Onyiji: «Lancia Accensione, Raggio di Gelo o Presa Folgorante»;
    - Ivarsa: «Lancia Accensione o Raggio di Gelo»;
    - Blade Magus: «Lancia Spruzzo Acido, Raggio di Gelo o Banchetto Vampirico».
  - I testi delle altre creature che citano Ray of Frost tengono «Morso Gelido», perché lì la sostituzione avviene.
  - Nel glossario (`GLOSSARIO-IT.md` 129, 172, 184, 186), accanto a «ray of frost = Morso Gelido»: «tranne nelle creature con Spellstrike / Spell-Imbued Blade, dove la legacy resta Raggio di Gelo». Lo stesso vale per Spruzzo Acido, vedi B1.
  - Test: un'asserzione IT nel test del Blade Magus (pulsante «Raggio di Gelo»).
- **Alternativa, se si vuole tenere «Morso Gelido» per la voce legacy in generale:** un nome IT distinto solo nello statblock, quando `usesSpellAttack` blocca la sostituzione. Però il dettaglio dell'incantesimo e il browser dei giocatori continuerebbero a chiamare Ray of Frost «Morso Gelido», quindi la correzione consigliata è più semplice e coerente.

### B1: il glossario dice ancora «acid splash = Esplosione Caustica» senza l'eccezione Spellstrike
- **Dove:** `docs/GLOSSARIO-IT.md:186`, «Incantesimi legacy nei testi: … acid splash = Esplosione Caustica, acid arrow = Presa Acida».
- **Perché è un problema:** la PR riporta Svartalfar Killer (`l31`) e Blade Magus (`l45`) a «Spruzzo Acido» per la regola Spellstrike. Il glossario però non lo dice, e un prossimo lotto di uniformazione rimetterebbe «Esplosione Caustica».
- **Correzione:** aggiungere alla riga 186 «(nelle creature con Spellstrike o Spell-Imbued Blade la legacy resta: Spruzzo Acido, Freccia Acida, Raggio di Gelo)».

## Note (non rilievi)
- **Testo EN e voci senza CD:** `remasterSpellNamesInEnglishText` non tiene conto di `needsDc`.
  - Un mostro con una voce di lancio senza CD tiene «Ray of Frost» nell'elenco, ma il testo delle capacità in EN direbbe «Frostbite».
  - Oggi non succede a nessuna creatura dell'archivio: i soli casi sono pregenerati fuori dall'indice. Può succedere a un mostro scritto a mano.
  - Correzione facoltativa: passare a `remasterSpellNamesInEnglishText` anche `hasDc`, vero se almeno una voce di lancio ha una CD.
- **Falsi positivi di Calikang e Graveknight Champion:** la regex scatta anche su queste due creature. È innocuo, vedi Controlli.
- **Fusioni di doppioni preesistenti:** si fondono anche due voci uguali che c'erano già nei dati, per esempio Dancing Lights + Light in Ghaele. Alla resa è giusto.

## Test eseguiti
Nel worktree del delegato (`creature-spell-remaster-3d88f4`, fermo su `15593c425`, pulito), con `maxForks=2`:
- `creatureSpellLookup`, `GMMonsterStatBlock`, `remasterAliases`, `nomiDuplicati`, `creatureTextGuards`;
- 5 file, **145 verdi**.

## Non verificato
- Suite completa, `test:isolated` (incluso `foundryCreatureToGMMonster`), `tsc -b` e lint. Il delegato riporta `check:delegato` e `test:guardie` verdi.
- Nessuna prova nel browser: valgono le ricette 1-12 del report del delegato.
- La correttezza delle 138 coppie del journal: ho controllato solo la riga cambiata e mi affido alla verifica del delegato per id del compendio.
