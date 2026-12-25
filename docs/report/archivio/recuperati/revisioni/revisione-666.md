# Revisione #666 — risorse pre-Remaster: testo di ripiego, scheda vecchia, chiavi orfane (V)

Branch `claude/fix-risorse-preremaster`, 2 commit (29b7e7bc0, 65cce30c8) su 97f2b434a.

## Esito

**Approvata: 0 rilievi.**

## Punto per punto

### Nessuna delle quattro risorse resta in modelli, pulsanti o suggerimenti
- `classResourceTemplates.ts` (a 65cce30c8) ha un solo modello, Fiale Versatili dell'Alchimista. Il Chierico e il Monaco hanno solo un commento che spiega perché non hanno risorse (Remaster: niente Canale Energetico né riserva ki). Stregone e Campione non ci sono più (8958ff695), il Chierico è stato tolto in aae752f5b.
- Il pulsante «Carica risorse classe» compare solo con un modello. Il test lo controlla per Chierico, Monaco, Stregone e Campione (assente) e per l'Alchimista (presente).
- Suggerimenti:
  - `resources.namePlaceholder` IT ed EN: «Bacchetta, Fiale Versatili» / «Wand, Versatile Vials»;
  - il testo di ripiego in `ResourcesPanel.tsx:294` non dice più «Channel Energy»; un test legge il sorgente e lo controlla.
- `git grep` di «Channel Energy», «Canale Energetico», «Ki Points», «Punti Ki», «ki pool» e «Riserva Ki» in `src/i18n`, `src/components`, `src/utils` e `src/data/*.ts`:
  - nessun testo visibile di risorsa;
  - in `MonkModal` restano solo identificatori interni (`'ki'`, classi CSS `ki-*`), e le etichette sono `monk.qi` / `monk.qi2`.
  - Restano le descrizioni brevi di sei talenti del Chierico in `translations.ts:1032-1055`, che nominano il «Canale Energetico»: vedi le note.
- Le menzioni di «reazione del campione» rimaste (descrizioni delle cause, aura, `allyBuffCatalog`) sono il privilegio di classe del Remaster («Champion's Reaction»), non la vecchia risorsa «Reazione» per incontro. Vanno bene.

### Scheda vecchia
- `customResources` si legge solo in:
  - `ResourcesPanel` (mostra, usa, elimina);
  - `RestModal` (ricarica le risorse giornaliere);
  - `WizardModal` (per id fisso: `wizard-drain-bonded-item`, `wizard-linked-focus`);
  - `alchemistVials` (per nome: Fiale Versatili).
  
  Niente in `focusCalculator`, `recalcSpells` o nel ricalcolo. Quindi una risorsa «Punti Ki» o «Punti Focalizzazione» salvata non alimenta la Riserva di Focalizzazione, che si calcola solo dagli incantesimi. I vecchi modelli non usavano gli id del Mago: nessuna collisione.
- Test con la scheda vecchia:
  - per le quattro risorse: salvataggio, `migrateCharacter` e ricalcolo lasciano la risorsa uguale; il pannello la mostra (nome, «1 / 3») e la si può eliminare;
  - per il Monaco con «Punti Ki»: export (`withUsedCustomDefinitions`), import da file JSON (`importCharacterFromJSON`) e ricalcolo lasciano la risorsa uguale; il pannello mostra solo quella e nessun pulsante.
- Con il Riposo una vecchia risorsa giornaliera si ricarica come ogni risorsa personalizzata. È innocuo, e il giocatore la può eliminare.

### Chiavi tolte
- `champion.reactionDescription` e `champion.auraDescription`: nessun lettore, né diretto né dinamico. `git grep` non trova `t(\`champion.${…}\`)` né concatenazioni `'champion.' +` in `src`, e i due nomi non compaiono più da nessuna parte. La finestra Campione scrive il testo dell'aura in linea (`ChampionModal.tsx:428-429`), con la distanza formattata.

### Note (non rilievi)
- Fuori lista, da verificare: in `translations.ts:1032-1055` le descrizioni brevi italiane di sei talenti del Chierico parlano ancora di «Canale Energetico», un termine pre-Remaster: Channel Smite, Selective Energy, Divine Rebuttal, Restorative Channel, Fast Channel, Ebb and Flow.
  - Non sono risorse e non fanno parte di questa PR.
  - Per Channel Smite e Divine Rebuttal `feats.it.json` ha la descrizione completa, che probabilmente ha la precedenza. Per gli altri quattro non l'ho verificato.
  - Se una di quelle righe si vede in qualche schermata (riassunto breve del talento), andrebbe riscritta con «Fonte Divina» / Guarigione-Danno.
- Il titolo dell'ultimo test dice «senza doppioni di Focalizzazione». L'asserzione controlla che il pannello abbia solo «Punti Ki», non il valore della Riserva. Che la Riserva non cambi l'ho verificato dal codice, come sopra.

Non ho lanciato test.

## Comandi eseguiti

`git fetch`, `git diff 97f2b434a...origin/claude/fix-risorse-preremaster`, `git show` di `classResourceTemplates.ts` (a 65cce30c8 e prima di aae752f5b), `ResourcesPanel.risorseRitirate.dom.test.tsx`, `MonkModal.tsx`; `git grep` di `customResources`, delle chiavi tolte, delle chiavi `champion.` dinamiche e dei nomi delle quattro risorse.

## Da ricontrollare nel browser

- Chierico, Monaco, Stregone e Campione 5° → scheda Risorse: nessun «Carica risorse classe»; il campo nome della nuova risorsa propone «es. Bacchetta, Fiale Versatili, ecc.» (EN «e.g., Wand, Versatile Vials, etc.»). 1440 IT ed EN.
- Importa un JSON di Monaco con una risorsa «Punti Ki» 2/4: la risorsa c'è, si usa (−/+) e si elimina; la Riserva di Focalizzazione nella linguetta Incantesimi resta quella degli incantesimi qi (nessun punto in più). Riposo: la risorsa torna 4/4.
- Alchimista: «Carica risorse classe» → Fiale Versatili, una sola anche premendo due volte.
