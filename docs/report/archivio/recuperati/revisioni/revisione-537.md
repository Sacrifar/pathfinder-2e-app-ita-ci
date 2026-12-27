# Revisione #537: nomi italiani delle creature, lotto 5 (claude/nomi-creature-5)

Commit `2138598b2` (uguale a `origin/claude/nomi-creature-5`), letto nel worktree `riserva-r2-o3-4b86b8`. File: `src/data/i18n/creature-names/lotto-5.json` e `docs/report/nomi-creature-5.md`.

La revisione è in sola lettura. Ho usato:
- `confronta-nomi-lotto.cjs . 5 --genere`;
- `r535/info.cjs <wt> 5` (tratti, rarità, pack, blurb e testi IT dei 402 nomi);
- `r535/chk537.cjs` (famiglie Melma/Naga/Predone/Teppista/Signore, organizzazioni in tutte le tabelle e nel glossario, pronomi e blurb di Risen Runelord, Rhenei, Nixie, Pups, Lord Nar, Rumormonger).

## Esito: 1 alta, 4 medie, 3 basse

## Domande del coordinatore
- **Lord Nar: è un PNG unico, non un tipo.** Il file è `fall-of-plaguestone/lord-nar.json`, rarità unique, orco maschio («Lord Nar may move up to his speed»). «Lord» è il titolo davanti al nome.
  - «Signore Nar» in italiano si legge come «il signor Nar». Le voci «Signore di X» della tabella (Signore degli Zombie, Signore della Tempesta) sono tipi, cioè un'altra cosa.
  - «Lord» è un titolo d'uso corrente in italiano, e i 2 testi già tradotti dicono «Lord Nar».
  - Consiglio **«Lord Nar» in originale** (`original.names`). La regola 4 sui titoli tradotti serve quando la resa italiana esiste e non cambia senso (Capitano, Re). Se si vuole tradurre lo stesso, l'unica resa sensata è un titolo nobiliare, ma nessuno è equivalente.
- **Genere:**
  - **Narcela:** donna (she 8, he 0). «Narcela Trasformata» è giusto.
  - **Rhenei** (e Determined Rhenei): **non verificabile**. Le quattro schede Foundry (1-2 e 3-4) non hanno né blurb né pronomi. «Determinata» è un'ipotesi del delegato (report, riga 132): vedi M3.
  - **Joyful Planar Nixie:** tipo generico, senza pronomi. Planar Nixie = «Nixie Planare» (summon, glossario 188), e le nixie del folklore sono femminili. «Nixie Planare Gioiosa» va bene.

## Controlli
- **Forma:** Iniziali Maiuscole e ruolo prima della stirpe (Furioso Hryngar, Predone Draugr, Burlone Tanuki). Gli aggettivi di stirpe sono italiani: Profanatore di Tombe Elfico, Ladro Chelaxiano.
- **Famiglie, coerenti con le tabelle:**
  - Melma X (Melma Grigia, Melma di Fogna; Sewer Ooze = Melma di Fogna nel summon);
  - Budino Nero (come Budino Nero Viscoso);
  - Custode Divino di Nethys;
  - X a Orologeria;
  - Teppista per Ruffian (glossario 180) e Furfante per gli Azarketi (glossario 204);
  - Servitore Corrotto (glossario 203);
  - «Rumormonger Daimonico» segue il glossario 185 («il Rumormonger daimonico»).
- **Genere giusto:** Doatara l'Avvelenatrice / la Sacerdotessa, Verthok la Mietitrice (she 8), Predona Naiade, Regina delle Spore Quilindra, Kepgeda, Kendley (invariabile), Sacerdotessa Drow, Capo di Battaglia Rekarek (invariabile).
- **Carte Harrow:** The Peacock = «Il Pavone».
- **Originale:** ho guardato tutti i 183 nomi con tratti e blurb.
  - Quasi tutti sono PNG «unique» con nome proprio.
  - Gli altri sono tipi senza una resa in uso (Peryton, Remorhaz, Roper, Neothelid, Quickling, Planetar, creature del folklore giapponese), oppure daemon e qlippoth come da glossario.
  - Red Queen è un titolo solo, quindi l'originale va bene.
  - Non ho trovato tipi comuni lasciati in inglese solo per seguire i testi: Necrohusk, Oozeshard e Putrifer sono tradotti, come chiede la decisione.

