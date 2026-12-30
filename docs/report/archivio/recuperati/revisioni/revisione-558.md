# Revisione #558: testi delle creature, sotto-lotto 6c

Branch `claude/testi-creature-6c`, commit `1f527a6a6`.

Contenuto:
- 257 voci in `n6c-01…04`: 256 descrizioni e 1 testo di capacità;
- il merge della base, che contiene `fb0224c76`;
- `allinea --tutti` (17 voci);
- il report `docs/report/testi-creature-6c.md`.

La revisione è in sola lettura.

## Metodo
- `chkLot.cjs` su tutte le voci.
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `itgrep.cjs`.
- `final6.cjs` per le rese decise dopo l'avvio del 6c. Confronta l'inglese con l'italiano di ogni voce: *sickened* / *quickened*, *magic missile*, *tanglefoot*, Whispering Tyrant, shieldmarshal, redcap / aeon / ennositi, rocca, «manipolazione della carne», Città del Fumo, parole attaccate.
- `git grep` delle tabelle dei nomi e del glossario sulla base unita `c09cbee5e`.
- Campione letto per intero: Necrohusk, Glyptodon, Carvey, Demonic River Drake, Debased Relic, Sparkles (11-12), Primordial Envy.

## Esito: 0 alte, 0 medie, 2 basse

## Controlli puliti
- **Rese decise dopo l'avvio:** 0 residui di:
  - redcap, aeon, ennositi; «ennosite» resta invariabile (`loreavor`);
  - Whispering Tyrant, rocca/rocche, manipolazione della carne, Città del Fumo / City of Smog;
  - shieldmarshal;
  - *sickened* reso con «infiacchito», *quickened* con «accelerato»;
  - *magic missile*, *tanglefoot*.
- **Termini senza occorrenze nel 6c:** Bogeyman, Antipode, Elder Mythos, quintessivore e Rider of Disease non compaiono in inglese, quindi non c'è niente da controllare.
- **Termini ricorrenti:**
  - rispettati: Cielo, Inferno, Abisso, Fratture Esterne, Terre Oscure, Primo Mondo, Universo, Fiume delle Anime, Ossario, Oltretomba;
  - rispettati anche: fate, immondi, necromante, melme, parassiti, Società dei Pathfinder, «nel corso degli eoni»;
  - nessuna occorrenza di: sabba, mucillagini, «caotici malvagi», allineamento, Paradiso, «status».
- **«Melme, muffe e altre gelatine»:** risolto. Dopo il merge le voci dicono «altre melme», in 15 voci in tutto.
- **Nomi:** i `[RUOLO?]` di `chkLot` sono falsi allarmi:
  - «vasi elementali», al plurale;
  - Acolyte of Pharasma, il cui inglese dice «Cleric of Pharasma»;
  - «Variante del segugio di Tindalos», dove la tabella ha Hound of Tindalos = Segugio di Tindalos;
  - «consiglieri».
- **Draghi:** nessuna famiglia fuori da `dragonKinds`.
- **Coerenza interna:** 33 frasi ripetute nello stesso file e 3 fra file diversi, **0 diverse**.
- **Campione:** traduzione fedele e scorrevole. Unità abbreviate («6 m»).

## Rilievi

### B1: «un golem di carne … quando viene ferita, il che le conferisce» (`n6c-01` `carvey`)
- **Cosa:** il soggetto è maschile, l'accordo femminile.
- **Origine:**
  - nel commit del delegato (`bdd24c636`) la frase 1 diceva «una creatura di carne», accordata;
  - `allinea --tutti` l'ha riscritta con «un golem di carne», presa dal `flesh-golem` di `n2c-03`, che ha già lo stesso errore.
- **Correzione:**
  1. in `n2c-03` `flesh-golem`: «quando viene **ferito**, il che **gli** conferisce»;
  2. poi `allinea --tutti`, che corregge anche `carvey`.
- Il «golem» del delegato va bene: resta coerente con la tabella e con il 2c.

### B2: «scintilla letale e sguardo della morte» (`n6c-03` `debased-relic`)
- **Cosa:** sono i nomi delle capacità della creatura. Nell'app compaiono come:
  - **«Scintilla Letale»** (`creature-names/lotto-1.json:278`);
  - **«Sguardo di Morte»** (`creatures-bestiary-texts/lotto-2`, `l04`, `l69`).
