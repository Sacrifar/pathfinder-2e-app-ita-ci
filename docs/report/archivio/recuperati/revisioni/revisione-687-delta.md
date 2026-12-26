# Revisione del delta della PR #687 — `claude/fix-svuota-concessi` (c11a7b864 → a2d67659a)

Contenuto del delta:
- migrazione all'apertura che aggiunge le copie mancanti dei talenti ripetibili concessi (`addMissingRepeatableGrants`);
- `isRepeatableFeat` riscritta: 31 talenti non sono più ripetibili, 2 lo diventano;
- guardia di `repeatableChoiceCopies.test.ts`: tolte 4 eccezioni.

## Verdetto
**Approvata: 0 alte, 0 medie, 0 basse.**

## Rilievi
Nessuno.

## Controllato

### Migrazione (`addMissingRepeatableGrants`, chiamata da `prepareStoredCharacter`)
- **Idempotenza.**
  - La seconda passata ricalcola le stesse concessioni con `applyGrantedFeats`, sulle stesse voci `others`, perché le copie del genitore ne sono escluse.
  - Poi abbina ogni copia attesa a una già salvata (`held`, `counted`): quelle aggiunte la prima volta coprono tutto e non manca niente.
  - Se non manca niente restituisce lo stesso oggetto, e `prepareStoredCharacter` non ricalcola.
  - I test lo provano:
    - doppia apertura via JSON con Eagle Knight, Jotunborn Lore e Combat Flexibility;
    - un giro su ogni talento dei dati che concede un ripetibile, preso due volte (al 4° e al 6°): nessuna lista che cambia alla seconda apertura, più di 50 talenti con copie aggiunte.
  - Le copie di un'altra presa dello stesso talento a un altro livello sono escluse (`otherTakes`): due prese non si rubano le copie a vicenda.
- **Talenti scelti a mano.**
  - La funzione aggiunge e basta: nessuna voce esistente viene modificata o tolta.
  - Le copie nuove sono solo voci `source: 'bonus'` col `grantedBy` del genitore.
  - Come genitori conta solo le voci senza `grantedBy` (o del retaggio). Restano fuori le voci delle origini, delle specializzazioni e degli altri talenti, che non passavano da `applyGrantedFeats`.
  - Il test «Jotunborn Lore» verifica che tutte le voci salvate restino uguali, a parte `migrateFeatIds`.
- **Regola del builder.**
  - Nessun filtro di livello: la copia arriva anche con il personaggio sotto il livello del genitore. Il test «livello sceso» dà una voce in più e nessuna in meno.
  - La copia prende il livello e il posto del genitore, quindi il ricalcolo la ignora sopra il livello.
- **Casi che non devono aggiungere nulla:** stessa Lore fissata già presa, talento non ripetibile, `allowDuplicate: false` (Jalmeri), nessun'altra copia sulla scheda. Tutti restituiscono lo stesso oggetto.

### `isRepeatableFeat` e i 31 talenti
- Ho ricalcolato vecchia e nuova regola su tutti i JSON di `src/data/pf2e/feats`, con uno script nello scratchpad: description senza HTML, `maxTakable` dei dati.
- **Differenze: 33,** cioè 31 tolti e 2 aggiunti. Tornano con il report.
- **I 31 tolti.** Leggendo la riga «Special» di ciascuno:
  - 25 dicono «you can take/select this feat only at 1st level»: Orc Sight, Tough Skin, Elf Atavism, Made for Combat, Draconic Aspect, Bestial Manifestation, Pierce the Darkness, Sensitive Nose, Scaly Hide, Alabaster Eyes e gli altri;
  - 6 sono dedizioni con «you can take this dedication even if…»: Familiar Sage, Golden Legionnaire, Steel Falcon, Twilight Talon, Scion of Domora, Trapsmith.
  - Nessuno dice di poter riprendere il talento: la vecchia regola li prendeva solo per «special you can take/select».
- **I 2 aggiunti:**
  - Holy Bloom: «you can choose this feat a second time»;
  - Holy Flower: «if you selected [Holy Bloom] twice, you can choose this feat a second time».
  - Entrambi sono senza `maxTakable` nei dati: corretto.
- **Gli altri 4 ripetibili solo dal testo** (nell'elenco chiuso del test nuovo), verificati sulla description:
  - Arcane Shroud: «a second time»;
  - Animist's Power: «more than once»;
  - Listener's Boon: «multiple times»;
  - Specialized Companion: «up to three times».
- **Ripetibili persi dalla regola nuova:** nessuno. Ho cercato sui talenti non ripetibili frasi come «this feat again», «twice», «more than once» e «multiple times»: escono solo usi dentro il turno o per giorno («can't use this feat again…»), che non sono ripetizioni del talento. Witch's Armaments ha `maxTakable: 3` dai dati.
- **Effetti sui lettori:**
  - per i 31, il selettore (`FeatBrowser`, `featAvailability`, `featPlanChoices`, `levelSections`, `FeatsPanel`) ora li segna come già presi;
  - `originGrants` e `backgroundItemFeats` non duplicano più una copia del retaggio o del background;
  - in `featSelection` per i 31 non cambia niente, perché lì valeva già `maxTakable`, che non li dava ripetibili;
  - cambia solo per i 6 ripetibili dal testo, che ora possono avere più voci, come dice la regola.

### Le 4 eccezioni tolte
`bestial-manifestation`, `draconic-aspect`, `elf-atavism` e `made-for-combat` stanno tutte nei 31 («only at 1st level»). Ora non sono ripetibili, quindi la guardia non le considera più: le eccezioni servivano solo per la lettura sbagliata.

## Da ricontrollare nel browser
Le righe 5-7 del report del delegato:
- Jotunborn Lore con Sage Jotunborn: due «Conoscenza Aggiuntiva» in più;
- Eagle Knight aggiunto a mano: due copie, e ancora due dopo aver ricaricato;
- Twilight Talon Dedication segnata come già scelta al 6°.

Poi: Orc Sight già preso, che deve risultare già scelto nel selettore di stirpe.

## Comandi eseguiti
- `git fetch`, `git log` e `git diff c11a7b864 a2d67659a`.
- `git show` dei test nuovi, di `backgroundItemFeats.ts` e del report del delegato.
- `git grep` dei lettori di `isRepeatableFeat`.
- Due script node nello scratchpad sui JSON dei talenti: confronto tra vecchia e nuova regola, poi ricerca di frasi di ripetizione perse.
- Lettura della riga «Special» di Arcane Shroud, Animist's Power, Listener's Boon, Specialized Companion e Witch's Armaments.
- Nessun test lanciato. Manuali txt non consultati: la riga «Special» delle description JSON basta per ogni caso dell'elenco.
