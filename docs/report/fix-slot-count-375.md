# Il contatore degli slot va a capo a 375 px (QA n269)

Branch `claude/fix-slot-count-375`, base `origin/lavoro/migliorie-6` (3d5faf96e). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/635

## Esito

Corretto solo nel CSS (`src/styles/desktop.css`), **non visto nel browser**.

- `.slot-icons .slot-count`: `flex: 0 0 auto` e `white-space: nowrap`, così «5/5» non si spezza e non si restringe.
- `:where(.spell-level-header) .slot-icons`: `flex-shrink: 0`, così nell'intestazione cede il titolo (va a capo) e non il gruppo scintille + contatore.

La regola vale per tutti i contatori di slot della scheda Incantesimi: ranghi (`SpellsPanel`), slot preparati (`PreparedSlotGroup`), archetipi (`ArchetypeSpellEntry`), slot ristretti (`RestrictedSlots`). Nessun `.tsx` cambiato.

Causa (ipotesi dalla lettura del codice): su telefono `.mobile-sheet-host * { min-width: 0 }` lascia schiacciare gruppo e contatore quando il titolo è lungo.

Altri «n/m» che non hanno questo schema, non toccati: distintivo degli incantesimi firma (già `nowrap`), distintivo di Saggezza profonda nel pulsante, «Trucchetti (n/m)» degli archetipi, `.slots-count` della finestra Alchimista.

## Verifiche

- `npx vitest run` su `slotCount375.css.test.ts` (nuovo), `spellRowDamageCss.test.ts`, `SpellSlotIcons.test.tsx`, `classiCondiviseModali.test.ts` (maxForks 2): 122 test verdi.
- `test:guardie` (su 409aaedbb): verde, 82 + 12 + 2 file.
- `check:delegato -- --base origin/lavoro/migliorie-6` senza `--audit`: ESITO VERDE (`tsc -b` 0 errori, eslint 0 problemi, fixture QA verdi).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `desktop.css` perché lì stanno `.spell-level-header`, `.slot-icons` e `.slot-count`, usate a tutte le larghezze.
- Elementi toccati: `.slot-icons .slot-count`, `.spell-level-header .slot-icons` (scheda, linguetta Incantesimi).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .slot-icons .slot-count | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| .spell-level-header .slot-icons | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

Attese (non misurate): a 1440 nessun cambiamento; a 375 l'intestazione può diventare più alta perché il titolo va su più righe.

## Da ricontrollare nel browser

Fixture di `scripts/qa/fixtures`, importate; scheda aperta, linguetta Incantesimi. Il gruppo degli slot ristretti è quello col titolo «Fonte divina - …» o «Maestria negli Incantesimi - …».

| Fixture | Larghezza, lingua | Intestazione | Atteso |
|---|---|---|---|
| FD1-chierico-fonte-danno-L5 | 375, IT | «Fonte divina - Rango incantesimo 3» | 5 scintille e «5/5» su una riga, dentro il riquadro |
| G-chierico-L5 | 375, IT | «Fonte divina - Rango incantesimo 3» | «5/5» su una riga |
| GC1-chierico-promemoria-guarigione-L16 | 375, IT | «Fonte divina - Rango incantesimo 8» | 6 scintille e «6/6» su una riga; il titolo va a capo, nessuno scorrimento orizzontale |
| GC1-chierico-promemoria-guarigione-L16 | 375, EN | «Divine Font - Spell Rank 8» | «6/6» su una riga |
| Q13-chierico-fonte-divina-L12 | 375, IT | «Fonte divina - Rango incantesimo 6» | «5/5» su una riga; tocco su una scintilla: «4/5» su una riga |
| Q10-mago-maestria-evocazioni-L20 | 375, IT | «Maestria negli Incantesimi - Rango incantesimo 3», 4 e 6 | «1/1» su una riga in tutte e tre |
| GC1-chierico-promemoria-guarigione-L16 | 375, IT | «Rango incantesimo 1» (slot normali, sotto) | contatore su una riga, titolo comprimibile ancora toccabile |
| GC1-chierico-promemoria-guarigione-L16 | 1440, IT | tutte | come prima: titolo su una riga, contatore a destra |
| Q10-mago-maestria-evocazioni-L20: scegliere una scuola arcana nel piano (se manca), riempire tutti gli slot di 1° (l'ultimo accetta solo il curriculum), poi cambiare scuola | 375, IT | «Rango incantesimo 1» degli slot preparati | compare «Uno slot di questo rango deve contenere un incantesimo di curriculum»: l'avviso va a capo, il contatore resta su una riga, titolo leggibile e toccabile, nessuno scorrimento orizzontale |

## Non verificato

- Aspetto a 375 e 1440 px (vedi sopra) e causa del difetto.
- Intestazione con l'avviso del curricolo del Mago (`.curriculum-warning`, terzo elemento): a 375 px ora è lui, insieme al titolo, a cedere spazio. Nessuna fixture lo mostra.

## Note

- Ho avviato per errore un dev server (porta 5195), vietato senza richiesta nel brief; il browser integrato non ha risposto. Server fermato, porta libera.

## Advisor

1 consultazione: oltre a `nowrap` servono `flex: 0 0 auto` sul contatore e `flex-shrink: 0` sul gruppo.
