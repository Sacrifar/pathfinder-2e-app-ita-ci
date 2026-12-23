# Revisione #741: fix-testi-sensi (percezione tellurica, senso vitale, Cervo Topo)

Branch `claude/fix-testi-sensi`, punta 4faad8e4f, base `origin/lavoro/migliorie-6`. Solo lettura: diff parola per parola, `git show`, `git grep`, confronto con l'inglese dei JSON di Foundry. Nessun test eseguito.
`merge-tree`: pulito (e06ac60d9).

## Esito: 0 alte, 0 medie, 0 basse. Approvabile.

## 1. Il nome dell'incantesimo Tremorsense era approvato?
No, e la PR applica proprio la scelta approvata. «Senso del Tremore» non stava in nessun elenco approvato. Invece `docs/report/proposte-nomi-fix.md`, approvato per intero dall'utente il 2026-11-28 (memoria «Nomi dei fix approvati», D1-D14), dice:
- **D4:** «tremorsense | "Percezione Tellurica" (glossario); "Senso del Tremore" in `spells.it.json` | **Percezione Tellurica**»;
- riga 59: «Tremorsense (`tremorsense`) | Percezione Tellurica | approvato».

Quindi `spells.it.json` «Tremorsense»: «Senso del Tremore» → «Percezione Tellurica» completa una scelta già fatta. Non va rimessa e non entra nell'elenco delle scelte.

Allo stesso modo **D5** (lifesense = «Senso Vitale») è approvata. «Senso Vitale Necromantico» al posto di «Percezione Vitale Necromantica» resta una proposta per l'utente, come dice il coordinatore.

## 2. Le regole nuove colpiscono usi legittimi?
- **`percezione-tellurica`.** Le forme sono specifiche:
  - «senso/percezione del tremore», «senso del tremito», «senso tellurico», «percezione delle vibrazioni», «percezione tremorica», «tremorsens[oi]», «sensibilità alle vibrazioni»;
  - «percepire le vibrazioni» solo come nome, cioè dopo «il», «tuo» oppure «o», o seguito da una distanza.

  Il verbo resta libero, e c'è un test con «puoi percepire le vibrazioni del terreno». Resta libero anche «Senso delle Vibrazioni», il talento Vibration Sense. Nei testi di oggi «vibrazioni» nel senso comune c'è ancora e non è toccato: Tremor Signs «può avvertire le vibrazioni», Clatterbox «Il fracasso e le vibrazioni».
- **`senso-vitale`.** Le forme sono «percezione della vita», «percezione vitale» (ma non «Percezione Vitale Necromantica») e «senso della vita».
  - L'unica forma di uso comune è «il senso della vita», nel senso di significato. Nei dati inglesi non c'è nessun «meaning of life» né «sense of life», quindi oggi non può nascere un falso positivo.
  - Nei testi italiani del ramo non resta nessuna occorrenza delle forme vietate fuori dalla regola e dal test.
- **Rischio residuo:** «o percepire le vibrazioni» con un verbo prima, per esempio «sentire o percepire le vibrazioni», verrebbe segnalato. Oggi non compare. È una nota, non un rilievo: la guardia lo mostrerebbe e si correggerebbe la regola.

## 3. Le voci cambiate, contro l'inglese
- Lo script ha confrontato tutte le 40 voci di descrizione cambiate nei cinque JSON (spells, feats, equipment, equipment-combat, backgrounds) con il loro `_id` nei dati di Foundry.
- Ognuna ha nell'inglese «tremorsense» o «lifesense», tranne la Danza del Cervo Topo, che è la correzione del nome. Nessuna voce cambiata parla d'altro.
- Il nome cambiato è uno solo: Tremorsense.

**Campione letto frase per frase (9):**
1. **Clatterbox.** Le cinque rese «percepire le vibrazioni» stanno tutte dove l'inglese dice tremorsense, e gli accordi sono giusti: «con udito o percezione tellurica imprecisi», «per l'udito o la percezione tellurica imprecisi». «Il fracasso e le vibrazioni» (racket and vibrations) resta.
2. **Monolith Mantle.** Riga della scheda «Percezione Tellurica 18 m».
3. **Rattling Bolt.** «capacità di senso vitale».
4. **Spiral Athame.** «ottieni il senso vitale impreciso con portata 18 m».
5. **Greater Animal Senses.** «percezione tellurica (impreciso) 9 m»: è il formato tra parentesi del glossario («(impreciso)» anche dopo un nome femminile).
6. **Ashen Veil.** «la vista o il senso vitale».
7. **Unusual Composition.** «sensi speciali come la percezione tellurica».
8. **Sense Ki.** «il senso vitale impreciso fino a una gittata di 9 m».
9. **Fungal Hyphae.** «una percezione tellurica imprecisa… con la tua percezione tellurica».

Fuori campione, dal diff:
- gli accordi al femminile sono giusti («La percezione tellurica diventa precisa», «la tua percezione tellurica diventa precisa»);
- `armorRunes.ts`, `witch.ts`, i testi delle creature e le due etichette di `it.ts` («Senso vitale») sono coerenti.

## Note (non bloccano)
- In prosa convivono «percezione tellurica imprecisa» e il formato delle schede «(impreciso)». Succedeva già prima in altri file, e il glossario prevede il secondo nelle righe con distanza.
- La gittata «60 ft» in `witch.ts`, che il delegato segnala come fuori ambito, è preesistente e da controllare a parte.

## Elenco per l'utente
- **Proposta:** Necromantic Lifesense = «Senso Vitale Necromantico» invece di «Percezione Vitale Necromantica».
- Nessun nome nuovo da approvare.

## Non verificato
- Nessun test eseguito da me.
- `test:guardie`, la suite e il browser restano come nel report del delegato.
