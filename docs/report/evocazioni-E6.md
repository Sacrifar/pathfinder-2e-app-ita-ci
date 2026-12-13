# Evocazioni E6: modificatori manuali

Branch `claude/evocazioni-E6` (base `4a13b9955`, `origin/lavoro/effetti-stampa-forme`, contiene E5). Commit: `b2c2d186a`. Niente push.

## Esito

Sulla scheda di un'evocazione (tab Pet) compare, quando serve, la sezione **Modificatori manuali**: un interruttore per effetto, con l'effetto scritto sotto, che cambia **davvero** i dati della creatura (PF temporanei o statblock). Nessun interruttore parte acceso. Spegnendolo si torna ai valori di partenza.

L'interruttore compare solo se il personaggio ha la fonte: oggetto in inventario (id Foundry o slug, non personalizzato) o talento al livello corrente (slug o `_id`). Un interruttore già acceso resta visibile anche se la fonte sparisce, così si può spegnere.

### Punto 1: PF temporanei
| Fonte | Effetto | Condizione di visibilità |
|---|---|---|
| Staff of Summoning (anche Greater/Major) | PF temporanei = rango dell'incantesimo | oggetto in inventario e `castRank > 0` |
| Staff of the Dead (anche Greater/Major) | idem | idem |
| Summoning Handscroll | 10 PF temporanei, fino a 1 minuto, una volta al giorno | oggetto in inventario |

- **Regola dei PF temporanei**: non si sommano, vale il più alto. Acceso: `tempHp = max(attuali, valore della fonte)`. Spento: torna a `min(PF temporanei rimasti, max(valore di partenza, fonti ancora accese))`: il danno già subito non si recupera. Con due fonti accese vale la più alta; spegnendo la più alta resta l'altra.
- **Prova**: rango 3 + Staff of Summoning acceso → `tempHp === 3`; spento → assente (0). Con 5 PF temporanei di partenza: acceso resta 5, spento resta 5. Handscroll → 10 a qualunque rango. Danno 3 con 3 PF temporanei → i PF veri non si toccano.

### Punto 2: Primal Summons e Thoughtform
- **Primal Summons** (talento druido 12, slug `primal-summons`, `_id` `I00uuseTfPypVgLQ`): scelta dell'elemento (nessuno/aria/terra/fuoco/metallo/acqua/legno) con un `select`. Compare solo se il PG ha il talento e la creatura viene da Summon Animal, Summon Plant or Fungus o dal Beastmaster's Sigil (la descrizione dice «cast either Summon Animal or Summon Plant or Fungus»). Effetti applicati allo statblock:
  - aria: volo 60 ft; terra: scavo 20 ft, velocità a terra −10 ft (min 5), resistenza fisica 5; fuoco: +1d6 fuoco a ogni colpo, resistenza fuoco 10, debolezza freddo e acqua 5; metallo: +1d6 elettricità a ogni colpo, resistenza elettricità 5; acqua: nuoto 60 ft, resistenza fuoco 5, azione «Shove (Primal Summons)» da 1 azione; legno: scalata 30 ft, resistenza 2 a contundente e perforante.
- **Thoughtform Summoning** (talento psichico 4, slug `thoughtform-summoning`, `_id` `pqVG9mRKcXg5Rsjc`): interruttore su qualunque evocazione. Statblock: resistenza fisica = metà del livello (per difetto; a livello 0/1 nessuna resistenza «0»), debolezza 5 a forza e mentale, voce passiva «Psychic Construct» con l'attraversamento degli spazi.
- Resistenze, debolezze e velocità **non si sommano**: se la creatura ha già lo stesso tipo vale il più alto (`raiseTypedValue`, `raiseSpeed`).
- Lo statblock modificato si ricalcola sempre dalla copia originale (`baseStatblock`): cambiare elemento non lascia residui, togliere tutto ripristina uno statblock identico (test `toEqual`).
- **Prova**: PG senza il talento → nessun interruttore; con talento (slug o `_id`) → interruttore, e dopo la scelta lo statblock mostrato contiene i valori; talento sopra il livello corrente (builder) → non conta.

## File toccati
- Nuovi: `src/utils/summonModifiers.ts` (logica pura), `src/utils/summonModifiers.test.ts` (29 test), `src/components/desktop/SummonModifiersPanel.tsx`, `src/components/desktop/SummonModifiers.test.tsx` (6 test).
- Modificati: `src/utils/summonedCreatures.ts` (solo `sanitizeSummonPets` convalida i modificatori), `SummonCard.tsx` (prop opzionale `character`, monta il pannello), `src/i18n/en.ts` / `it.ts` (21 chiavi `summon.mod.*`, solo inserimenti).
- **Fuori dall'elenco del brief, indicato qui**: `src/components/desktop/PetsPanel.tsx` (una riga: `character={character}` alla `SummonCard`, serve per sapere quali fonti ha il PG) e `src/styles/summon-card.css` (stili del blocco modificatori, in coda e nel `@media` mobile esistente).
- Scelta di design: lo stato sta in `SummonData.modifiers` **senza** toccare `src/types/character.ts` (fuori area): il campo è definito in `summonModifiers.ts` come intersezione. Sopravvive a salvataggio/import (`sanitizeSummonPets` lo conserva e scarta quello malformato). Se in futuro si vuole il campo tipato, basta spostare `SummonModifierState` in `types/character.ts`.

