# Incantesimi distintivi dell'Evocatore

## Esito
Fatto. Branch `claude/fix-evocatore-firma` (da `origin/lavoro/migliorie-6`, bdde8fa6d).

### Punto 1 («Unlimited Signature Spells»): non è un difetto
- «Unlimited Signature Spells» è il privilegio **legacy** di Secrets of Magic (il JSON ha `remaster: false`).
- L'Evocatore remaster ha le firme normali: **Impossible Magic p. 68**, classe Evocatore, privilegio di 3° «Signature Spells»: «For each spell rank you can cast, choose one spell of that rank to be a signature spell». La tabella di avanzamento (p. 64) al 3° elenca «signature spells»; in Impossible Magic «Unlimited Signature Spells» non compare. (Pagina letta dai numeri di piè pagina del .txt, righe 4546-4562; il rinvio interno alla tabella degli slot di p. 67 conferma la numerazione.)
- `classes/summoner.json` (pf2e 8.6.1) concede «Signature Spells», non «Unlimited». L'app fa già così; nessuna modifica alla meccanica, solo un test che la fissa (L5: limite 3, la firma compare ai ranghi 2 e 3).

### Punto 2 (evocazioni di firma ai ranghi superiori): difetto vero
- Valeva per **tutti** gli incantatori spontanei, non solo l'Evocatore.
- Causa: le evocazioni non hanno `system.heightening`; il testo dice «Heightened As listed in the summon trait» (Player Core p. 360: il livello massimo della creatura dipende dal rango). La riga potenziata richiedeva quel dato. Il selettore «Evoca» invece offriva già i ranghi.

### Stesso tema, proprio dell'Evocatore
- Master Summoner («designate one of your spell slots to become two summoning slots of the same spell rank, from which you can cast only spells with the summon or incarnate trait») sull'**unico** slot di un rango: il rango spariva da righe, limite delle firme, tendina e selettore. Dal menu del modale Evocatore si può scegliere qualsiasi rango 1-9, quindi lo stato è raggiungibile.
- Legendary Summoner («you can use those slots to cast summon or incarnate spells heightened to 10th rank […] you don't count as having 10th-rank spell slots for other abilities or rules»): il selettore non offriva il 10°. Ora lo offre per **ogni** evocazione del repertorio, anche non distintiva (è il talento a concedere l'intensificazione); il 10° non conta per le firme né per la tendina.
- Il titolo del gruppo di quegli slot mostrava la chiave grezza `spells.restrictedSource.master-summoner` (pannello e stampa).

## File e comportamento
- `src/utils/spellHeightening.ts`: le evocazioni di creature (tabella `SUMMON_SPELL_RULES`) sono potenziabili a ogni rango; `getSummoningSlotRanks` e `getMaxCastRank`; il rango coperto solo da slot d'evocazione mostra le righe summon/incarnate e conta per il limite delle firme (il 10° no).
- `src/utils/summonSpellTable.ts` (nuovo, senza import): la tabella e `getSummonRuleForSpell`, spostati da `summonRules` (che li riesporta). Le guardie hanno trovato che l'import di `summonRules` da `spellHeightening` metteva nell'avvio i dizionari `it.ts`/`en.ts` (`startupClosure`, `gameDataModuleScan`).
- `src/utils/summonSources.ts`: il selettore conta i ranghi degli slot d'evocazione.
- `src/components/desktop/SpellRow.tsx`: la tendina delle versioni intensificate usa `getMaxCastRank`.
- `src/i18n/en.ts`, `it.ts`: titolo «Master Summoner» / «Evocatore Maestro» (nome del talento già in `feats.it.json`).
- Test `SpellsPanel.summonerSignature.dom.test.tsx`; fixture `EVF1-evocatore-firma-L5`, `EVF2-evocatore-maestro-L7`; `docs/MAPPA-APP.md` §2.2.
- Builder: nessuna scelta salvata viene toccata; al 2° le righe superiori spariscono, al 5° tornano (testato).

Altri lettori controllati: `SpellsPanel`, `SpellRow`, `printSpells` (stessa funzione delle righe), `summonSources` e selettore, `RestrictedSlots` / `PrintPage4`, `getEffectiveCastLevel` (nessun chiamante), `sheetTabs.hasSummonSpell` (non cambiato: l'Evocatore ha comunque la linguetta dei compagni per l'eidolon). Incantatori preparati e voci d'archetipo non usano `canSpellBeHeightened`.

