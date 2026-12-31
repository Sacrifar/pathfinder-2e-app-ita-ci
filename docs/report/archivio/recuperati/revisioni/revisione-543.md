# Revisione #543: testi delle creature, sotto-lotto 1b (claude/testi-creature-1b)

Commit `e78f03e1f` (testa), base `fc9f38cc0`. Sopra `75a0f4a57`, il commit della divisione già rivisto in #541, ci sono 5 commit: 148 descrizioni in `n1b-01…04` e la chiusura di 1b in `lotto-1.json`.

La revisione è in sola lettura. Ho usato:
- `r535/chkLot.cjs` su tutte le 148 voci, con gli stessi controlli della #541;
- un **campione di 25 voci** sparse, letto per intero inglese contro italiano;
- `r535/terms.cjs` (piani e termini ricorrenti nei tre sotto-lotti);
- `r535/shared.cjs` (paragrafi di famiglia condivisi con 1a, 2a e `d01`);
- le tabelle dei nomi di `lavoro/migliorie-6`, dopo #539.

## Esito: 0 alte, 2 medie, 1 bassa

## Controlli
- **Voci:** 148, nessuna vuota.
- **Misure:** convertite bene; ricontrollate quelle con cifre «mancanti». Orca 15-25 feet / 8.000-12.000 pounds → 4,5-7,5 m / 4.000-6.000 kg; troll della foresta 12-16 feet → 3,6-4,8 m; gigante delle paludi 11 feet → 3,3 m; viverna 15 feet / 1.000 pounds → 4,5 m / 500 kg.
  - Le tre «misure» trovate sono idiomi: «sotto i piedi», «mettessero piede».
  - Nel reggente arboreo, «2.250 kg» è spezzato dallo script delle frasi, non nel testo.
- **Altri controlli automatici:**
  - 0 «di Tempra», 0 violazioni di `glossario-vietati`;
  - «Piano Etereo» va bene: il piano esiste nel Remaster;
  - i nomi di incantesimo in minuscolo segnalati sono tutti prosa («forma umanoide», «olfatto acuto», «parlare con gli animali acquatici», «crisi di fede»).
- **Nomi:** seguono le tabelle. Incantapietre nano, domatori di maree azarketi, warg stregati, gelatine della tomba, catrame vivente, mummie guardiane, oratori sedacthy, megere dolci, cavalieri fantasma, turbine vivente, reggenti / custodi arborei. I draghi seguono `dragonKinds`: draghi del presagio, cospiratori, cornuti.
- **Termini:**
  - Heaven = **Cielo**, giusto (in 1a no, revisione #541 M2);
  - Fratture Esterne, Terre Oscure, Ossario, Fiume delle Anime, Oltretomba, Grande Aldilà, Piano dell'X;
  - Earthfall in originale, come dice il glossario.
- **Campione di 25 voci:** traduzione fedele e naturale, nessun errore di senso, registro conservato.

## Rilievi

### M1: paragrafi di famiglia tradotti in modo diverso da 1a (regola 9)
- **Dove:** **84 coppie su 84** di voci 1a/1b con almeno 2 frasi inglesi identiche hanno frasi italiane diverse. Esempi:
  - drake: river-drake ~ flame / jungle / frost / desert-drake e wyvern, 25 frasi inglesi uguali e 7 italiane uguali. Rampage è «scorribande» in 1a e «scorrerie» in 1b;
  - uomini serpente: zyss / aapoph ~ coil-spy, aapoph-granitescale, bone-prophet;
  - hobgoblin, kholo, ogre, dero, gnomi umbrali, caligni, sedacthy, megere;
  - dinosauri, felini, lucertole, mannari, melme, elementali, arconti, eoni, demoni, diavoli, daimoni, psicopompi, leshy / ninfe, costrutti animati.
- **Perché:** la regola 9 vuole la stessa resa per la stessa frase. 1a e 1b sono stati fatti in parallelo, quindi nessuno dei due poteva copiare l'altro. Il GM vede due versioni dello stesso paragrafo di famiglia in creature dello stesso manuale.
- **Correzione:**
  - unire prima la #541;
  - poi, in 1b, sostituire le frasi condivise con quelle di 1a. Lo script del delegato (`tail(id, frase)` del report 1a) fa già questo lavoro;
  - una sola resa per «rampage»: **scorribanda**, quella di 1a e la prima unita, oppure «scorreria», ma la stessa ovunque e scritta nel glossario;
  - meglio ancora la guardia proposta in #541 M3.

### M2: «Dominion of the Black» lasciato in inglese
- **Dove:** `n1b-03` `rhu-chalik` e `n1b-04` `xoarian`, 5 volte: «per conto del Dominion of the Black», «Il Dominion of the Black è un conglomerato…», «Il Dominion ha avamposti…».
- **Perché:** è un'organizzazione con un nome traducibile. Con la decisione dell'utente del 2026-12-06, riga 12 del glossario, le organizzazioni si traducono. Il manuale del lotto diceva di non anticiparle, ma la #539 è unita. L'app non ha ancora una resa.
- **Correzione:**
  - resa consigliata **Dominio del Nero** («il Dominio» quando è abbreviato), da scrivere nel DA DIRE;
  - aggiungere `Dominion of the Black` alla regola `org-organizzazioni-in-inglese`.

### B1: «megaprimate» nella prosa contro «Megaprimatus» in originale
- **Dove:** `n1b-01` `gigantopithecus` («il megaprimate è particolarmente aggressivo») e la voce `megaprimatus`.
- **Perché:** le tabelle dei nomi non hanno Megaprimatus. Il report lo mette nel DA DIRE come «megaprimate», ma il nome della creatura nella scheda resta inglese. Va bene finché il coordinatore non decide; la sola cosa da fare è aggiungere la voce alla tabella del lotto 4 (`Megaprimatus` = «Megaprimate»), così nome e prosa coincidono.
- **Correzione:** decidere la resa nel DA DIRE e allineare la tabella, che sta fuori dal lotto.

## Comandi eseguiti
- `git log` e `git diff --stat` dell'intervallo; `node r535/chkLot.cjs <repo> e78f03e1f 1b [--sample 25]`; `showLot.cjs`; `terms.cjs`; `shared.cjs`. Leggono soltanto.

## Non verificato
- Nessun test eseguito: il delegato riporta i test del manuale e `test:guardie` verdi.
- Ho letto per intero 25 voci su 148. Le altre le ho controllate con le scansioni.
- Nessuna prova nel browser.
