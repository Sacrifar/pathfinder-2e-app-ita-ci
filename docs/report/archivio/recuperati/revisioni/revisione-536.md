# Revisione #536: nomi italiani delle creature, lotto 2 (claude/nomi-creature-2)

Commit `f0d9df2cf` (uguale a `origin/claude/nomi-creature-2`), letto nel worktree `creature-t10-t12-1d7665`. File: `src/data/i18n/creature-names/lotto-2.json` e `docs/report/nomi-creature-2.md`.

La revisione è in sola lettura. Ho usato:
- `confronta-nomi-lotto.cjs . 2`;
- `r535/info.cjs <wt> 2` (tratti, rarità, pack, blurb e testi IT dei 430 nomi);
- `r535/chk536.cjs` (rese di Custode/Guardiano, Amalgama, Commando, Couatl, Archdragon in tutte le tabelle, nei testi e nel glossario; doppioni tra `names` e `original.names`; carte Harrow);
- `r535/pron.cjs` (pronomi nelle description Foundry).

## Esito: 0 alte, 2 medie, 2 basse

## Controlli
- **Forma:** Iniziali Maiuscole, articoli e preposizioni minuscoli, ruolo prima della stirpe (Cultista Morlock, Assassino Hryngar, Imboscatore Graylok). Nessuna chiave è sia in `names` sia in `original.names`.
- **Famiglie, coerenti con tabelle e glossario:**
  - X a Orologeria;
  - Custode Divino di Arazni (come Brigh e Pharasma);
  - Arcidrago del Mare (glossario 466 con Sea Dragon = drago del mare, glossario 182);
  - Incursore dei Mammut Ardenti (glossario 173);
  - organizzazioni in originale (Aspis, Onyx Alliance, Ninth Army, Scarlet Triad…).
- **Carte Harrow:** The Betrayal, The Courtesan, The Cricket e The Crows coincidono con `equipment.it.json` (righe 5170-5176: Il Tradimento, La Cortigiana, Il Grillo, I Corvi).
- **Genere** (pronomi nella description Foundry):
  - Signora delle Rune Risorta Alaznist: giusto, il caso di Jurah/Xirie qui non si ripete;
  - Sacerdotessa di Dita Nere (she 1, he 0);
  - Maestra Assassina della Garrota (she 8);
  - Mosghuta, Vacca Capo (she 5);
  - Vescova Keppira, Revna la Coraggiosa, Ulressia la Benedetta;
  - Cultista Domatrice di Bestie (i testi dicono «soffia nel suo fischietto»).
  - Guardia del Corpo Provetta/Veterana accorda con «guardia», come Guardia del Corpo Ulfen.
  - Hellknight Armiger = «Armigero»: è un PNG generico della galleria, la tabella segue il glossario e i testi. Va bene.
- **Screaming Grub (domanda del coordinatore): non è un tipo comune.** Il glossario (riga 189) lo mette tra le organizzazioni in originale («Cult of the Screaming Grub»). I testi `l74` dicono «Non morti dello Screaming Grub». Quindi «Cultista dello Screaming Grub» è giusto.
- **The Caretaker = «Il Custode» (domanda del coordinatore): va bene.**
  - Il PNG è maschio («unless he is released», description Foundry).
  - «Il Guardiano» è già The Warden (summon), quindi serve un altro nome. «Custode» è la resa naturale di «caretaker».
  - Vicini da tenere presenti, ma senza doppione esatto: Warden = «Custode» (summon, glossario 180) e The Keeper = «La Custode».
  - Se si vuole evitare la vicinanza, l'alternativa è «Il Sorvegliante». Consiglio comunque «Il Custode».
  - I testi vanno allineati (B1).
- **Altri dubbi dello script:**
  - Xiuh Couatl = «Xiuh Coatl» va bene: segue Mix Couatl = Mix Coatl, e «Xiuh Coatl» è già nei dati come grafia Remaster. I 4 testi «lo xiuh couatl» vanno allineati.
  - Young Arabuk = «Arabuk Giovane» va bene: segue l'ordine di Varano Giovane e non si scontra con Arabuk Yearling = «Arabuk di un Anno» (lotto 6).
  - Onyx Alliance: la tabella dice «dell'Onyx Alliance», come la voce storica «Esecutore dell'Onyx Alliance». Il testo «della Onyx Alliance» va allineato.
  - Cultist, God Caller, The Beast e The Behemoth sono falsi positivi; per God Caller il testo di Idovik va tradotto («invocatore di dei»).