- **Origine:** la frase arriva allineata da `n3b-01` `corrupted-relic`.
- **Correzione:**
  1. in `n3b-01`: «I suoi doni minori, Scintilla Letale e Sguardo di Morte, alimentano…»;
  2. poi `allinea --tutti`.

## Rese consigliate per il DA DIRE del 6c

| Inglese | Resa del delegato | Consiglio | Riscontro |
|---|---|---|---|
| couatl | coatl | **sì** | Le tabelle e le descrizioni unite usano «coatl» (quetz coatl, mix coatl: 20 occorrenze) |
| necrograft | necroinnesto | **sì** | Nessuna resa precedente. È coerente con necroguscio (tabella Necrohusk = Necroguscio). Da aggiungere al glossario |
| fleshwarp | carnedeforme | **sì** | Tabella «Apprendista Carnedeforme», glossario «Amalgama di Carnedeformi» |
| sinsludge e le sei melme | melma del peccato; superbia luccicante, accidia incrostata, avidità scintillante, lussuria strisciante, ira vorace, gola rancida | **sì** | Coerente con la tabella Primordial Envy = Invidia Primordiale e con «Progenie della Superbia / dell'Accidia…». Quando entreranno in tabella: maiuscole, per esempio «Superbia Luccicante» |
| dragonkin | discendenti dei draghi | **sì** | «Stirpe dei draghi» nell'app traduce *dragonkind*, cioè tutti i draghi, che è un'altra cosa: tenere le due rese distinte |
| divine warden | custode divino | **sì** | Tabella «Custode Divino di Arazni / di Haagenti», 70 occorrenze nelle descrizioni |
| Splinter Officer | ufficiale delle schegge | **sì** | Tabella «Ufficiale delle Schegge» |
| Lord of Rust | Signore della Ruggine | **sì** | Come `n2b-01` `vloriak` |
| hellwasp | vespe infernali | **sì** | Tabella «Sciame di Vespe Infernali» |
| tinkers (jinkin) | armeggiatori | **sì** | Come `n4b-01` (talos) e la capacità «Armeggiatore Inquietante» |
| haunt | infestazione | **sì** | È la resa usata per i pericoli *haunt*. Nella `debased-relic` il senso è chiaro |
| scutes | scudi | **sì**, con riserva | Il testo spiega subito «le spesse placche ossee del suo carapace». Alternativa più tecnica: «scudetti» |
| deadly spark / death gaze | scintilla letale / sguardo di morte | **sì, con le maiuscole** | Sono nomi di capacità: «Scintilla Letale», «Sguardo di Morte» (B2) |
| Knights of Lastwall, rune lords / Sorshen | Cavalieri di Lastwall; signori delle rune, la signora delle rune Sorshen | **sì** | Come le descrizioni unite, i background e il glossario («la Signora delle Rune Belimarius») |

## Dubbi del delegato

- **«Gelo» in gigante del gelo e drake del gelo:** giusto.
  - Le tabelle dicono Frost Giant = **Gigante del Gelo** e Frost Drake = **Drake del Gelo**.
  - Le descrizioni unite lo confermano: 17 «giganti del gelo», 10 «drake del gelo».
  - La regola «freddo, mai gelo» vale per il tipo di danno, non per questi nomi.
  - In `demonic-river-drake` «drake di fiamma e del gelo» va bene.
- **«Shuln debole.» come titolo:** giusto. Il 6b, già unito, usa la stessa forma: «Dezullon debole.», «Herexen élite.». Non serve «Variante debole dello shuln».
- **`carvey`:** vedi B1. Tenere «golem», correggere l'accordo alla fonte.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git merge-base --is-ancestor`;
- `node r535/chkLot.cjs <repo> 1f527a6a6 6c`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `itgrep.cjs`, `final6.cjs`, `itcount.cjs`, `showLot.cjs`;
- `git grep` delle tabelle e del glossario.

## Non verificato
- Nessun test eseguito.
- Ho letto per intero 7 voci su 257.
- Il 6c non contiene ancora `023c6eabe` né `c09cbee5e`: dopo il merge della base va rilanciato `allinea --verifica`. Nelle voci del 6c non ho trovato frasi colpite dalle correzioni di quei commit.
- Nessuna prova nel browser.
