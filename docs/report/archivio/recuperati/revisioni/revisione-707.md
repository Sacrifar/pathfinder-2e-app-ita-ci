## Ricontrollo di 7ba806012 (Scudo Guardiano e unione con la base cd7aa28f4, che contiene la #706): 0 alte, 0 medie, 0 basse. Approvabile.

### M1, risolto: un solo meccanismo, quello della #706
- In `src` non restano `cantripRank`, `cantripRanks`, `heightenFixedCantrip` né `fixedCantripRank`. Le uniche occorrenze del nome sono variabili locali che non c'entrano, in `SpellsPanel.tsx` e `foundryCreatureToGMMonster.ts`.
- I trucchetti a rango scritto sono `rank: N`. Valori invariati:
  - Searing Blade 7 e 9, Black Sovereign 8, Bullhorn 1, Lion's Pelt 1, Life-Saver Mail 5 e 9;
  - gli inni della Spada Canora a 1 e 2, in `checkedByHand` con il motivo «no rank stated… lowest rank».
- Il rango lo mostra e lo tira `getFixedRankSpell` (InnateSpellsTab: `ownRank`) e lo legge `getSpellDamageRank` (`fixedRank`). Il test della spada è riscritto su questo: Accensione al 7° fa 8d4 anche a L20.
- **Frequenze:** `ItemFrequency` ha `'minute'` e `'recharge'`, e `isShortFrequency` le comprende tutte e due. L'etichetta della riga, le chiavi EN e IT e `periodOf` della stampa hanno tutte e due.
- **Le voci tolte da `noRankInText`** (Arboreal's Revenge, Castrovel's Beacon, Heavenly Rolling Flames) hanno il rango scritto nel testo, quindi il censimento le controlla: «Haste as a 3rd-rank occult spell», e le altre due con il «from» (sotto).

### B1, risolto: Scudo Guardiano
- Registrato: Spiritual Guardian di 5° rango, una volta al giorno, `noRolls`, quindi la riga non ha danni e «Lancia» non apre i dadi.
- La nota riassume il testo: scudo, +2 di circostanza, Sostenere, reazione che riduce di altri 20.
- Rango 5: il testo non lo scrive (`noRankInText`). Il 5° è il minimo dell'incantesimo, coerente con i «10 that's redirected» del testo.

### Il lettore del censimento con «from the …»
La regex nuova (`activationText.ts`) accetta `from` seguito da 1-40 caratteri, purché senza punto, virgola o punto e virgola, tra il nome e «as/at/heightened to». Il nome deve stare subito prima del «from».

**Scansione di tutte le description di `src/data/pf2e/equipment`** (script nello scratchpad). Le frasi con «from … as/at Nth-rank» sono 6:

| oggetto | testo | rango registrato |
| --- | --- | --- |
| Arboreal's Revenge | «Oaken Resilience from the blunderbuss as a 2nd-rank» | 2 |
| Blade of the Black Sovereign | «Electric Arc cantrip from the sword as an 8th-rank» | 8 |
| Castrovel's Beacon | «Vibrant Pattern from Castrovel's Beacon as a 6th-rank» | 6 |
| Searing Blade | «Ignition cantrip from the sword as a 7th-rank» | 7 |
| Searing Blade (Greater) | «… as a 9th-rank» | 9 |
| Viridian Crown | «one of the following spells from the crown at 10th-rank: Cleanse Affliction…» | la regex non la legge: il nome dell'incantesimo viene dopo |

- Nessun rango letto è sbagliato.
- Il test nuovo verifica anche che il «from» non vada oltre la fine della frase.

