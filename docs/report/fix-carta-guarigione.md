# Fix carta di Guarigione intestata «Danni» (QA n268, fuori lista A)

## Esito

Fatto. Branch `claude/fix-carta-guarigione`, da `bdde8fa6d`. Cambia solo una parola: formule, tiri e numeri sono quelli di prima.

**Scarto dal brief.** Il brief parla della «carta del risultato del tiro». Il rilievo originale (`qa-n268.md`) è un'altra cosa: la **carta dell'incantesimo nella lista**, a 375, con «Danni» sopra il menu delle azioni e «8d8». Ho corretto quella. Il risultato del tiro era già giusto e non l'ho toccato (vedi sotto).

PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/634

## File e comportamento

- `src/utils/spellHealingLabel.ts`, `spellDamageCellLabel`: l'intestazione della carta usa lo stesso criterio del suggerimento e del riquadro del dettaglio (`isHealingSpell`), non più solo «cura soltanto». La funzione ora riceve anche il testo della cella.
- Chiamanti: `SpellRow`, `InnateSpellsTab` (righe innate e da oggetto), `StaffSection`.
- Dicono ora «Guarigione» / «Healing» (prima «Danni»): Guarigione (Heal), Cloak of Light, Field of Life, Heartbolt, Soothing Mist, Summon Healing Servitor. Elenco fissato in `spellHealingLabel.test.ts`.
- Restano «Danni»: Harm e gli incantesimi di danno.
- **Imposizione delle Mani resta con l'intestazione «Danni»**: la cella comincia già con «Guarigione: 42 · Danni: 7d6» (il QA la portava come esempio buono); mettere «Guarigione» davanti la ripeterebbe.
- `docs/MAPPA-APP.md` §2.7 aggiornata.

### Già giusti, non toccati