## Rilievi

### A1: organizzazioni e bande tradotte, contro il glossario e contro gli altri lotti
- **Dove** (`lotto-5.json`):
  - Ninth Army Operative = «Agente della Nona Armata»;
  - Ninth Army Ruffian = «Teppista della Nona Armata»;
  - Scarlet Triad Poisoner = «Avvelenatore della Triade Scarlatta»;
  - Onyx Alliance Officer = «Ufficiale dell'Alleanza d'Onice»;
  - Iron Ring Pirate = «Pirata dell'Anello di Ferro»;
  - Screaming Grub Necromancer / Priest = «… della Larva Urlante»;
  - Bloody Barber Ruffian = «Teppista dei Barbieri Sanguinari»;
  - Dispatch Disciple Novice = «Novizio Discepolo del Dispaccio».
- **Perché:**
  - Il glossario lascia le organizzazioni in originale: riga 178 «bande e organizzazioni in originale, Hungry Blade e Blue Streak comprese»; riga 188 (Ninth Army); riga 189 (Onyx Alliance, Bloody Barber, Cult of the Screaming Grub); riga 203 (Scarlet Triad).
  - Le tabelle hanno già «Esecutore dell'Onyx Alliance» (summon). I lotti già rivisti hanno «Agente / Capo / Picchiatore della Scarlet Triad», «Guardia del Corpo della Ninth Army», «Nostromo dell'Iron Ring», «Cultista dello Screaming Grub» e «Capitano dei Dispatch Disciple» (lotto 2).
  - Lo stesso archivio mostrerebbe quindi «Agente della Scarlet Triad» e «Avvelenatore della Triade Scarlatta».
  - Lo stesso lotto lascia in originale Hungry Blade («Recluta Hungry Blade»), anche se il suo report (riga 109) dice «Lama Affamata».
- **Correzione:**
  - «Agente / Teppista della Ninth Army»;
  - «Avvelenatore della Scarlet Triad»;
  - «Ufficiale dell'Onyx Alliance»;
  - «Pirata dell'Iron Ring»;
  - «Necromante / Sacerdote dello Screaming Grub»;
  - «Teppista dei Bloody Barber»;
  - «Novizio dei Dispatch Disciple».
- I clan orchi (Sole Ardente, Mammut Ardenti) restano tradotti, come nel glossario 173.

### M1: Risen Runelord (base) al femminile, ma la creatura generica è maschile
- **Dove:** `lotto-5.json`, `"Risen Runelord": "Signora delle Rune Risorta"`.
- **Perché:**
  - La chiave copre le 7 schede «Risen Runelord (Envy / Gluttony / Greed / Lust / Pride / Sloth / Wrath)». Nessuna ha un blurb di genere e tutte hanno he 4, she 0.
  - I blurb «Variant female risen runelord» citati dal delegato (report, riga 47) sono delle schede con il nome (Kaliphesta, Xirie, Jurah, Aethusa II, Alaznist, of Envy), che hanno chiavi proprie negli altri lotti.
  - I 10 testi già tradotti dicono «un signore delle rune risorto», e Risen Runelord Karzoug = «Signore delle Rune Risorto Karzoug».
- **Correzione:** `"Signore delle Rune Risorto"`.

### M2: Burning Mammoth Reaver contro il glossario
- **Dove:** `lotto-5.json`, «Razziatore del Mammut Ardente».
- **Perché:**
  - Il glossario 173 dice «(Burning Mammoth) … Reaver … = **predone**», e Burning Mammoth Commando nel lotto 2 è «Incursore **dei Mammut Ardenti**», al plurale.
  - Qui cambiano sia il ruolo sia il numero.
