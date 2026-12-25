# Revisione PR #697 — `claude/fix-oggetti-forme` (23e97c253)

## Ricontrollo del delta (dfa820a37): **approvabile, 0 alte, 0 medie, 0 basse**

Il delta è l'unione ceae3ce7a (genitori 23e97c253 e ee0b55146, la base con la #695) più un commit di documenti. Con `origin/lavoro/migliorie-6` attuale `git merge-tree` è pulito, e ee0b55146 è contenuta nel branch.

Ho letto l'unione con `git show --remerge-diff`. Mostra solo ciò che è diverso dall'unione automatica: i quattro conflitti e tre file cambiati nell'unione stessa. Tutti gli altri file della #695 sono quelli dell'unione automatica, quindi le sue modifiche lì sono intatte.

### Conflitti: nessuna modifica della #695 persa
- **`battleFormTab.ts`**
  - **Commento dell'intestazione:** ha il testo della #695 sulla fonte «feat» (forma propria o `featBattleForms.ts`) e la riga della #697 sulla fonte «item».
  - **`hasBattleFormTab`:** `hasFeatFormSource` (#695) più `getItemFormGrants` (#697). La funzione `hasFeatFormSource` resta intera.
  - **`getBattleFormFamilyOptions`:** ci sono sia `activeFeatGrants` e `familyGrants` (#695) sia `getItemFormGrants` e `fromItems` (#697). Le fonti «feat» e «item» si aggiungono come nelle due PR.
  - **Filtro delle varianti:** vedi U1 sotto.
  - **`getBattleFormRankOptions`:** il `return [def.rank]` per «feat» della #697 è stato tolto, e resta il ramo «feat» della #695 con `featBattleForms`. La riga «item» resta prima di `maxCastableRank`, come nella #697.
- **`BattleFormTab.tsx`.** Le scelte vengono da `getBattleFormChoices` della #695, che toglie la tradizione per Untamed Form, applica il `minRank` dell'opzione e gli elementi cinetici di Elemental Transformation. Dopo si applica il filtro della #697 sulle scelte che l'oggetto permette (`itemGrant.choices`), poi si tolgono le scelte vuote. Nessuna delle due logiche si perde.
- **`battleFormState.ts`.** Restano sia `tempHp` della #697 (Bloodhammer Reserve) sia il commento della #695 sulla durata delle forme da talento.
- **`qaFixtures.ts`.** Ci sono gli import di tutte e due le liste, `QA_SPECS_OGGETTI_FORME` e `QA_SPECS_FORME_TALENTI`, e `BASE_SPECS` le contiene entrambe: una voce in più rispetto alla base.

### U1: risolto
- `coveredVariants(forms, featGrants, itemGrants)` tiene le varianti che almeno una fonte copre: un talento con `grantCovers`, un oggetto con `itemGrantCovers`. Una concessione senza `variants` copre tutta la famiglia, in tutte e due le funzioni. Si applica solo se la famiglia non viene da incantesimo, Forma Selvatica o talento con forma propria.
- **Equivale ai due rami vecchi:**
  - solo talenti, tutti con varianti: si filtra, come nella #695;
  - un talento senza varianti: tutta la famiglia, come nella #695;
  - solo oggetti: si filtra, come nella #697.
- **Il caso misto ora è giusto.** Animal Shape più Bag of Cats dà tutte le varianti. Il gatto ha rango 5 dal talento e rango 3 dall'oggetto; l'orso ha rango 5 dal talento e nessun rango dall'oggetto.
- **Test:** il test reale e il caso con due fonti entrambe limitate (pipistrello più uccello: due varianti, non tutta la famiglia) sono in `itemBattleForms.test.ts`.

### «Colpo della Meraviglia»
Il fuori lista F è risolto: nella description della Pistol of Wonder (`3SjF539wVL6NK9qq`) «Wonder Shot» è diventato «Colpo della Meraviglia», e nei file `src/data/i18n` non restano occorrenze di «Wonder Shot».

### Guardia del censimento con rango e frequenza
- **Cosa legge il test nuovo.** Per ogni voce di `FORM_SPELL_GRANTING_ITEMS` legge il blocco «Activate» che nomina la forma e confronta tre dati con la description:
  - il rango dichiarato («Nth-rank X», «X (Nth rank)» o «minimum Nth» con «half your level»);
  - il rango a metà livello;
  - la frequenza (una volta al giorno o a settimana; i consumabili sono esclusi).
- **Senza rango scritto** vale il rango minimo dell'incantesimo. GM Core, Scroll: «If no rank is listed, the scroll can be used to cast the spell at its lowest rank». Per gli oggetti non pergamena è un'estensione ragionevole, coerente con la revisione precedente.
- **La lista `NO_RANK_IN_TEXT` è chiusa nei due sensi.** Se un rango smette di essere letto, la guardia lo segnala invece di farlo passare per il minimo.
- La guardia è verde con `test:guardie` comprese le verifiche di audit, secondo il coordinatore e il report del delegato.

### Da ricontrollare nel browser (delta)
- PG con Animal Shape e Bag of Cats, linguetta Forma:
  - tutte le varianti di Forma Animale;
  - il gatto offre i ranghi 5 (talento) e 3 (oggetto), l'orso solo il 5.
- Bat Form senza oggetti: solo il pipistrello.
- Un oggetto con scelte limitate dentro una forma che ha scelte per rango: le scelte restano filtrate in tutti e due i modi.
- Pistol of Wonder in IT: «Colpo della Meraviglia».

### Comandi (delta)
- `git fetch`, `git log --first-parent` e `git merge-base --is-ancestor`.
- `git show --remerge-diff ceae3ce7a` (328 righe).
- `git show` di `grantCovers`, `itemGrantCovers`, `getBattleFormChoices` e `BASE_SPECS` (base e punta).
- `git grep` di «Wonder Shot».
- GM Core: Scroll.
- `git merge-tree` con la base.
- Nessun test lanciato.

---

Merge-base 01d2d02e1, uguale alla base attuale: `git merge-tree` con `origin/lavoro/migliorie-6` è pulito. 28 file.

## Verdetto
**Approvabile: 0 alte, 0 medie, 0 basse su questa PR da sola.**

Va però sistemata l'unione con la #695:
- 4 file in conflitto;
- un punto da generalizzare quando si unisce la seconda delle due, cioè il filtro delle varianti quando la famiglia ha più fonti. È sotto, come U1.

Più un fuori lista sul testo italiano della Pistol of Wonder.

## Unione con la #695 (`claude/fix-linguetta-forma-talenti`)
`git merge-tree origin/claude/fix-linguetta-forma-talenti origin/claude/fix-oggetti-forme` dà **conflitto in 4 file**:
- `BattleFormTab.tsx`;
- `battleFormState.ts`;
- `battleFormTab.ts`;
- `__fixtures__/qaFixtures.ts`.

Chi unisce la seconda PR deve tenere i due lati:
- **`battleFormState.ts`.** Tenere `tempHp` e il rango libero per `source === 'item'` della #697, e la durata «senza scadenza» `isIndefiniteFeatForm` della #695.
- **`getBattleFormRankOptions`.** Tenere il ramo `'feat'` della #695 (ranghi dei talenti) e il ramo `'item'` della #697.
- **`qaFixtures.ts`.** Tenere tutte le liste.

**U1 — filtro delle varianti con più fonti (domanda del brief).**
- **Il problema.** La #695 restringe le varianti solo se `sources.join() === 'feat'`, la #697 solo se `sources.join() === 'item'`. Con `['feat', 'item']` nessuno dei due filtri scatta, e la famiglia mostra tutte le varianti.
- **Con i dati di oggi non sbaglia mai.** L'unione è giusta perché in ogni coppia una delle fonti dà la famiglia intera:
  - Animal Shape (tutte) con il Bag of Cats (gatto);
  - Animal Shape con la Pistol of Wonder (triceratopo);
  - Pest Form dai talenti con il Cloak of the Bat;
  - Elemental Transformation con la Robe of Stone.
- **Basta però un'aggiunta per sbagliare.** Il caso: due fonti entrambe ristrette, per esempio Bat Form (Aerial Form solo pipistrello) più un oggetto di Forma Aerea con un'altra variante.
- **Come generalizzare all'unione.** Restringere a `forms.filter(f => coperta da almeno una fonte)`, dove «coperta» vuol dire:
  - spell, untamed-form o un talento con lo stesso nome della famiglia: tutte;
  - un talento concesso: `grantCovers`;
  - un oggetto: `itemGrantCovers`.

  Serve un test con le due fonti ristrette.

## Rilievi
Nessuno sulla PR da sola.

## Controllato

### Regole sulle description JSON
| Oggetto | Testo | PR |
|---|---|---|
| Cloak of the Bat / (Greater) | investito, 1/giorno / senza limite, Forma di Parassita 4° (pipistrello) | ok |
| Curious Teardrop | investito, 1/giorno, Forma Elementale 7°, solo metallo | ok |
| Robe of Stone | investito, 1/giorno, Forma Elementale senza rango, quindi il più basso (5°), terra | ok |
| Scarab Cuirass | investito, nessuna frequenza, Forma di Parassita 1° | ok |
| The Tyrant | investito, 1/giorno, Forma di Drago a «half your level, rounded down (minimum 6th)» | `max(6, floor(level/2))`, ok |
| Wyrm's Wingspan (Greater / Major) | investito, 1/giorno, Forma di Drago senza rango (6°) / 8°, il drago del tatuaggio | ok; il tipo si sceglie nella linguetta (decisione approvata) |
| Tooth and Claw Tattoo (3) | investito, 3° / 4° / 5°, l'animale del tatuaggio | ok |
| Bag of Cats | impugnato, 1/giorno, Forma Animale 3°, solo gatto | ok |
| Golden Blade of Mzali | impugnata, 1/giorno, Forma Elementale 7°, fuoco | ok |
| Pistol of Wonder | impugnata, solo con 58 sul d%, Forma di Dinosauro (4°, il più basso), triceratopo | ok (inclusa per decisione) |
| Saurian Spike (3) | Spellheart, «Cast a Spell», 1/giorno, 4° (senza rango) / 5° / 7° | ok; capacità di lanciare incantesimi richiesta |
| Clay Sphere (Major) | Spellheart, «Cast a Spell», 1/giorno, Forma Vegetale senza rango (5°) | ok |
| Elemental Fragment (3) | consumabile, 5° / 6° / 7°, l'elemento del frammento | ok |
| Spirit Bulb (3) | consumabile, mangiato, 5° / 6° / 7° | ok |
| Bloodhammer Reserve | consumabile, Forma Animale a caso con 1d10 sulla tabella delle 9 varianti, non si può Congedare | 2° (il più basso), tiro 1d10, ok |
| Bloodhammer Select / Black Label | a scelta, PF temporanei 10 / 20; Black Label al 4° | ok (`tempHp` sostituisce quello della forma) |
| Tea Fancies | consumabile, Forma di Parassita per 10 minuti, si parla, non si Congeda | ok |

- **Investito o impugnato.** `requiresInvestment` solo per gli investiti. Gli oggetti impugnati, gli Spellheart e i consumabili bastano nell'inventario, come bacchette e bastoni: è la convenzione dell'app, dichiarata nel modulo.
- **Spellheart: «Cast a Spell» vuole una capacità di classe di lanciare incantesimi (GM Core).**
  - Si chiede `isSpellcasterClass` oppure `archetypeCasting`; altrimenti vale la stessa porta di bacchette e pergamene (Trick Magic Item).
  - Gli incantesimi innati non bastano, ed è giusto.
- **Rango sopra il livello.** `activateBattleForm` salta il tetto `maxBattleFormRank` solo per `source === 'item'` (un oggetto lancia al proprio rango). Le forme dei talenti (`def.source === 'feat'`) restano al proprio rango.
- **Togliere `if (!item.invested) continue` in `getItemGrantedSpellEntries` non cambia gli oggetti esistenti:** tutte le voci di `spellGrantingItems.ts` e `spellGrantingItemsFixed.ts` hanno `requiresInvestment: true`. In `recalcSpells` il controllo dell'investimento resta, e gli oggetti `listOnly` non entrano mai fra gli incantesimi conosciuti.

### Guardia di censimento
- Cerca in tutto il catalogo (equipaggiamento, armi, armature, scudi) ogni oggetto la cui description nomina una famiglia del catalogo forme, sia nel testo sia nel link `@UUID`.
- Ogni oggetto trovato deve dare la forma, con un druido e un chierico di 20° per ogni scelta, oppure stare in `EXCLUDED`.
- La lista degli esclusi è chiusa nei due sensi: ogni voce deve essere ancora citata e non deve dare forme.
- Il minimo è 64 oggetti: se il conteggio scende, la guardia diventa rossa.
- Le note dei bastoni senza un limite in `STAFF_FORM_LIMITS` fanno diventare rossa la guardia, e le varianti e opzioni dei limiti devono esistere nel catalogo.
- **Limiti, non buchi.**
  - Controlla la presenza della forma, non rango, frequenza e investimento: quelli sono nella tabella sopra e nei test di `itemBattleForms.test.ts`.
  - Un oggetto che descrive la trasformazione senza nominare la famiglia («ti trasformi in un pipistrello») sfugge alla ricerca. Nel catalogo 8.6.1 non ne ho trovati fra quelli del report del delegato.
  - Le forme fuori dal catalogo (Apricot of Bestial Might, Wand of Hybrid Form) sono escluse per costruzione.

### Regressione dichiarata: niente più ripiego con tutte le forme
È giusto così. Il ripiego `fallbackAll` serve quando il personaggio non ha nessuna famiglia del catalogo (incantesimi solo testuali: Avatar, Familiar Form).
- Un oggetto che lancia una forma del catalogo è una fonte vera: mostrare solo quella famiglia, al rango e coi limiti dell'oggetto, è il comportamento corretto.
- Prima, lo stesso personaggio vedeva tutte le forme a ogni rango: sbagliato.
- La stessa regola vale già per chi ha un incantesimo del catalogo più un incantesimo solo testuale.

### Consumo
- Pergamene e consumabili si consumano all'attivazione nella linguetta (`spendItemGrantedSpell`, una copia della pila): nella scheda Incantesimi la riga mostra «si usa dalla linguetta Forma» invece di «Lancia».
- Un'attivazione non avviene se la forma non si accende (`next === character`).
- Gli altri oggetti segnano l'uso con «Lancia» (decisione approvata) e la linguetta lo dice. Se l'uso è già segnato compare «L'uso di oggi risulta già segnato», ma la forma resta attivabile.
- Una pergamena che chiede Trick Magic Item non è offerta finché la prova non è riuscita (`access.canCast`).

### Testi IT/EN
- Le 7 chiavi nuove `battleForm.*` sono presenti in entrambi i dizionari. «Lancia» coincide con l'etichetta del pulsante (`actions.cast`).
- Le note degli oggetti sono in IT ed EN. Ranghi, metri (9 m) ed elementi sono resi correttamente.

### Altro
- `strikeDamage.json` aggiunge l'istantanea delle nuove fixture OF1 e OF2 e di SF1-SF4 della #693, che mancavano: solo dati di test.
- `fixKnownStaffList` corregge il link sbagliato di Fluid Form Staff (Major), Plant Form (GM Core).

## Fuori lista (da assegnare subito)
- **Pistol of Wonder, testo italiano.** `equipment-combat.it.json` (id `3SjF539wVL6NK9qq`) scrive ancora «Attivazione—Wonder Shot»: va allineato al termine nuovo «Colpo della Meraviglia» usato nella nota della PR.

## Da ricontrollare nel browser
- Fixture OF1 e OF2, a 1440 e 375, in IT e EN:
  - selettore «Quale oggetto», ranghi e limiti (gatto, metallo, terra, fuoco);
  - consumo di un Frammento Elementale: la pila cala di 1;
  - Bloodhammer: «Tira 1d10» e i PF temporanei 10 o 20;
  - bastone con «solo aria».
- Dopo l'unione con la #695: un personaggio con un talento di forma e un oggetto della stessa famiglia vede le varianti giuste.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git diff --stat` e `git diff` dal merge-base; lettura del codice (1152 righe con l'istantanea).
- `git merge-tree` con `lavoro/migliorie-6` (pulito) e con la #695 (conflitto in 4 file).
- `git show` delle description dei 28 oggetti per id.
- `git grep` di `requiresInvestment` in tutte le voci, di `fromFeat` in `battleFormState.ts` della #695 e delle chiavi `actions.cast` e «Wonder Shot».
- Lettura completa di `spellGrantingItemsForms.census.test.ts`.
- Nessun test lanciato.