## Verifiche
- Test mirati: `summonModifiers.test.ts` (29), `SummonModifiers.test.tsx` (6), più `SummonCard.test.tsx`, `summonedCreatures.test.ts`, `SummonSources.test.tsx`, `importCycles.test.ts`: tutti verdi (la suite completa la lancia il coordinatore).
- `npm run check:delegato -- --base origin/lavoro/effetti-stampa-forme --allow <10 file>`: VERDE (area, residui, `!important`, i18n allineato, dati intatti, `tsc -b` 0 errori, eslint 0 su 9 file). Nota dello script: aspetto toccato (CSS), controllare a 1440 e 375 px.

## Decisioni e limiti dichiarati
1. **Interruttori solo con la fonte posseduta**, per tutti e quattro i casi (il brief lo chiedeva per il punto 2; l'ho esteso agli oggetti per coerenza). Un bastone senza `castRank` (creatura da Viper Arrow/Fearsome Familiar) non si offre.
2. **Staff e creatura**: l'app non sa se la creatura è stata evocata *con quel bastone* (la fonte registrata è l'incantesimo). L'interruttore lo decide il giocatore, con l'effetto scritto.
3. **Handscroll**: «una volta al giorno» e «solo se l'azione successiva è lanciare un incantesimo preparato» sono scritti nel testo, non conteggiati. Idem il Punto Focus di Primal Summons.
4. **Primal Summons applicato anche al Beastmaster's Sigil** («You cast … Summon Animal»): interpretazione mia.
5. **Testi aggiunti allo statblock** (azione Shove, voce Psychic Construct) sono in inglese come il resto dello statblock copiato dall'archivio; le etichette dell'interfaccia sono invece in en/it. Italiano: «Evocazione Primordiale», «Evocazione Forma-Pensiero», «Spingere», «Rotolare Attraverso» come da `translations.ts`; distanze in metri.
6. Resistenza di Thoughtform arrotondata **per difetto** (la regola dice «half its level», valore di Foundry `(@actor.level/2)`).

## Da ricontrollare nel browser (1440 e 375 px)
1. PG con lo Staff of Summoning nell'inventario e un'evocazione (Summon Animal al 3° rango) nella tab Compagni: sotto «Modificatori manuali» c'è «Staff of Summoning» spento, con «gains 3 temporary HP…»; acceso, il campo «PF temporanei» della scheda mostra 3; spento torna a 0. Danneggiando di 2, i PF temporanei scalano prima.
2. Stesso PG con un secondo oggetto (Summoning Handscroll): acceso mostra 10; spegnendo lo staff resta 10; spegnendo il Handscroll torna al valore rimasto.
3. Druido livello 12 con Primal Summons e un'evocazione di Summon Animal: il select mostra i sei elementi; scegliendo Fuoco lo statblock sotto mostra «fire 10» nelle resistenze, «cold 5, water 5» nelle debolezze e «+1d6 fire» nei colpi; cambiando in Acqua il fuoco sparisce e compare «swim 60 ft»; «Nessuno» ripristina. Con un'evocazione di Summon Undead il blocco non compare.
4. Psichico livello 4+ con Thoughtform Summoning: l'interruttore compare su qualunque evocazione; acceso, resistenza fisica = metà del livello della creatura e debolezza 5 forza/mentale nello statblock.
5. Mobile (375 px): il blocco non sborda, il select e le righe degli interruttori hanno altezza touch (44 px), i testi vanno a capo; in italiano controllare che i testi lunghi non spezzino le parole. Il pannello Pet del foglio mobile non usa `PetsPanel`: se ha un elenco proprio delle evocazioni, lì la scheda non passa `character` e gli interruttori non compaiono (da verificare, non l'ho aperto).
6. Salvataggio: ricaricare la pagina con interruttori accesi: restano accesi e lo statblock resta modificato.

## Non verificato
Rendering reale (nessun browser, come da brief): le prove sono test di logica e di markup statico.

## Ritocchi revisione
1. **Bastoni solo sulle evocazioni giuste** (`summonSourceApplies`): Staff of the Dead solo Summon Undead; Staff of Summoning Summon Animal e Summon Elemental (la versione Major, se posseduta, anche Summon Dragon: elenchi dalle descrizioni dei dati). Creature da oggetti o talenti (Beastmaster's Sigil, Viper Arrow, Fearsome Familiar) non ricevono né bastone né Handscroll. Un interruttore già acceso resta sempre offerto, per poterlo spegnere. Prova: Staff of the Dead + Summon Animal 3 → nessun interruttore; + Summon Undead → sì.
2. **Summoning Handscroll solo da incantesimo** (`sourceKind === 'spell'`).
3. **PF temporanei scritti a mano non si cancellano**: nuovo campo `tempHpApplied` (valore lasciato dagli interruttori). Spegnendo: PF attuali uguali a `tempHpApplied` → tornano al valore di prima; PF maggiori (scritti dal giocatore) → restano; PF minori → danno già subito, non si recupera (resta il comportamento del test esistente). Se il giocatore scrive un valore più alto con una fonte accesa e ne accende un'altra, quel valore diventa il nuovo valore di partenza. Salvataggi vecchi senza `tempHpApplied`: comportamento precedente.
4. «its next action» → «your next action» / «la tua azione successiva» (`summon.mod.primal.note`, en e it).
5. «plus 1d6 fire/electricity» ora va subito dopo il danno base, prima degli extra (Grab, Disease…); il test del ratto gigante usa `includes('plus 1d6 fire')`.
6. **Salvataggio con la sola `baseStatblock`**: `sanitizeSummonPets` rimette lo statblock alla copia originale e scarta la copia (`orphanBaseStatblock`).
- Test: 5 nuovi in `summonModifiers.test.ts` (34 totali); verdi anche SummonModifiers, SummonCard e summonedCreatures.