- **Correzione:** «Predone dei Mammut Ardenti».

### M3: Determined Rhenei al femminile senza prove
- **Dove:** `lotto-5.json`, «Rhenei Determinata».
- **Perché:** il genere non risulta dai dati (vedi sopra), e il report del delegato lo ammette (riga 132).
- **Correzione:** un aggettivo invariabile che eviti la scelta, «**Rhenei Tenace**», oppure il genere dallo scenario PFS 4 (quest di Rhenei), se qualcuno lo verifica.

### M4: Lord Nar = «Signore Nar»
- **Correzione:** «Lord Nar» in `original.names` (vedi la risposta sopra). I testi, che dicono già «Lord Nar», restano così.

### B1: Pups è il nome proprio di un cane
- **Dove:** `lotto-5.json`, `"Pups": "Cuccioli"`.
- **Perché:** è un PNG unique («Variant scorned hound»), e «Pups» è il nome del cane: i testi dicono «Pups conosce la direzione…». Tradurlo cambia il senso: «Cuccioli» al plurale sembra un gruppo. Gli altri animali con nome restano in originale (Chops, Cookie, Roxy).
- **Correzione:** «Pups» in `original.names`.

### B2: Raider e Punk resi in modo diverso dal resto della tabella
- **Bugbear Raider = «Razziatore Bugbear»:** nel resto della tabella Raider = «Predone» (Orc Raider, Duergar Raider, e Draugr/Skulk/Ambush Raider in questo stesso lotto), mentre «Razziatore» è Reaver (Benthic Reaver). Il delegato segue il testo. Correzione consigliata: «Predone Bugbear», e cambiare il testo.
- **Dero Punk = «Teppista Dero»:** sovrappone Punk a Ruffian = Teppista. Il report del delegato proponeva «Teppistello» (riga 96). Correzione: «Teppistello Dero».

### B3: il report del delegato non corrisponde alla tabella
Riferimenti a `docs/report/nomi-creature-5.md`:
- **riga 19:** «Divine Oozeshard = Oozeshard Divino», ma la tabella dice «Scheggia di Melma Divina»;
- **righe 75, 80, 81, 96, 109, 122, 123:** le rese indicate per Rider (Cavalcatore), Retainer (Vassallo), Rumormonger (Diffamatore), Punk (Teppistello), Hungry Blade (Lama Affamata), Razorclaw (Artiglio Affilato) e Blackfrost (Gelonero) non sono quelle della tabella (Cavaliere, Servitore, Rumormonger, Teppista, originale, Artigliorasoio, Gelo Nero);
- **riga 47:** i «6 su 7 female» (vedi M1);
- **righe 106-114:** le organizzazioni (vedi A1);
- **riga 131:** Doatara «genere non verificato», ma la tabella è già al femminile ed è giusta;
- **riga 156:** le guardie complete non sono state rilanciate dopo l'ultimo ritocco.

## Comandi eseguiti
- `node confronta-nomi-lotto.cjs <wt> 5 --genere`: 14 discordanze. Prisoner, Prophet, Puppet, Reflection e The Putrid sono falsi positivi; per le altre vanno cambiati i testi (Grave Robber, Rigger, Necrohusk, Oozeshard, Putrifer), più i casi Risen Runelord (M1) e Lord Nar (M4).
- `node r535/info.cjs <wt> 5` e `node r535/chk537.cjs <wt>`: leggono soltanto, non scrivono.

## Non verificato
- Nessun test eseguito: la PR tocca solo JSON di nomi.
- Il genere di Rhenei (M3).
- Le voci «NON TROVATA» di info (Prefect, Scorched Earth Orc): non hanno una scheda npc con quel nome base, quindi non ho visto i loro dati.
- Nessuna prova nel browser.