## Comandi eseguiti
- 43 file di test dell'area (tutti quelli che nominano evocazioni, firme, `spellHeightening`, Master Summoner; esclusi audit e orfani): 691 verdi (prima delle ultime due correzioni: titolo del gruppo e 10° di Legendary).
- Sullo stato finale: test nuovo, `qaFixtures`, `summonSpellSources`, `summonSources`, `SummonPickerSources` verdi (qaFixtures: nessun'altra fixture cambiata).
- `npx tsc -b` e `eslint` sui file toccati (dizionari esclusi): puliti.
- Turno PC (2026-12-08), sulla base 47badd29a unita: prima corsa di test:guardie ROSSA (`startupClosure`, `gameDataModuleScan`, per l'import di `summonRules`); dopo la correzione (cdd14c6ac) **test:guardie verde** (83 + 12 + 2 file).
- **check:delegato verde** (senza `--audit`): `tsc -b` 0 errori, eslint 0, fixture QA e test dei file cambiati verdi.

## Checklist
1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in due lingue: sì (una chiave, EN e IT).
3. Niente nomi inglesi in italiano: sì (tolta una chiave grezza).
4. Slug e `_id`: n.a. (nessun rilevatore nuovo; Master Summoner si legge da `restrictedSlots`).
5. Livello: sì (2° e ritorno al 5°; L7 e L20).
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: sì (tutto derivato).
8. Desktop e mobile: stesso `SpellsPanel`; da ricontrollare nel browser.
9. Doppia applicazione: sì (firma + versione imparata: una riga sola, test esistente).
10. Report coerente col codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: sì; vale per le 15 voci di `SUMMON_SPELL_RULES`, tutte con la stessa frase del tratto summon (test su tutte); Summon Instrument escluso (test). Summon Lesser Servitor si lancia anche oltre il 4° ma la creatura non sale (il selettore ha già il tetto). Anarch e Axiom sono legacy senza tratto `summon`: potenziabili, ma non compaiono nelle righe di un rango coperto solo da slot d'evocazione.
14. Test di tutta l'area: sì (43 file).
15. Tutte le strade: sì (vedi «Altri lettori»).
16. Collisioni: sì (chiavi riga `id-rango`, invariate).

## Test visti rossi prima del fix
- `SpellsPanel.summonerSignature.dom.test.tsx` › «tutti gli incantesimi della tabella delle evocazioni sono potenziabili», «Summon Animal distintivo ai ranghi 2 e 3», «il rango 4 resta lanciabile…», «negli slot d'evocazione solo summon / incarnate», «Legendary Summoner…», «nel gruppo di rango 3…», «evocazione non distintiva…» (tendina), «Master Summoner: nel rango 4…» (solo l'asserzione del titolo).
- › «Legendary Summoner: quegli slot lanciano le evocazioni intensificate al 10° anche senza firma».
- Verdi anche prima, di proposito: «limite = ranghi lanciabili» (punto 1), Summon Instrument, preparazione di Master Summoner. Scritti dopo il fix (conferme di lettori, mai visti rossi): «Livello su e giù» nella forma finale, stampa del rango 4, Bardo e Stregone, «Lancia» ed «Evoca…» dalla riga di rango 3.

## Da ricontrollare nel browser
Larghezze 1440 e 375; importare la fixture, aprire la scheda, linguetta «Incantesimi» (aprire il gruppo di rango se è chiuso).

1. `EVF1-evocatore-firma-L5`. Il contatore con la stella dice «0/3 (3 + 0)». In «Rango incantesimo 1» spuntare la casella distintiva di Evoca Animale → «1/3 (3 + 0)»; compare Evoca Animale (con stella e «Evoca…») in «Rango incantesimo 2» e «Rango incantesimo 3». «Evoca…» sulla riga di rango 3 → selettore con Rango 3 e «Creature: 166 · livello massimo 2». Chiudere; «Lancia» sulla riga di rango 3 → l'unico slot di rango 3 si spende («0/1»).
2. `EVF2-evocatore-maestro-L7`. Contatore «0/4 (4 + 0)». Spuntare Evoca Animale e Sbarramento di Forza. In «Rango incantesimo 4» c'è solo Evoca Animale; «Lancia» è spento («Nessuno slot incantesimo disponibile»), «Evoca…» apre al Rango 4 con «Creature: 214 · livello massimo 3». Sotto, il gruppo «Evocatore Maestro - Rango incantesimo 4» ha 2 icone: cliccarne una → «1/2».
3. `EVF2-evocatore-maestro-L7` appena importata (nessuna firma). Riga di rango 1: la tendina della colonna «H» di Evoca Animale offre 2, 3, 4; quella di Sbarramento di Forza offre 2, 3.

## Non verificato
- Nessuna prova nel browser; stampa non provata a schermo.
- Il 10° di Legendary Summoner non ha un gruppo di rango nel pannello: si usa dal selettore e dal gruppo degli slot d'evocazione (com'era).

## Trovati e non corretti (preesistenti, fuori area)
1. **Oracolo e Psichico: il limite delle firme è quasi il doppio.** `getExtraSignatureSpellsFromClass` aggiunge 1 ogni 2 livelli **oltre** a 1 per rango. Sonda al 5° (3 ranghi): Oracolo 5, Psichico 5, Stregone 3. Player Core 2 (Oracolo): uno per rango. Per lo Psichico va riletto il manuale.
2. Le firme si possono spuntare prima del 3° per Stregone, Oracolo, Psichico, Evocatore (solo il Bardo è bloccato). Senza effetto pratico (al 1°-2° c'è solo il rango 1).
3. «Uno per rango» non è imposto: conta solo il totale.
4. Un incantesimo senza voce «Heightened» (non evocazione), se distintivo, non compare ai ranghi superiori, anche se la regola permette di lanciarlo da uno slot più alto (conta per il controbilanciare).
5. «Lancia» di riga non spende gli slot ristretti: si spuntano le icone.
6. Il gruppo di Master Summoner elenca per nome ogni incantesimo summon/incarnate ammesso: riga molto lunga.

## Advisor
2 consultazioni: la prima ha confermato che il punto 1 non è un difetto, ha ristretto la correzione alle evocazioni di creature e ha indicato il caso Master Summoner; la seconda ha fatto rileggere Legendary Summoner (il 10° vale anche senza firma) e aggiungere le prove su Lancia, selettore, stampa e altre classi.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: incantesimi con «Heightened» solo nel testo e senza `system.heightening` → una guardia che li elenchi (come per le evocazioni) con lista chiusa.
