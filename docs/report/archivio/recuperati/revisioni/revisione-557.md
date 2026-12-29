# Revisione #557: testi delle creature, sotto-lotto 6b

Branch `claude/testi-creature-6b`, commit `6686766b9`. Contiene:
- 271 descrizioni in `n6b-01…04`;
- 5 testi di capacità in `creatures-tranche-texts/n6b-01.it.json`: Carapace, Battle Reek, Bob ×2, Chupar;
- il merge della base con il riallineamento;
- il report `docs/report/testi-creature-6b.md`.

La revisione è in sola lettura.

## Metodo
Ho usato gli stessi controlli delle revisioni precedenti:
- `chkLot.cjs` su 276 voci;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `itgrep.cjs`;
- `git grep` sulla base `origin/lavoro/migliorie-6`, per confrontare le rese con:
  - tabelle dei nomi;
  - glossario;
  - background, equipaggiamento, divinità e incantesimi;
  - lotti già uniti.
- un campione di voci lette per intero:
  - descrizioni: Smog Giant, Orc Vagabond, Trighoul, Floodslain Orc, Divine Living Rune, Stickfoot, Aiudara Wraith;
  - testi di capacità: tutti e 5.

## Esito: 0 alte, 1 media, 2 basse

## Controlli puliti
- **Termini ricorrenti:**
  - rispettati: Inferno, Abisso, Fratture Esterne, Terre Oscure, Primo Mondo, Universo, Ossario, Oltretomba, Grande Aldilà, Dominio del Nero;
  - rispettati anche: fate, immondi, necromante, melme, parassiti, non morti;
  - nessuna occorrenza di: sabba, mucillagini, redcap, aeon, «caotici malvagi», allineamento, Paradiso, «status», negromante.
- **Nomi:** i `[NOME?]` e `[RUOLO?]` di `chkLot` sono falsi allarmi. Le forme usate sono plurali o comuni:
  - «rune viventi divine»;
  - «annegati» per l'Orco Annegato;
  - «maghi coboldi»;
  - «capi xulgath».
- **Draghi:** «drago cospiratore» per Vatumledor; `dragons.cjs` lo segnala solo per la maiuscola nel titolo.
- **Misure e numeri:** abbreviati e convertiti, per esempio «2,4 m … 60 kg», «1.250 kg». I `[NUMERI]` segnalati sono separatori delle migliaia.
- **Coerenza interna:** 30 frasi ripetute nello stesso file e 3 fra file diversi, **0 diverse**.
- **Campione:** traduzione fedele e scorrevole, nessun errore di senso. I titoletti interni sono convertiti con il punto («Fede orchesca.», «Recupero.»).

## Rilievi

### M1: termini di regola sbagliati nei testi di capacità (`creatures-tranche-texts/n6b-01.it.json`)
Questi testi li legge il GM al tavolo, quindi i nomi devono essere quelli dell'app.

| Capacità | Ora | Deve essere | Fonte |
|---|---|---|---|
| Battle Reek | «Infiacchita 1 … finché è infiacchita … la condizione infiacchito» | **«Nauseata 1 … finché è nauseata … la condizione nauseato»** | *Sickened* = Nauseato (`it.ts` `gmCheat.cond.sickened`). Infiacchito è *Enfeebled*, un'altra condizione con un altro effetto |
| Chupar | «la condizione Accelerato … finché è accelerato» | **«Velocizzato … velocizzato»** | Glossario riga 152: quickened = Velocizzato |
| Carapace | «incantesimi Dardo Incantato» | **«incantesimi Sbarramento di Forza»** | Magic Missile nel Remaster è *Force Barrage* = «Sbarramento di Forza» (`spells.it.json:651`), già usato 14 volte nei testi di capacità (witchwyrd, fuochi fatui). «Dardo Incantato» è il nome PF1 e nell'app non c'è |

`chkLot` segnala Carapace già come `[PRE-REMASTER]`.

### B1: «Whispering Tyrant» rimasto in inglese
- **Dove:** `n6b-02` `floodslain-orc` e `floodslain-wolf` («mentre il Whispering Tyrant porta avanti…»); `n6b-03` `trighoul` («alleati del Whispering Tyrant»).
- **Situazione nel repo:**
  - equipaggiamento (6 voci), `n3a-04`, `n3b-02`, `n3b-03` usano **«Tiranno Sussurrante»**;
  - `n1c-03`, `n1c-04` e due background lo tengono in inglese;
  - in tutto: 6 «Tiranno Sussurrante» contro 4 in inglese nelle descrizioni.
- **Correzione:**
  1. «Tiranno Sussurrante» nei 3 punti del 6b;
  2. lo stesso in `n1c-03` `mythic-lich` e `n1c-04` `virtuous-defender` / `veteran-reclaimer`, poi `allinea --tutti`;
  3. volendo, anche `backgrounds.it.json` (righe 660 e 963).
- «Gallowspire» resta in originale, come nei background: va bene.

### B2: «sacche invischianti» (*tanglefoot bags*)
- **Dove:** `n6b-01` `living-sap`.
- **Perché:** nel Remaster la *tanglefoot bag* è diventata la *Glue Bomb*, che nell'app si chiama **«Bomba di Colla»** (`equipment.it.json:2282-2285`). Il GM che cerca l'oggetto non trova «sacca invischiante».
- **Correzione:** «La linfa è usata da secoli per creare bombe di colla, colla e resina dura».

## Rese consigliate per le incongruenze del report del delegato