**Le due voci tolte da `checkedByHand` ora sono coperte davvero:**
- **Gravedigger's Call:** «You cast Rouse Skeletons as a 5th-rank occult spell». Lo legge già la regex di prima, ed è il rango registrato, 5. Anche la riga di fabbricazione «(5th rank)» dà 5.
- **Shard of the Third Seal → Vitality Lash (#706):** «the effects of a Vitality Lash cantrip, heightened to 3rd rank». Lo legge la regex nuova (`name + cantrip + , heightened to 3rd rank`), ed è il rango registrato, 3.

### Unione dei 9 file (`--remerge-diff` di 7ba806012): non si perde nulla della #706
- **`spellGrantingItems.ts`:** restano `moreRows`, `summonElements` e `rune` della #706, accanto a `inUse`, `pair`, `focusRankSpellIds`, `spellCauses` e `noRollSpellIds` della #707.
- **`itemGrantedSpellList.ts`:**
  - il ciclo è quello della #706 (`moreRows`, il rango per riga, il doppione per rango ed elemento);
  - dentro ci sono la causa del campione, il rango di focalizzazione (`max(rank, metà livello)`) e `noRolls`;
  - `castRank` (focalizzazione, poi metà livello, poi rango) prende il posto di `half ?? rank`, anche nel controllo dei doppioni.
- **`InnateSpellsTab.tsx`:** il ramo della #706 (`useKey`, `getFixedRankSpell`) più `noRolls` e l'etichetta `minute`.
- **`spellHeightening.ts`, `spellRollModifiers.ts`:** solo `getFixedRankSpell` e `fixedRank`.
- **`printSpellPage.ts`, `en.ts`, `it.ts`:** tutte e due le frequenze.
- **MAPPA:** la riga della #706 più i campi della #707, senza `cantripRanks`.

---

# Revisione #707: sessione GM e oggetti con incantesimi, lotto 4 (claude/fix-oggetti-armi, punta de02a0ae5)

- **Base:** `lavoro/migliorie-6`, ultima unione d0b4d1654, che contiene #702, #703, #704 e #705.
- **Come:** revisione in sola lettura (diff, `merge-tree` con la #706, description JSON, Treasure Vault). Nessun test lanciato.

## Esito: 0 alte, 1 media, 1 bassa

### M1 (media): due modi di fare un trucchetto al rango scritto, e la guardia non controlla quello della #707
- **#706** (approvata, non ancora nella base) mette il rango nella riga:
  - `rank: N` sulla cast, con `getFixedRankSpell` e `fixedRank` letto da `getSpellDamageRank`;
  - la guardia (`activationText.ts`) pretende che `rank` sia il rango letto, oppure 0.
- **#707** tiene `rank: 0` e aggiunge un campo a parte:
  - `cantripRank` (`ItemSpellChoice.cantripRanks`, `ItemGrantedSpellEntry.cantripRank`), con `heightenFixedCantrip` e `fixedCantripRank`;
  - la funzione nuova fa la stessa cosa di `getFixedRankSpell`: legge i dati di intensificazione partendo dal rango 1.
- **La guardia della #707 non legge `cantripRank`.** Il controllo dei trucchetti nella base vuole solo `rank === 0`, e qui `rank` è sempre 0, quindi un `cantripRank` sbagliato passerebbe.
  - Oggi i valori sono giusti, li ho letti tutti: Searing Blade 7 e 9 («as a 7th/9th-rank arcane spell»), Blade of the Black Sovereign 8, General's Word Bullhorn 1, Lion's Pelt Message 1, Life-Saver Mail Shield 5 («a 5th-rank Shield spell»).
  - Singing Sword: Courageous Anthem 1 e Rallying Anthem 2 non sono scritti. Sono i ranghi minimi dei due trucchetti di composizione (nei dati: 1 e 2). Va bene, perché il rango non segue il livello del personaggio (Rallying Anthem a livello 20 darebbe resistenza 5 da un oggetto di 5° livello).
- **Quando entra la #706** (`merge-tree`: conflitti in `spellGrantingItems.ts`, `itemGrantedSpellList.ts`, `InnateSpellsTab.tsx`, `printSpellPage.ts`, i18n e MAPPA):
  - va tenuto un solo meccanismo, quello della #706: `rank: N` sulle cast, via `cantripRank`, `cantripRanks`, `heightenFixedCantrip` e `fixedCantripRank`;
  - i due inni del Singing Sword vanno in `checkedByHand`, con il motivo «rango minimo: il testo non lo scrive»;
  - con la regola della #706 una riga a `rank: 0` con un rango letto diventa rossa (Searing Blade, Black Sovereign, Life-Saver, Lion's Pelt, General's Word), quindi l'unione non può passare senza questa correzione;
  - si arriva a una regola sola per tutti i lotti.
- **Stessa cosa, da allineare insieme:**
  - le voci di `checkedByHand` con «as a Nth-rank» (Aerekostes, Gravedigger's Call, Spark Dancer) il lettore della #706 le legge da solo, quindi la guardia chiederà di toglierle;
  - `noRankInText` contiene «Heavenly Rolling Flames → Haste», ma il testo dice «You cast Haste as a 3rd-rank occult spell»: il rango è scritto. Il valore (3) è giusto, la frase del report («il testo non lo dichiara») no. Con il lettore della #706 la lista chiusa la farà togliere.
- **Frequenze nuove:** `'minute'` (#707) e `'recharge'` (#706) estendono tutte e due `ItemFrequency` e `isShortFrequency`. Nell'unione vanno tenute entrambe, anche nelle etichette di `InnateSpellsTab` e in `periodOf` della stampa.
- **Altre due strade parallele, da segnalare ma non da correggere:** `inUse`/`isItemInUse` (#707) e il controllo dell'arma impugnata delle rune in `getEtchedRuneEntries` (#706). Fanno lo stesso controllo; dopo l'unione le rune possono usare `isItemInUse`, purché le fasce restino come caso a parte.

### B1 (bassa): Guardian Shield escluso, ma è un'attivazione «con gli effetti di» un incantesimo
- **Il testo:** «You conjure a Medium guardian with the effects of the Spiritual Guardian spell, but it carries a shield instead of weapons and can't attack», una volta al giorno, attivato da chi lo imbraccia. Il guardiano intercetta i danni (10, poi 20 in più con la reazione).
- **Il criterio dei lotti** (decisione 1 della #706): registrato se chi lo porta lo attiva e riceve l'effetto, come Otre Consacrato e Dadi di Jabali. Escluso solo se passivo, maledizione, semplice richiamo di regole, o se a lanciare è un altro.
  - Qui ci sono le statistiche del guardiano di Spiritual Guardian, quindi non è come il Cubo di Forza, che prende solo CA, PF e Durezza di un muro.
- **Proposta:** una riga Spiritual Guardian di rango 5 (rango non scritto, quindi il minimo; l'oggetto è di 11° livello), giornaliera, dallo scudo imbracciato. Nota: «porta uno scudo e non attacca: Alzare lo Scudo dà +2 di circostanza alla CA dell'alleato adiacente; con la reazione riduce altri 20 danni, poi si congeda».
  - L'alternativa è tenere l'esclusione con un motivo diverso da «non è un lancio», che il testo smentisce.

## 1. Sessione GM ed `endedTurnKey`: le correzioni della #702 e della #703 reggono
- **Cosa cambia:** l'unico segno di azzeramento è ora `isEncounterEndTransition`, cioè `initiativeClearedAt` cambiato. L'unico che lo scrive è «Svuota iniziativa» (`gmSession.ts`, insieme a `currentTurn: ''` e `round: 1`); creare la sessione non conta, perché la prima istantanea fa solo da base.
- **GM che toglie il giocatore di turno** (`sessionAfterMemberRemoval`, `currentTurn: ''` senza `initiativeClearedAt`): prima, al round 1, tutti leggevano un azzeramento, con Sempre Pronto restituito e scadenze a un round chiuse. Adesso non succede. Il test lo prova anche in una sessione mai svuotata.
- **#702, iniziativa azzerata nel proprio turno:** `endedTurnKey` restituisce null (`isEncounterEndTransition`), quindi niente fine turno in più. L'hook fa prima `applyEncounterEndEffects` (fine della Furia e reset), con la scheda azzerata passata avanti.
- **#703:** `applyEncounterEndEffects` chiama `applyCombatResetEffects`, che contiene le tre scadenze a un round e `clearRageTempHpLock`. Quindi a ogni «Svuota iniziativa» le scadenze a un round valgono ancora.
  - L'unico caso che le perdeva era l'azzeramento senza `initiativeClearedAt`, cioè il giocatore tolto al round 1. Non era un azzeramento, quindi è giusto così.
- **`endedTurnKey`, condizione in più** (`next.currentTurn === '' && next.round === 1` restituisce null): copre il giocatore tolto al round 1, perché nessuno ha preso il turno.
  - Una fine turno vera, al round 1, passa sempre a un altro combattente o al round 2, mai a un turno vuoto; quindi non si perde niente.
  - I segni dei turni si azzerano solo con «Svuota iniziativa». Un giocatore tolto e poi riaggiunto nello stesso round non rifà l'inizio turno: è giusto.
- **Asimmetria, non un rilievo:** dal round 2 in poi, togliere il giocatore di turno (`currentTurn: ''` con il round invariato) conta ancora come la sua fine turno. È il comportamento di prima, ed è difendibile, perché il suo turno è finito.

## 2. Lotto 4
### I 4 esclusi
- **Crimson Brand, giusto:** cambia solo l'area di Invoke the Crimson Oath lanciato da chi la impugna.
- **Skeletal Claw, giusto:** l'innesco è un incantesimo di evocazione lanciato da te; la tekko-kagi dà solo PF temporanei all'evocato.
- **Infiltrator's Accessory, giusto:** è il bastone stesso a prendere Disguise Magic.
- **Guardian Shield:** vedi B1.
- Pistol of Wonder (`otherCasts`, tabella d%) e Golden Blade of Mzali (`notRows`) restano invariati.

### Campione (description lette): corretto
- **Aerekostes:** «casts one of the following as a 3rd-rank spell», con i 3 Punti Mitici dell'arma, che diventano tre lanci al giorno in comune. La decisione è accettabile: la riserva è dell'arma e si ricarica tra le sessioni; il riposo della scheda è il ciclo più vicino.
- **Heavenly Rolling Flames:** «can be Activated only if you wield two of them» e «counts against the frequency for both», quindi `pair` con una riga sola. Haste di 3° rango, una volta al giorno, solo su di sé.
- **Spark Dancer:** Fireball o Lightning Bolt di 7° rango, CD 30, un uso in comune.
- **Leydroth Spellbreaker:** contro-modificatore +25, oggetto di 17° livello, quindi rango di controbilanciamento 9 (metà del livello per eccesso). Dispel Magic 9 è giusto.
- **Blessed Reformer:**
  - Protection, «once per hour»;
  - Calm «at the same rank as your champion focus spells», solo con la causa della redenzione: `focusRank` = max(2, metà del livello per eccesso), `cause: 'redemption'`.
- **Medusa's Scream:** «a DC 30 Petrify»: rango non scritto, quindi 6, il minimo.
- **Tideplate:** Water Walk «once per hour».
- **Kizidhar's Shield:** una sola attivazione al giorno con Wall of Thorns e Heal di 4° rango («cast at 4th rank by the shield»). Uso in comune `secure-site`: giusto.
- **Singing Sword:** gli inni «once per minute» (frequenza nuova `minute`), Counter Performance una volta all'ora.
- **Cuori, passivi:**
  - Spiny Lodestone: +1, +1, +2 ad Atletica e resistenza 2, 5, 10 ai danni non letali, come nelle tre description;
  - Beastmaster's Sigil: +1, +1, +2. I dadi del sanguinamento a distanza sono 1d6, 2d6, 3d6 (Treasure Vault p. 124: «the bleed damage is 2d6», «3d6»), quindi l'errata è giusta e anche il test riscritto.
- **Sigillo a distanza:** resta all'effetto di libreria con l'interruttore, senza doppione della nota sul critico. È coerente con la regola del pannello situazionale.

### Altro
- **Nomi italiani nuovi delle attivazioni:** sono 31 (Sparare Fuoco, Affondo Folgorante…). U li dichiara «da approvare». Non sono termini di gioco ma nomi propri di attivazioni, quindi vanno nell'elenco per l'utente.
- **Fuori lista, da U:**
  - `SessionPanel.tsx` perde `turnEndTicks` quando il GM toglie il combattente di turno;
  - le note degli oggetti in Innati si vedono solo passando il mouse, quindi non si leggono sul telefono.
