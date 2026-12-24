# Revisione #738: seguiti dei mutageni (claude/fix-mutageni-seguiti, punta 5acedb8b4)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Ho rivisto in sola lettura il diff `71555552f..5acedb8b4` (11 commit, 35 file). `merge-tree` con `origin/lavoro/migliorie-6` è pulito (030088825). Non ho lanciato test. Fonti: le description di Foundry di oggetti ed effetti, e la description del talento Revivifying Mutagen.

## 1. Perché tocca i file condivisi, e che non cambino altro

Ho cercato nelle 504 voci della libreria (`lib738.json`) quali portano le regole che ora vengono lette:

- `LoseHitPoints` e `DexterityModifierCap` stanno solo nei 4 Argento Vivo e nei 4 Cuore di Drake;
- `ActiveEffectLike` sull'ingombro sta solo nei 4 Cognitivo.

Nessuna voce che c'era già cambia comportamento.

| File | Perché | Effetti su altro |
|---|---|---|
| `effectActivation.ts` | `effectHpLoss`: i PF persi si pagano una volta, quando la carta si accende (prima del controllo dei PF temporanei). Se l'interruttore del modale ha già pagato, la carta non paga di nuovo. Con Mutageno Perfetto la regola è tolta (`isDrawbackRule` → `LoseHitPoints`) | `activateEffect` si chiama anche per i doni del GM e le offerte degli alleati: anche lì chi beve l'Argento Vivo paga, ed è giusto. Le altre carte non hanno `LoseHitPoints`: la perdita vale 0 |
| `pf2e-math.ts` | `grantsWeaponSpecialization` arriva solo dagli artigli e dalle fauci del Bestiale Maggiore. In quel caso la specializzazione è `calculateWeaponSpecializationBonus` (da esperto: 2, 3 o 4), raddoppiata se c'è già quella di classe (4, 6 o 8), **al posto** di quella propria, senza sommarla | Per tutte le altre armi il ramo è `ownSpecialization`, identico a prima. Con la specializzazione superiore già di classe il risultato coincide con Foundry: il FlatModifier con lo stesso slug tiene il valore più alto |
| `sheetStats.ts` (`getAC`) | `drakeGain` conta il bonus del Cuore di Drake solo per quanto supera quelli che non si sommano: base dell'armatura (zero se la forma la sopprime), il più alto fra potenziamento e altri bonus di oggetto, la postura, Pelle Animale | Senza buff `competesWithArmor` vale 0 e `otherBuffs` resta `pool.buffs`, quindi la CA non cambia. Se il tipo item è soppresso, `acBuffs` scarta già il buff, quindi niente aggiunta |
| `equipmentRules.ts` | il limite di Destrezza legge anche gli effetti accesi; l'ingombro accetta `subtract` | Nessun talento o class feature ha `subtract` sui percorsi dell'ingombro (grep vuoto) |
| `effectInstances.ts` | `EFFECT_RULE_KEYS` + `LoseHitPoints` e `DexterityModifierCap`; `isBulkLimitRule` | Vedi la ricerca sopra |
| `effectDescribe.ts` | ripiego `situational.selector.*` per i selettori senza etichetta | Cambia solo dove prima si mostrava lo slug grezzo |
| `ruleFields.known.ts` | hideIfDisabled +1, relabel +1 (regole della specializzazione del Bestiale Maggiore), img +8 (2 Colpi × 4), AdjustDegreeOfSuccess.type +4 (Cognitivo) | I conti tornano con le 16 voci |
| `ruleCoverage.json` | le due regole upgrade e multiply del Bestiale Maggiore come «calcolate nel codice» | La riga di Desperate Swing perde uno spazio: il contenuto è lo stesso |
| `loader.fidelity` | 12 voci in `INTENTIONALLY_IGNORED` (Strike, ItemAlteration, GrantItem), tutte lette dal codice dedicato | — |

Il predicato `{ not: 'skill:X:rank:1' }` del Cognitivo significa «non addestrato» (`activeRules.ts:1267`: rank ≥ N). Il bonus è un buff di competenza, quindi `calculateSkills` prende il più alto con la competenza propria e non lo somma.

## 2. I mutageni contro la description