| Incongruenza | Resa consigliata | Perché | Dove correggere |
|---|---|---|---|
| Shieldmarshal: «Maresciallo dello Scudo» (6b) contro «shieldmarshal» (6a-04) | **maresciallo dello scudo** (minuscolo nella prosa; «Maresciallo dello Scudo» nei titoli di variante) | La tabella dà già «Corrupt Shieldmarshal = Maresciallo dello Scudo Corrotto» (`creature-names/lotto-1.json:51`). Il gemello Gunmarshal è «Maresciallo Pistolero» in tabella e nel glossario (riga 176) | `n6a-04`: «shieldmarshal» → «maresciallo dello scudo»; poi `allinea --tutti`; una riga nel glossario |
| City of Smog: «Città dello Smog» (6a, 6b) contro «Città del Fumo» (background) | **Città dello Smog** | L'inglese è *City of Smog*, soprannome di Alkenstar: *smog* non è *smoke*. «Smog» è un prestito italiano comune, e le tabelle hanno già «Gigante dello Smog» e «Wraith dello Smog». «Fumo» perde il senso (fumo industriale più nebbia) | `backgrounds.it.json`: riga 968 «Città del Fumo» → «Città dello Smog»; riga 615 «City of Smog» (rimasto in inglese) → «Città dello Smog»; una riga nel glossario |
| Hold: «roccaforte» (6b) contro «rocca/rocche» (`n1a-01`, `n1a-02`) | **roccaforte / roccaforti** | Già scelto in molti punti: glossario «Hold of Belkzen = Roccaforte di Belkzen» e «Roccaforte di Dongun»; tabelle «Hold Sergeant = Sergente della Roccaforte», «Hold Warrior = Guerriero della Roccaforte»; descrizioni `n1b-02`, `n1c-03`, `n1c-04`, `n3b-02`, `n3b-04` e tutto il 6b. «Rocca» compare solo in `n1a-01`/`n1a-02` (9 volte, 4 voci) | `n1a-01` `orc-scrapper`; `n1a-02` `orc-veteran`, `dromaar-mountaineer`, `orc-commander`: «rocca» → «roccaforte», «rocche» → «roccaforti». Nella frase sull'etimologia: «…è probabilmente anche il motivo per cui gli orchi chiamano le loro comunità roccaforti». Poi `allinea --tutti` |
| Fleshwarping: «deformazione» contro «manipolazione» della carne | **deformazione della carne** | È la forma usata da tabella («Intruglio di Deformazione della Carne»), glossario (l12), 10 descrizioni (`n1a-03`, `n1c-01/02`, `n2b-03`, `n2c-02`, `n4a-01`, 6b), background riga 791 e divinità. «Manipolazione» compare una sola volta: `n1a-02` `envyspawn`, la frase sulla progenie del peccato | `n1a-02` `envyspawn`: «manipolazione» → «deformazione», poi `allinea --tutti` (il `greedspawn` del 6b segue). Facoltativo: `backgrounds.it.json:490` «modifica della carne» → «deformazione della carne» |

## Rese del DA DIRE

Le rese non elencate qui sotto le ho confrontate con il repo e non ho trovato conflitti.

| Inglese | Resa del delegato | Giudizio |
|---|---|---|
| Magic Missile | Dardo Incantato | **No: «Sbarramento di Forza»** (M1) |
| Battle Reek | Fetore di Battaglia | Sì: glossario Stench = Fetore (righe 180, 206, 317) |
| Bob | Ondeggiare | Sì: nessun conflitto, coerente con «Passo Ondeggiante» |
| Chupar / Carapace | invariati | Sì |
| Pactmasters | Maestri dei Patti | Sì: `equipment.it.json` ha «Grazia del Maestro dei Patti» |
| Lord in Iron (Gorum) | Signore di Ferro | Sì: il titolo della divinità è «Nostro Signore di Ferro» (`deities/080-159.it.json:544`) |
| tanglefoot bag | sacca invischiante | **No: «bomba di colla»** (B2) |
| Alseta's Landing | Approdo di Alseta | Sì: è un luogo diverso dall'*Alseta's Ring*, che nei background è «Anello di Alseta» |
| Great Old One | Grande Antico | Sì: lo usa già l'equipaggiamento |
| vitrumancer | vitromante | Sì: «Vitrumancy = Vitromanzia» nei testi del bestiario |
| fleshwarp | carnedeforme | Sì: tabella «Apprendista Carnedeforme», glossario riga 209 |
| Gargoyle wing | squadriglia | Sì: glossario riga 209, «squadriglia di gargoyle» |
| Flood Truce / Flood Road / Deluge; orc hold e le roccaforti con nome | come proposte | Sì, vedi sopra per «roccaforte»; Dirt Sea = «Mare di Terra» come nell'equipaggiamento |

Altre voci del DA DIRE:
- **Senza riscontri nel repo, quindi senza conflitti:** Oratori delle Profondità, Signora del Sangue, Riva dello Scontro, «Lanciargento», Guerra degli Immortali, gemma focale dell'anima, Servitore del Divino / Araldi / Ex demoni, gambelunghe, «pancetta di fango», «cast», «burla».
- **Western Ravage:** resta in inglese in `smog-giant` e non è tradotto altrove. Va bene per ora; volendo, «Devastazione Occidentale» con una riga nel glossario.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git show` del report del delegato e dei file al commit;
- `node r535/chkLot.cjs <repo> 6686766b9 6b`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `itgrep.cjs`, `showLot.cjs`;
- `gg.cjs` e `itcount.cjs` (nuovi nello scratchpad, sola lettura);
- `git grep` sulla base e al commit (mai su `src/data/pf2e`).

## Non verificato
- Nessun test eseguito.
- Ho letto per intero 7 descrizioni su 271 e tutti e 5 i testi di capacità.
- Le 33 voci non allineabili le ho guardate solo tramite i controlli automatici.
- Nessuna prova nel browser.
