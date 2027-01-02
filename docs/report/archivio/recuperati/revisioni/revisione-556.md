# Revisione #556: testi delle creature, sotto-lotto 5c

Branch `claude/testi-creature-5c`, commit `1b9de28f4`.

Contenuto:
- 229 voci in `n5c-01…04`;
- il merge della base;
- i titoli col punto;
- le frasi allineate;
- il report `docs/report/testi-creature-5c.md`.

La revisione è in sola lettura.

## Metodo
- Gli stessi controlli delle revisioni precedenti: `chkLot.cjs`, `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `itgrep.cjs`.
- `final6.cjs` per le rese decise di recente.
- Uno script nuovo, `notitle.cjs`: cerca i titoletti interni senza punto, cioè una parola minuscola seguita da una maiuscola comune.
- `git grep` di tabelle, glossario, background, divinità, incantesimi ed equipaggiamento sulla base unita `e7b81530c`.
- Campione letto per intero o in gran parte: Soulbound Mauler, Redcap Cavalry, Ether Sprite, Giant Mining Bee, Serpentfolk Granitescale, Sporeborn Myceloid.

## Esito: 0 alte, 2 medie, 3 basse

## Controlli puliti
- **Rese decise di recente:** 0 residui di:
  - aeon, ennositi, Whispering Tyrant, rocca, Città del Fumo, shieldmarshal;
  - *sickened* reso con «infiacchito», *quickened* con «accelerato»;
  - *magic missile*, *tanglefoot*;
  - sabba, mucillagini, gelatine.
- **Deformazione della carne:** usata, in `afflicted-irnakurse` e `runic-warmaw`.
- **Netherworld:** reso con «Oltretomba», 6 volte.
- **Dimension of Dreams:** reso con «Terre dei Sogni», come dice il glossario.
- **Coerenza interna:** 103 frasi ripetute nello stesso file e 19 fra file diversi, **0 diverse**.
- **Nomi e draghi:** nessun rilievo.
  - `[RUOLO?]` `giant-mining-bee` è un falso allarme: «api minatrici giganti».
  - Gli `[INGLESE?]` sono il titolo dell'avventura *Revenge of the Runelords*, lasciato in originale come nei background.
- **`greedspawn-revenge-of-the-runelords`:** ha ancora «manipolazione della carne». Arriva dalla frase di `n1a-02`, corretta in `023c6eabe`; il 5c non contiene ancora quel commit. Si sistema con il merge della base più `allinea`, quindi non lo conto come rilievo.

## Rilievi

### M1: 48 titoletti interni senza punto
- **Cosa:** i titoletti interni non hanno il punto prima del testo, mentre negli altri lotti uniti non ce n'è nessuno senza (n4b, n5b: 0; n6b, n6c: 1-2). Esempi:
  - `ether-sprite`: «Spiritello Le fate…», «Spiritello Etereo Gli eccitabili…», «Collezioni di spiritelli Gli spiritelli…»;
  - `soulbound-mauler-chaotic-evil`: «Incantesimi Innati Come una bambola…»;
  - `redcap-cavalry`: «Quel cappello insanguinato Anche quando…»;
  - `hagegraf-royal-guard`, `hryngar-*`: «Pregiudizi degli abitanti della superficie Molti…», «Propaganda di Highhelm Gli abitanti…»;
  - `juvenile-cave-worm-azure`: «Variazioni della nidiata I vermi…», «Schiusa precoce Un singolo uovo…».
- **Elenco completo:** `node r535/notitle.cjs <repo> 1b9de28f4 n5c`.
- **Correzione:** «Titoletto. Testo», come il 6b: «Fede orchesca. Con così tanti…».

### M2: «redcap» nella prosa (`n5c-03` `redcap-cavalry`, 9 volte)
- **Cosa:** «ai redcap», «le corse di redcap», «un redcap con un cappello…», «i cortigiani redcap».
- **Perché:** il glossario e il manuale dicono **redcap = berretto rosso**. La tabella stessa dà «Redcap Cavalry = Cavalleria di Berretti Rossi», e i lotti uniti sono stati corretti in `fb0224c76`.
- **Correzione:** «ai berretti rossi», «le corse di berretti rossi», «un berretto rosso con un cappello appena inzuppato», «i cortigiani berretti rossi».

### B1: Fangwood tradotto («Bosco delle Zanne Settentrionale»)
- **Dove:** `sporeborn-myceloid`.
- **Perché:** nell'app Fangwood resta in originale in tre punti:
  - la divinità: «Foresta Fangwood»;
  - l'equipaggiamento: «nel profondo del Fangwood»;
  - `n4b-01` `corpseroot`: «nelle foreste del Fangwood».
- **Correzione:** «il Fangwood settentrionale».

### B2: «Maestro della Fornace Oscura» (Droskar)
- **Dove:** `hryngar-assassin` e `hryngar-breccia-squad`.
- **Perché:**
  - *forge* è «forgia»; «fornace» è *furnace*;
  - il titolo ufficiale di Droskar nell'app è «Il Fabbro Oscuro» (`deities/080-159`).
- **Correzione:** «Droskar, Maestro della Forgia Oscura».

### B3: elenco degli incantesimi per indole senza separatori (`soulbound-mauler-chaotic-evil`)
- **Cosa:** «Legale Buono: Guarigione Neutrale Buono: Salto Caotico Buono: Velocità…» si legge come un'unica fila di parole.
- **Le indoli restano:** qui servono, perché le varianti della creatura hanno quei nomi, per esempio *Soulbound Mauler (Chaotic Evil)*.
- **I nomi degli incantesimi** sono giusti: Guarigione, Salto, Velocità, Cecità, Invisibilità Condivisa, Frantumare, Rallentare, Nube Maleodorante, Danno.
- **Correzione:** «…come indicato di seguito: Legale Buono, Guarigione; Neutrale Buono, Salto; Caotico Buono, Velocità; … Caotico Malvagio, Danno.» Insieme al punto di M1: «Incantesimi innati. Come una bambola…».

## Rese consigliate per il DA DIRE del 5c

| Inglese | Proposta del delegato | Consiglio | Riscontro |
|---|---|---|---|
| Court of Aether | Corte dell'Etere | **sì** | Nessuna resa precedente |
| Endless / Infinite Gulf | Golfo Infinito | **sì** | Nessuna resa precedente |
| Emerald Chambers | Camere di Smeraldo | **sì** | Nessuna resa precedente |
| Storval Plateau | Altopiano di Storval | **sì** | «Storval» resta in originale, come «Storval Rise» nei background |
| Jandelay's Beacons | Fari di Jandelay | **sì** | Coerente con «Oliphaunt di Jandelay» del glossario |
| Long Walk | Lunga Via | **sì** | Nessuna resa precedente |
| Northern Fangwood | Bosco delle Zanne Settentrionale | **no: «Fangwood settentrionale»** | B1 |
| Crevice Leapers | Saltatori di Crepacci | **sì** | Nessuna resa precedente |
| Master of the Dark Forge | Maestro della Fornace Oscura | **no: «Maestro della Forgia Oscura»** | B2 |
| Adventure Path | Percorso di Avventura | **sì** | Come `n5a-01` (Kingmaker) e `n5a-03`. Fuori lista: `n6b-03` `blisterwell-oathrisen` ha ancora «questo Adventure Path» |
| harbormaster | capitano di porto | **sì** | Glossario, `n3c-01`, `l12` |
| mycoguardian / crustoreal | micoguardiano / crustoreale | **sì** | L'incantesimo «Creare Micoguardiano» è in `spells.it.json` |
| Dreamlands / Dimension of Dreams | Terre dei Sogni | **sì** | Il glossario dà entrambe come «Terre dei Sogni». Fuori lista: `n4b-03` e `n4b-04` hanno ancora «Dimensione dei Sogni» |
| Netherworld | Oltretomba | **sì, confermato** | Glossario: «Netherworld = Oltretomba», «Shadow Plane = Oltretomba». Nel Remaster sono lo stesso piano |
| Seek-a-Bang, Forgeheart Five, King of Biting Ants | in originale | **sì** | Nomi propri |

### Granitescale: scagliagranito o squamagranito
- **Le tabelle:** sono due creature diverse, con due rese:
  - «Serpentfolk Granitescale = **Scagliagranito** Uomo Serpente» (`creature-names/lotto-3`);
  - «Aapoph Granitescale = Aapoph **Squamagranito**» (`creatures-summon.json`).
- **La prosa unita** usa «squamagranito»: 9 volte, in `n1b-02` e nel testo di capacità `l37` Chipping Scales.
- **Consiglio:** uniformare su **squamagranito**. Per i serpenti l'italiano dice «squame», ed è già la forma più usata.
  - In tabella `lotto-3`: «Squamagranito Uomo Serpente».
  - Nel 5c `serpentfolk-granitescale`: 4 volte «scagliagranito» → «squamagranito».
  - «Le scaglie cadute» nel testo può restare: lì è il pezzo staccato, non il nome della creatura.
- È un cambio di tabella, quindi va deciso. Se la tabella resta «Scagliagranito», il 5c è già coerente con il suo nome.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git merge-base --is-ancestor`;
- `node r535/chkLot.cjs <repo> 1b9de28f4 5c`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `itgrep.cjs`, `final6.cjs`, `notitle.cjs`, `itcount.cjs`, `showLot.cjs`;
- `git grep` sulla base `e7b81530c`.

## Non verificato
- Nessun test eseguito.
- Ho letto 6 voci su 229.
- Il 5c non contiene ancora `023c6eabe`, `c09cbee5e` ed `e7b81530c`: dopo il merge va rilanciato `allinea --verifica`.
- Nessuna prova nel browser.