| Mutageno | Gradi (livello) | Bonus | Svantaggio | Durata |
|---|---|---|---|---|
| Cognitivo | 1/3/11/17 → +1/+2/+3/+4 di oggetto ad Arcana, Artigianato, Conoscenza, Occultismo, Società e Rievocare Conoscenze; il fallimento critico a Rievocare diventa fallimento ✓. Superiore: addestrato in un'abilità di Intelligenza; Maggiore: in un'abilità qualsiasi (aggiunte dall'errata) ✓ | ✓ | −2 ai Colpi, Atletica e Acrobazia; ingombro −2, massimo −4. Nel Maggiore Foundry scrive due volte `encumberedAfterAddend`: l'errata trasforma il 4 in `maxAddend` ✓ | 1 min / 10 min / 1 h / 1 h ✓ |
| Argento Vivo | +1/+2/+3/+4 di oggetto ad Acrobazia, Furtività, Latrocinio, Riflessi e attacchi basati su Destrezza; Velocità +5/+10/+15/+20 ft di stato ✓ | ✓ | danni pari al doppio del livello (prima i PF temporanei, come nel modale), −2 a Tempra ✓ | ✓ |
| Bestiale | +1/+2/+3/+4 ad Atletica e attacchi senz'armi; artiglio 1d4, 2d6, 3d8, 4d8 (agile) e fauci 1d6, 2d8, 3d10, 4d10 ✓. Maggiore: specializzazione, o superiore se c'è già ✓ | ✓ | −2 a Riflessi, Acrobazia e Furtività ✓ | ✓ |
| Cuore di Drake | CA +4/+5/+6/+7 di oggetto, Destrezza al massimo +2, Percezione +1/+2/+3/+4 ✓. Ultima Ondata: nel JSON è 1 azione, «You Stride twice… duration ends», e il pulsante chiude la carta ✓ | ✓ | −1 a Volontà, Riflessi e Rievocare Conoscenze ✓ | «fino a quando usi Ultima Ondata»: col pulsante ✓ |

**Mutageno Rivitalizzante:** la descrizione italiana nuova coincide con il JSON (Requisiti; 1d6 PF ogni 2 livelli; la durata finisce subito).

## 3. Nomi italiani

**Nessun nome di gioco nuovo**:

- i quattro mutageni esistono già in `equipment.it.json`: «Mutageno Cognitivo», «Mutageno di Argento Vivo», «Mutageno Bestiale», «Mutageno Cuore di Drake», con i gradi Inferiore, Moderato, Superiore, Maggiore;
- «Ultima Ondata» è già in `actions.it.json:184`;
- la correzione «Argentovivo» → «Argento Vivo» nelle due note del modale allinea al nome del catalogo.

Per l'elenco dell'utente restano le 5 stringhe d'interfaccia nuove (frasi, non nomi). Sono coerenti col glossario (Muoversi, PF, CA):

1. «Destrezza alla CA: al massimo +{value}»
2. «Hai perso {value} PF: non si recuperano finché dura»
3. «Tiri per colpire basati su Destrezza»
4. «Abilità in cui diventi addestrato»
5. «Ultima Ondata (1 azione): ti muovi due volte, il mutageno finisce»

## Note (non rilievi)

- **Conoscenza non tra le scelte.** Nel Cognitivo Superiore la scelta non offre Conoscenza, che la description elenca. È una scelta dichiarata nel codice, perché le Conoscenze sono del giocatore: accettabile.
- **Chiavi e CSS rimasti.**
  - `alchemist.endMutagenEarly` non è più letta da nessuno.
  - `alchemist.itemBonus` e `.mutagen-feat` restano solo nei test: `useLanguage.names.test.ts:159` ne verifica la presenza, il test della linguetta l'assenza.

  Si possono togliere in un giro di pulizia.
- **PF non recuperabili.** Che i PF persi con l'Argento Vivo non si recuperino lo dice solo la carta, come già faceva il modale.
- **Preesistenti segnalati da W, da assegnare:**
  - `getAC` somma gli altri bonus di oggetto alla CA presi dagli effetti col bonus dell'armatura;
  - il dono del GM non dà i PF temporanei del Mutagenista;
  - Mutant Innervation non funziona col Cognitivo;
  - mancano i gradi di Colosso, Sanguigno, Sereno, Teatrale ed Energetico.

## Non verificato

- **Controlli:** test, guardie e build non li ho lanciati.
- **Audit:** `docs/audit/alchemist.md` (output dello script) non l'ho letto riga per riga; ho visto solo le due note cambiate in `overrides/alchemist.json`.
- **Browser:** le 6 ricette restano al QA.
