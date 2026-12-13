# Fonte divina: l'incantesimo si lancia dal gruppo degli slot

## Esito
Fatto. Branch `claude/fonte-divina-lancio` (base `origin/lavoro/migliorie-6`, 41523caa8), PR in bozza https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/632. Commit principali: `a7fb7f9af` (correzione), `03d7e9210` (slug senza apostrofo e prove).

**Causa:** `spells/RestrictedSlots.tsx` disegnava solo icone e testo. Nessuna riga di incantesimo: il clic sull'icona spendeva lo slot senza aprire il tiro.

**Regola (Player Core 1, p. 111, «Divine Font»):** 4 slot in più al rango più alto degli slot da chierico (5 al 5°, 6 al 15°), nei quali si preparano solo *heal* (Fonte di Guarigione) o *harm* (Fonte di Danno). Conteggio e riposo non sono cambiati.

## File e comportamento
- `spells/RestrictedSlots.tsx`: sotto il testo di ogni gruppo c'è la riga di ogni incantesimo ammesso, al rango dello slot (stessa riga delle altre: dettaglio, azioni 1/2/3, finestra dei dadi, d10 di Healing/Harming Hands).
- `SpellRow.tsx` (`restrictedIndex`): «Lancia» spende lo slot ristretto (non uno slot normale), si disattiva a slot finiti; niente «Rimuovi», firma o potenziamenti.
- `utils/restrictedSlotSpells.ts` (nuovo): quali incantesimi hanno una riga. Per Master Summoner e Conscious Spell Specialization solo quelli del repertorio (`allowed` di Master Summoner è l'elenco di tutte le evocazioni del gioco).
- `utils/spellsPanelState.ts`: `castRestrictedSlotOf` (spellshape consumato sapendo quale incantesimo e a che rango). Il clic sulle icone fa come prima.
- `utils/summonSources.ts`: gli slot ristretti liberi sono fonti di evocazione («Evoca…» sulle righe di Conjurer of Corpses, Primal Evolution, Master Summoner e nel selettore).
- `utils/restrictedSpellLabel.ts`: l'intestazione mostrava lo slug grezzo per `raise-dead`, `bane`, `bless` (Battle Creed) e gli incantesimi dello Psichico; ora il nome (anche in italiano).
- Slug senza apostrofo (`slugifySpellName` dello Psichico li toglie, l'indice del pannello li trasforma in trattino): riga ed etichetta passano anche da `getSpellBySlug`.
- `docs/MAPPA-APP.md`: riga sugli slot ristretti.
- Fixture nuova `scripts/qa/fixtures/FD1-chierico-fonte-danno-L5.json`.

Chi usa `RestrictedSlots`: solo `SpellsPanel` (scheda di classe, desktop e telefono). Le fonti di slot ristretti sono nove: Fonte divina, Conjurer of Corpses, Unholy Resurrection, Conscious Spell Specialization, Divine Evolution, Primal Evolution, Gifted Power, Master Summoner, Spell Mastery.

Nessuna stringa nuova (riusate quelle delle righe), nessun CSS.

Altri lettori controllati: `printSpellPage` / `PrintPage4` (leggono solo le etichette), `summonSources`, `RestModal` / `dormantSlots` (conteggi invariati), `audit/visibleSheet` e `sweep` (campi invariati).

## Scelte
- Il tiro si apre dall'icona delle azioni della riga nuova (come nelle altre righe) e non spende nulla; lo slot si spende una volta sola, con «Lancia». Le icone degli slot in alto restano il contatore a mano (spendi / ripristina) e non aprono il tiro: servono anche a ripristinare e, con la Fonte versatile, non saprebbero quale dei due incantesimi tirare.
- Le azioni 1/2/3 della riga della Fonte sono condivise con le righe preparate dello stesso incantesimo (come già succede tra due slot preparati).
- Builder-mode: le righe sono derivate a ogni disegno, non si salva nulla; livello giù e su mantiene gli slot usati (test).
- Aspettativa cambiata in `SpellsPanel.castigation.dom.test.tsx`: i selettori della Castigazione Divina sono 3 (uno in più sulla riga della Fonte) e le righe di Harm in spirito 2.

## Comandi eseguiti (con risultato)
- Test dell'area (pannello incantesimi, evocazioni, slot, stampa, spellshape, personaggi di riferimento): 34 file / 603 test (2 rossi di Castigazione, aggiornati come sopra e poi verdi) e 38 file / 1447 test verdi.
- Dopo le ultime prove: `restrictedSlotSpells` (personaggi veri), `restrictedSpellLabel`, righe DOM, stampa ed evocazioni: 14 file / 315 test verdi; `qaFixtures` e `spellshapeCasts` verdi.
- `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.
- test:guardie: verde in 610 s (82 + 12 + 2 file).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): VERDE. Un avviso: `style={{ margin }}` in `RestrictedSlots.tsx`, riga che c'era già (rientrata di un livello).

## Checklist
1. Test rosso prima del fix: sì, 14 su 14 visti rossi.
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova; riga provata in italiano.
3. Nomi inglesi nell'interfaccia italiana: sì, corretti anche gli slug grezzi nell'intestazione.
4. Slug e `_id`: sì, `allowed` con slug e con `_id` Foundry.
5. Livello: sì, 1°, 5°, 9° → 3° → 9°.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, nulla di nuovo salvato.
8. Desktop e mobile: stesso `SpellsPanel`; telefono da ricontrollare nel browser.
9. Doppia applicazione: sì, d10 di Healing Hands idempotente (stesso passo delle righe preparate).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: consultato.
13. Estensione ad altri oggetti: sì, tabella sotto.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: riga, dettaglio, finestra dei dadi, selettore evocazioni, stampa (etichette).
16. Collisioni e doppioni: chiavi React per gruppo e incantesimo; azioni condivise (voluto).

| Fonte | `description` | Righe | Test |
|---|---|---|---|
| Fonte divina | «You can prepare only heal / harm spells in these slots» (PC p. 111) | Guarigione / Danno | primo blocco |
| Divine Evolution | «only to cast your choice of Heal or Harm… even if they aren't in your spell repertoire» | entrambe | Stregone |
| Primal Evolution | «only to cast Summon Animal or Summon Plant or Fungus» | entrambe | Primal |
| Gifted Power | «only to cast one of your mystery's granted spells, heightened to this rank» | quelle del mistero fino al rango | Gifted Power |
| Master Summoner | «you can cast only spells with the summon or incarnate trait» (Evocatore: tutto il repertorio è di firma) | evocazioni del repertorio | Master Summoner |
| Conscious Spell Specialization | «only a spell granted by your conscious mind» | della mente, nel repertorio, di quel rango o di firma | Conscious |
| Conjurer of Corpses | «You can prepare only the summon undead spell» | Evoca non morto | Conjurer |
| Unholy Resurrection | «You can prepare only the raise dead spell» | Raise Dead | Unholy |
| Spell Mastery | «you gain an extra spell slot for each spell» | l'incantesimo scelto | Spell Mastery |

## Test visti rossi prima del fix
- `SpellsPanel.restrictedRows.dom.test.tsx` › tutti i 14 test della prima stesura (nessuna riga nel gruppo).
- `restrictedSlotSpells.test.ts` › «uno slug senza apostrofo…» (rosso prima del passaggio da `getSpellBySlug`).
- Nati insieme al codice, mai rossi per il difetto: «Conscious Spell Specialization» e «Conjurer of Corpses» (DOM), «Psichico» e «Oracolo» di `restrictedSlotSpells.test.ts`, il caso slug → nome di `restrictedSpellLabel.test.ts`, la riga «Cast dalla Fonte» di `spellshapeCasts`.

## Da ricontrollare nel browser
Lingua italiana, 1440 e 375. Scheda → Incantesimi → linguetta della classe → in fondo, sotto i ranghi.

1. `FD1-chierico-fonte-danno-L5`: «Fonte divina - Rango incantesimo 3», 5/5, riga «Danno» con «3d8 vuoto». Icona delle azioni → finestra «Danno (Rango 3)», 3d8 vuoto, CD 18. Scegliere 2 azioni nella riga → «(+24 guarigione)», e nella finestra la cura è 3d8+24. «Lancia» → 4/5; gli slot di rango 1-3 restano 3/3, 3/3, 2/2. Dopo 5 lanci «Lancia» è disattivato; Riposa → 5/5.
2. `G-chierico-L5`: riga «Guarigione», 3d8 vitalità; 2 azioni: +24; nome → dettaglio dell'incantesimo di rango 3.
3. `GC1-chierico-promemoria-guarigione-L16`: «Guarigione», rango 8, 6/6, 8d8 vitalità; 2 azioni: +64.
4. `Q13-chierico-fonte-divina-L12`: due righe, «Guarigione» (6d10, +48 a 2 azioni) e «Danno» (6d8), un solo conteggio 5/5: un lancio da ciascuna → 3/5.
5. `Q10-mago-maestria-evocazioni-L20`: tre gruppi «Maestria negli Incantesimi»: Palla di Fuoco (rango 3, 6d6 fuoco), Passi Dimensionali (rango 4), Fulmine a Catena (rango 6, 8d12 elettricità); «Lancia» porta il gruppo a 0/1 senza toccare gli slot normali.
6. A 375 px (fixture 1): la riga si vede come le altre righe di incantesimo, «Lancia» toccabile, niente scorrimento orizzontale.

## Non verificato
- Browser (non richiesto dal brief).
- Nessuna fixture per Divine/Primal Evolution, Master Summoner, Conscious Spell Specialization, Conjurer of Corpses, Unholy Resurrection. Psichico (tutte le menti) e Oracolo (mistero delle Fiamme) sono provati su personaggi costruiti dal ricalcolo; Divine/Primal Evolution, Master Summoner, Conjurer of Corpses e Unholy Resurrection solo su slot scritti a mano nei test DOM.
- `Q21c-oracolo-potere-dotato-L6` non ha un mistero: `allowed` è vuoto, quindi nessuna riga (e l'intestazione resta senza nomi, come prima).

## Advisor
Due consultazioni.
1. Prima del codice: riga riusata (`SpellRow` con modalità ristretta, perché la copia potenziata avrebbe speso uno slot normale e mostrato «Rimuovi»), Master Summoner limitato al repertorio, verifica delle fixture. Suggeriva di solo segnalare il pulsante «Evoca…»: l'ho incluso, perché senza la riga nuova sarebbe stata diversa dalle altre righe di evocazione.
2. Prima del turno guardie: chiesti il test del plasmaggio sul nuovo «Lancia», le prove su personaggi veri (trovato il difetto degli apostrofi) e correzioni a ricette e fixture.

Spell Mastery: nessuna riga automatica altrove (le tre scelte non entrano nel repertorio); nella fixture Q10 una è anche preparata a mano in uno slot normale, ed è un'altra riga legittima.

## Difetti preesistenti notati (non corretti)
- L'Evocatore ha «Unlimited Signature Spells» (3°: tutto il repertorio è di firma), ma `isSignatureSpell` non lo applica: nei gruppi di rango normali le versioni potenziate non compaiono da sole.
- Da verificare: le evocazioni (es. Summon Animal) non hanno `heightening` nei dati, quindi `getSpontaneousHeightenedSpells` non le elenca ai ranghi superiori anche se sono di firma.