| Dove | Cosa si legge | Come è verificato |
|---|---|---|
| Finestra dei dadi, risultato | cura di Heal: «Guarigione» / «Healing: Heal»; danno: «Tiro del danno: Guarigione» / «Damage Roll: Heal» | caso nuovo in `GlobalDiceDisplay.guarigione.dom.test.tsx` |
| Registro dei tiri e carta del GM | stesse parole, rifatte nella lingua di chi legge dalle `labelParts` | stesso caso (rilettura nell'altra lingua); `SessionPanel` usa `localizedRollLabel` (non montato nel test) |
| Faro Vitale, Imposizione delle Mani | «Guarigione: …» | `GlobalDiceDisplay.tiriGuarigione.dom.test.tsx` |
| Attivazioni degli oggetti | «… — Guarigione» (dal tipo del tag, `rollKey`) | `ItemActivationsSection.dom.test.tsx`: 5 verdi (caso di un'arma che cura, non di una pozione) |

**A 1440** l'intestazione è quella della colonna della tabella, «Danni» per tutte le righe: non cambia; lì la parola sta nel suggerimento della cella.

## Test visti rossi prima del fix

`spellHealingRender.test.tsx` › «Guarigione (cura i vivi, ferisce i non morti): la carta dice «Guarigione»…»: rosso (`expected 'Danni' to be 'Guarigione'`).
Gli altri casi nuovi non sono stati rossi: Harm, Faro Vitale, Imposizione delle Mani e il risultato del tiro di Guarigione controllano che non cambi quello che era già giusto; quelli di `spellHealingLabel.test.ts` usano la nuova firma.

## Checklist

1. Test rosso prima del fix: sì per la correzione (sopra); gli altri casi sono di non regressione.
2. Stringhe in entrambe le lingue: sì, nessuna chiave nuova; provato in IT ed EN nei test.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun nome nuovo a schermo.
4. Slug e `_id`: n.a., nessun rilevatore di talento.
5. Livello: n.a., nessuna soglia nuova (Guarigione provata nella riga a L15 e in quella innata a L10).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì; cambia la carta sul telefono, la tabella a 1440 resta com'è.
9. Doppia applicazione: n.a.; la parola «Guarigione» non si ripete se la cella la porta già.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: nessuna regola nuova; frasi delle `description` sotto.
12. Advisor: consultato (prima del codice e a lavoro finito).
13. Estensione ad altri oggetti: sì, tabella sotto.
14. Test di tutta l'area: sì, 45 file.
15. Tutte le strade dello stesso dato: carta, suggerimento, riquadro del dettaglio (già «Guarigione»), finestra, registro, carta del GM.
16. Collisioni e doppioni: sì; nessuna chiave cambiata.

### Incantesimi che cambiano intestazione

Coperti dall'elenco esatto in `spellHealingLabel.test.ts`; la durata non cambia nulla qui (si cambia solo la parola).

| Incantesimo | Frase della `description` |
|---|---|
| Heal (Guarigione) | «You channel vital energy to heal the living or damage the undead» |
| Cloak of Light | «holy light that restores the living and rebuffs undead» |
| Field of Life | «Each living creature that starts its turn in the area regains 1d8 Hit Points» |
| Heartbolt | «If the target is a willing living creature, it regains 3d10+15 Hit Points» |
| Soothing Mist | «The mist restores 2d8 Hit Points to a target living creature» |
| Summon Healing Servitor | «All willing living creatures within heal 3d8 Hit Points» |
| Lay on Hands | resta «Danni»: la cella comincia con «Guarigione:» |

La stessa regola vale per una Guarigione il cui ramo di danno cambia tipo: la cella comincia con «Guarigione: …» e l'intestazione resta «Danni».

## Comandi eseguiti

- `spellHealingLabel.test.ts`, `spellHealingRender.test.tsx`, `etichettaGuarigione.test.ts`, `GlobalDiceDisplay.guarigione.dom.test.tsx`: 46 verdi.
- Test dell'area incantesimi (45 file, `maxForks=2`): 1636 verdi.
- test:guardie: esito tutto verde in 736 s (principale, audit 12 file, isolati).
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): `tsc -b` 0 errori, eslint 0 problemi su 7 file, fixture QA e test dei file cambiati verdi; al primo giro rosso solo per le sezioni mancanti in questo report, al secondo **VERDE**.
- Browser (porta 5195, 375, IT, scheda di prova di un Oracolo con Guarigione e Danno): carta di Guarigione «GUARIGIONE» sopra menu e «1d8», carta di Danno «DANNI», nessuna barra orizzontale. Server fermato.

## Unione della base

Dopo i controlli la base è avanzata (`3d5faf96e`, `fonte-divina-lancio`, che tocca `SpellRow`): unita senza conflitti, poi test dell'area rilanciati (46 file, 1656 verdi). `test:guardie`, `check:delegato` e `tsc -b` **non** ripetuti dopo l'unione.

## Da ricontrollare nel browser

1. Fixture `GC1-chierico-promemoria-guarigione-L16`, IT, 375. Linguetta Incantesimi → rango 8, Guarigione della Fonte Divina: sopra menu delle azioni e formula si legge «GUARIGIONE» (EN «HEALING»), carta senza barra orizzontale.
2. Stessa carta, colonna «Azioni» → «Guarigione»: risultato «Guarigione (Rango 8)»; poi «Danno»: «Tiro del danno: Guarigione (Rango 8)».
3. Stessa fixture, 1440: intestazione di colonna invariata, suggerimento della cella «Guarigione: …».
4. Fixture `Q23b-guerriero-innati-focus-L14`, IT, 375: carta «Imposizione delle Mani» invariata («DANNI» sopra «Guarigione: 42 · Danni: 7d6»).

## Non verificato

- Nel browser provato solo 375 in italiano, con un Oracolo fatto a mano: non EN, non 1440, non le righe innate, da oggetto e da bastone (coperte le innate dai test), non le fixture delle ricette (`GC1`, `Q23b`).
- Una pozione di cura non è stata provata (dal codice: si attiva solo se in mano o indossata, con l'etichetta del tipo del tag).
- `SessionPanel` non montato in un test per questo caso.

## Advisor

Due consultazioni: prima del codice (il difetto è la carta della lista, non il risultato; criterio del suggerimento; Imposizione delle Mani invariata) e a lavoro finito (report e frase della mappa).

## Misure CSS

Nessun CSS toccato.
