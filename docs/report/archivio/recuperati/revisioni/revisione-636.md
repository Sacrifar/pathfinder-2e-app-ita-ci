# Revisione PR #636: incantesimi distintivi dell'Evocatore e ranghi superiori

Branch `origin/claude/fix-evocatore-firma` (head `26b43ce3d`), base `origin/lavoro/migliorie-6`. Ho solo letto codice, dati e manuali: nessun test.

**Esito: 0 alte, 0 medie, 0 basse.**

## Punto 1: la citazione di Impossible Magic p. 68 è giusta

- In `PF 2e - Impossible Magic.txt` il privilegio «Signature Spells» (3°) sta alle righe 4546-4562. Il testo dice: «For each spell rank you can cast, choose one spell of that rank to be a signature spell».
- Il numero di piè pagina «67» è alla riga 4534 e «68» alla riga 4602. Il blocco cade quindi a **p. 68**.
- In Impossible Magic «Unlimited Signature Spells» non compare: è il privilegio pre-Remaster di Secrets of Magic.
- Conclusione: un incantesimo distintivo per rango è la regola giusta. L'app la applica già, e il test la fissa a L5 (limite 3).

## Punto 2 e privilegi collegati: il codice rispetta le regole

### Evocazioni potenziabili
- `spellHeightening.ts:29-34`: le 15 evocazioni di `SUMMON_SPELL_RULES` ricevono un potenziamento a intervallo 1. Nei dati non hanno `system.heightening`; il testo rimanda al tratto summon, secondo cui il livello della creatura cresce col rango (Player Core p. 360).
- Chi legge questo potenziamento:
  - `getAvailableHeightenedLevels`: tetto al rango dello slot;
  - `canSpellBeHeightened`, usato da `SpellRow` e dalle righe potenziate degli spontanei;
  - `getEffectiveCastLevel`, che non ha chiamanti.
- Nessun calcolo dei danni dipende da questo potenziamento: le evocazioni non hanno danni nel dato, come Force Barrage, che ha già una voce simile.

### Master Summoner (Impossible Magic p. 81, riga 5500 del txt)
- Testo: «designate one of your spell slots to become two summoning slots of the same spell rank … only spells with the summon or incarnate trait».
- `applyMasterSummoner` (`summonerSpells.ts:83-101`) toglie uno slot del rango e aggiunge due slot ristretti di quel rango.
- Prima, se lo slot tolto era l'unico del rango, il rango spariva. Ora `getSummoningSlotRanks` lo fa contare:
  - nelle righe, ma solo per gli incantesimi summon o incarnate (`fitsSummoningSlot`);
  - nella tendina, con `getMaxCastRank`;
  - nel selettore «Evoca» (`summonSources.ts`).

### Legendary Summoner (p. 85, riga 5829 del txt)
- Testo: «When you sacrifice a 9th-rank spell slot … cast summon or incarnate spells heightened to 10th rank … you don't count as having 10th-rank spell slots for other abilities or rules».
- `applyMasterSummoner` mette questi slot al rango 10 solo con rango 9, livello 20 e il talento. Corrisponde al testo.
- Il 10° rango è escluso, come dice «don't count as having», da:
  - il limite delle firme (`getAvailableSpellRanks`);
  - la tendina (`getMaxCastRank`, che filtra `< 10`).
- Il selettore offre il 10° per ogni evocazione del repertorio (`summonSources.ts:297`). È corretto, perché il talento intensifica a prescindere dalle firme.

### Il rango coperto solo da slot d'evocazione conta per il limite delle firme
- «For each spell rank you can cast»: a quel rango si lanciano davvero incantesimi (le evocazioni), quindi contarlo è una lettura difendibile.
- Va controllato nel browser con la fixture EVF2 (contatore «0/4»).

### Righe potenziate degli spontanei
`getSpontaneousHeightenedSpells` mostra un'evocazione a un rango che ha solo slot d'evocazione nei due casi previsti dalle regole degli spontanei:
- l'evocazione è distintiva;
- è stata imparata a quel rango.

Non la mostra invece se è solo nota al rango base: è corretto.

### Titolo del gruppo
- La chiave `spells.restrictedSource.master-summoner` c'è in entrambe le lingue: «Master Summoner» ed «Evocatore Maestro».
- «Evocatore Maestro» è il nome del talento già presente in `feats.it.json`. Non è un nome nuovo.

### Modalità builder
I nuovi valori sono tutti calcolati e nessuna scelta salvata viene toccata. Il test copre il passaggio al livello 2 e il ritorno al 5.

## Trovati dal delegato, fuori ambito: da assegnare

Il report del delegato, sezione «Trovati e non corretti», segnala sei punti preesistenti. Il più serio è il n. 1:
- **Limite delle firme quasi doppio per Oracolo e Psichico.** `getExtraSignatureSpellsFromClass` aggiunge 1 ogni 2 livelli in più rispetto a 1 per rango.

Non l'ho verificato sui manuali; va assegnato a un delegato con quella verifica. I punti 2-6 sono minori: per esempio, «Lancia» non spende gli slot ristretti, e il gruppo di Master Summoner ha una riga lunghissima.

## Da ricontrollare nel browser

Valgono le 3 righe del report del delegato (EVF1 ed EVF2, a 1440 e a 375). In più:

1. **EVF2 a 375, IT.** Il titolo «Evocatore Maestro - Rango incantesimo 4» e l'elenco degli incantesimi ammessi stanno dentro il riquadro, senza scorrimento orizzontale.
2. **EVF2 in inglese.** Il titolo del gruppo è «Master Summoner - Spell Rank 4».

## Comandi

Solo lettura: `gh pr view`, `git diff`, `git show`, `git grep`, più grep e lettura parziale di Impossible Magic.
