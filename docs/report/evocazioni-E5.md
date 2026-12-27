# Evocazioni E5: fonti non-incantesimo

Branch `claude/evocazioni-E5` (base `fde5d7de6`, `origin/lavoro/effetti-stampa-forme`). Commit: `d29e0f867` (logica e test), `b5f29b4fa` (selettore, scheda, i18n). Niente push.

## Esito

Si evoca anche da oggetti e dal talento Fearsome Familiar. Entrata unica: il selettore già esistente (pulsante «Aggiungi evocazione» della tab Pet, ed «Evoca…» sotto «Lancia») mostra, se il personaggio ha una fonte non-incantesimo, un menu **Fonte** (Incantesimi / oggetti / Fearsome Familiar). Scelta una fonte spariscono incantesimo e rango e l'elenco è quello della fonte.

### Punto 1: oggetti con creatura fissa
Registro `src/data/summonItemSources.ts` (chiave: `_id` Foundry, accetta anche lo slug), logica in `src/utils/summonSources.ts`.

| Oggetto | Creatura | Durata | Note |
|---|---|---|---|
| Viper Arrow | Viper (L-1) | 10 round, **senza Sostenere** | consuma 1 freccia (quantità - 1, o la voce se era l'ultima) |
| Wand of the Ash Puppet | Sulfur Zombie (L6) | 10 round, senza Sostenere | bacchetta non consumata; condizione (Disintegrate che riduce in polvere) solo in nota |
| Beastmaster's Sigil | Hunting Spider (armatura) / Wolf (mischia) / Vampire Bat Swarm (distanza) | Summon Animal 2° rango, sostenuto, 10 round | si sceglie tra i tre |
| Sigil (Greater) | Giant Monitor Lizard / Boar / Giant Bat | 3° rango | |
| Sigil (Major) | Giant Scorpion / Dire Wolf / Fen Mosquito Swarm | 4° rango | |

Frasi della `description` implementate:
- Viper Arrow: «The viper has the summoned trait and acts at the end of your turn, even though you didn't use the Sustain a Spell action ... The viper vanishes after 1 minute or when slain.»
- Wand of the Ash Puppet: «You control this sulfur zombie, which gains the minion and summoned traits ... crumbles into inanimate ash when reduced to 0 Hit Points or after 1 minute».
- Sigil: «You cast 2nd-rank Summon Animal to summon a Hunting Spider (armor), Wolf (melee weapon), or Vampire Bat Swarm (ranged weapon)» (e analoghi 3°/4° rango).

`castRank` è 0 per le fonti senza incantesimo (Viper Arrow, Wand, Fearsome Familiar): la scheda mostra solo il nome della fonte senza «rango». `SummonCard` ha un testo di regole proprio per Viper Arrow e Wand (il generale parla di Sostenere). Un oggetto personalizzato (`custom-…`) non è riconosciuto.

### Punto 2: Fearsome Familiar
- Fonte offerta solo se il talento è presente al livello corrente (`feat.level <= character.level`, slug o rawId `PkQo8tb0Yby1pFU0`).
- Elementali comuni (tratto `elemental`, no Weak/Elite, senza doppioni di nome) di livello ≤ **livello PG − 4**: PG L8 → fino a livello 4 (a L9 compaiono i livello 5). Durata sostenuta, 10 round, nessun rango.
- Famiglio **nascosto** mentre esiste un'evocazione con `sourceKind 'feat'` e `sourceId 'fearsome-familiar'` (`getVisiblePets`, `isFamiliarHiddenBySummon`); il Pet famiglio non viene cancellato e torna al congedo. Nella scheda dell'elementale una riga dice che il famiglio è nascosto.
- Avviso: «if you use this impulse on your familiar more than once per day, it dies as soon as it returns the second time» è in testo nel selettore e nella scheda. Non c'è blocco né conteggio dei giorni (non ho un campo dove salvarlo senza toccare `types/character.ts`, fuori area).

## File toccati
- Nuovi: `src/data/summonItemSources.ts`, `src/utils/summonSources.ts`, `src/utils/summonSources.test.ts`, `src/components/desktop/SummonSources.test.tsx`.
- Modificati: `src/utils/summonRules.ts` (solo `export` di `isBaseCommon` e `dedupeByName`), `src/components/desktop/summonPickerLogic.ts` (la scelta porta `source`: durata, tipo e consumo), `SummonPickerModal.tsx`, `SummonCard.tsx`, `src/i18n/en.ts` e `it.ts` (13 chiavi, solo inserimenti).
- **Fuori dall'elenco del brief, indicato come richiesto**: `src/components/desktop/PetsPanel.tsx` (solo l'elenco delle schede: `getVisiblePets` al posto del filtro `type !== 'summon'`, per nascondere il famiglio). Nessun CSS toccato (riuso `summon-picker-note`, `summon-card-rules`).