- **Luoghi:** Thorn River = «Fiume Spinoso» segue il glossario 11 (i luoghi si traducono). Il caso è diverso da Stag Lord (#535 M2), che è il titolo di una persona.
- **Commando:** esistono già due rese. Goblin Commando = «Commando Goblin» (summon), mentre Starwatch e Burning Mammoth Commando = «incursore» (glossario 173 e 185). Ghoul Commando = «Commando Ghoul» segue la prima ed è coerente con la tabella; non lo conto come rilievo.
- **Originale:** ho guardato tutti i 161 nomi con tratti e blurb.
  - Circa 135 sono PNG «unique» o nomi propri.
  - Gli altri sono tipi senza una resa in uso (Adachros, Agadaz, Akata, Almiraj, Asanbosam, Bodak, Chernobue…), demoni e diavoli come da glossario, oppure titoli e organizzazioni (King of Biting Ants, Arms of Balance).
  - Zombie Chuul è «unique», quindi l'originale va bene (come Stone Ghost nella #533).
  - Old Crackjaw è il soprannome di una tartaruga unica, lasciato come nei testi `l24`: stessa linea di Stag Lord.
  - Restano i casi di M1 e M2.

## Rilievi

### M1: Fungal Amalgamite = «Amalgama Fungino» spezza la famiglia e la confonde con gli Amalgam
- **Dove:** `lotto-2.json`, `"Fungal Amalgamite": "Amalgama Fungino"`, mentre `"Amalgamite"` resta in `original.names`.
- **Perché:**
  - Fungal Amalgamite è la variante dell'amalgamite (blurb «Variant amalgamite»). Ne condivide le capacità: le voci di `lotto-1.it.json` e `lotto-2.it.json` hanno `creatures: [Amalgamite, Fenton's Faithful, Fungal Amalgamite]` e dicono «l'amalgamite».
  - «Amalgama» è già la famiglia degli Amalgam, un'altra creatura: Clockwork Amalgam = «Amalgama Meccanico», Timewarped Amalgam = «Amalgama Distorto dal Tempo», Ectoplasmic Amalgam e The Amalgam = «L'Amalgama». Il GM leggerebbe «Amalgama Fungino» come un parente di quelli.
  - Solo il testo `l54.it.json` dice «l'amalgama».
- **Correzione:**
  - `"Fungal Amalgamite": "Amalgamite Fungino"`;
  - nel testo `l54.it.json`, «l'amalgama» → «l'amalgamite»;
  - nel report del delegato, il caso dubbio (riga 185) si chiude così.

### M2: Death Coach è un tipo, lasciato in originale solo per seguire i testi
- **Dove:** `lotto-2.json`, `original.names` → `"Death Coach"`.
- **Perché:**
  - È un tipo di creatura (uncommon, Book of the Dead, non morto incorporeo), non un PNG.
  - Il delegato lo lascia in inglese «come nei testi già tradotti» (report riga 189). È la stessa situazione di Gray Death e Demontangle (#533 M4), e la decisione del coordinatore dice di tradurre i tipi comuni.
- **Correzione:**
  - `"Death Coach": "Carrozza della Morte"` in `names`, da togliere da `original.names`. Nessuna collisione: Caterpillar Carriage = «Carrozza Bruco»;
  - nei testi `lotto-1.it.json` (3 voci), «death coach» → «carrozza della morte»;
  - nel glossario (riga 167), «Colpo del Death Coach» → «Colpo della Carrozza della Morte».
- È una resa nuova, da mettere tra i «Nomi DA DIRE».

### B1: The Caretaker, testi da allineare
- **Dove:** `l74.it.json`, 3 voci: «il Guardiano» (2 di The Caretaker) e «ritorna insieme al Guardiano» (Spirit Hound).
- **Correzione:** «il Custode» e «al Custode». Se si sceglie «Il Sorvegliante», la stessa cosa con quel nome. Come dice il delegato, la guardia dei doppioni non confronta la tabella con i testi.

### B2: il report del delegato si contraddice su Bloody Berleth
- **Dove:** `docs/report/nomi-creature-2.md`, riga 225. Mette «Bloody Berleth» tra i PNG lasciati in originale, mentre la riga 182 e la tabella dicono «Berleth il Sanguinario» in `names`. Nel file la chiave non è in `original.names`.
- **Correzione:** togliere Bloody Berleth dall'elenco della riga 225. Le righe 185 e 189 cambiano con M1 e M2.

## Comandi eseguiti
- `node confronta-nomi-lotto.cjs <wt> 2`: 8 discordanze, tutte spiegate sopra.
- `node r535/info.cjs <wt> 2`, `node r535/chk536.cjs <wt>` e `node r535/pron.cjs <wt> …`: leggono soltanto, non scrivono.

## Non verificato
- Nessun test eseguito: la PR tocca solo JSON di nomi e un report. Il delegato riporta i 4 test del lotto e `test:guardie` verdi.
- Il genere dei PNG senza pronomi nella description: ho controllato i nomi con un titolo di genere.
- Le rese nuove proposte qui: Amalgamite Fungino, Carrozza della Morte ed eventualmente Il Sorvegliante.
- Nessuna prova nel browser.