## Test
- `src/utils/summonSources.test.ts` (16): Viper Arrow → Viper, rango/durata/consumo; Wand → Sulfur Zombie; i tre Sigil con animali e livelli ≤ massimo del rango; id slug e oggetto custom; due sigilli = due chiavi; **PG L8 → ammessi livello 4, non 5**; livello 9 → compaiono i livello 5; talento sopra il livello non conta; rawId nei dati; famiglio nascosto con evocazione attiva e di nuovo visibile al congedo; evocazione da incantesimo non lo nasconde.
- `src/components/desktop/SummonSources.test.tsx` (9): menu Fonte solo con fonti extra; righe e contatore per Viper Arrow, Sigil Major e Fearsome Familiar L8; avvisi in italiano; PetsPanel senza «Mimì» con l'elementale, torna al congedo; scheda con nome oggetto senza rango; chiavi i18n.
- Eseguiti: i due file sopra verdi, più `summonedCreatures.test.ts`, `SummonPickerModal.test.tsx`, `SummonCard.test.tsx` (126 test verdi). `npx tsc -b` 0 errori. `npx eslint` sui file toccati: pulito.
- **Rosso preesistente, non mio**: `npx vitest run src/utils/summonRules.test.ts` (da solo), `summonerSpells.test.ts` e `magusSummoner.test.ts` falliscono in raccolta con `TypeError: cleanDescriptionForDisplay is not a function` (`classSpecializations.ts:182`, ciclo di import che dipende dal file di ingresso). Riprodotto anche rimettendo `summonRules.ts` com'era a `HEAD~1`: la causa non sta nel mio diff. Nella suite completa (altro ordine di import) di solito passa.

## Da ricontrollare nel browser (1440 e 375 px)
1. Tab Compagni → «Aggiungi evocazione»: in un PG con Viper Arrow nell'inventario (poi uno con Beastmaster's Sigil), il menu «Fonte» compare; scelta la fonte, spariscono Incantesimo e Rango, l'elenco ha 1 (3 per il sigillo) righe, la riga del sigillo mostra «armor / melee weapon / ranged weapon», la nota dell'oggetto si legge senza sbordare. Confermando la freccia, l'inventario scala di 1.
2. PG Cineticista con Fearsome Familiar (livello 8) e un famiglio: «Fonte» → Fearsome Familiar mostra «max level 4» e l'avviso del rischio; dopo «Evoca» la scheda del famiglio scompare dalla tab e compare l'elementale con la riga «famiglio nascosto»; «Congeda» lo riporta.
3. Il pulsante «Evoca…» non è stato aggiunto sulle righe dell'inventario (GearPanel è fuori area): l'entrata per gli oggetti resta il selettore della tab Pet. Se si vuole il pulsante in inventario, è un seguito (apre `SummonPickerModal` con `initialSourceKey`, già supportato).
4. Mobile: il selettore è lo stesso modale; il pannello Pet su mobile (`MobileCharacterSheet`) non usa `PetsPanel`: il famiglio nascosto va verificato lì se il pannello ha un elenco proprio (non l'ho aperto).

## Ritocchi revisione
1. **Famiglio e evocazione finita**: `isFamiliarHiddenBySummon` ora conta solo un'evocazione Fearsome Familiar con `getSummonStatus(pet) === 'active'`. A 0 PF (bandita), scaduta o non sostenuta (lapsed) il famiglio riappare senza «Congeda» («When the impulse ends, the familiar appears»). Prova: `summonSources.test.ts`, «a evocazione finita ... il famiglio riappare senza congedo» (3 casi: hp 0, `roundsRemaining` 0, `lapsed`).
2. **Traduzione**: `summonSource.note.ashPuppet` in `it.ts` usa «Disintegrare» (nome in `spells.it.json`).
3. **Interpretazione dichiarata**: il filtro di Fearsome Familiar accetta qualunque elementale comune (tratto `elemental`, senza Weak/Elite) di livello ≤ PG - 4; la regola dice «dal suo piano elementale» e non lo restringe a un piano specifico, perciò non filtriamo per elemento.

## Non verificato
Rendering reale (nessun browser, come da brief). Il conteggio degli usi giornalieri di Fearsome Familiar e dell'uso giornaliero di Sigil/Wand non è tracciato (solo testo).
