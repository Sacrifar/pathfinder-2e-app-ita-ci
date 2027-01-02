# Revisione #523: uniformazioni A nei testi delle creature (claude/uniformazioni-a-b83e4e)

Commit `422c32be9`, `23106d5ab`, `556343132` (Death Gasp, Summon Fiend) e `502cbe60b` (Trasferire, rattoidi, Conoscenza). Base `f1d9c7b88`. La PR è ferma su `502cbe60b`. Report del delegato: `docs/report/uniformazioni-a.md`.

La revisione è in sola lettura: `git show`, `git grep` e script node nello scratchpad (`r523/diff.cjs`, `resti.cjs`, `voci.cjs`).
- Per ogni valore cambiato, lo script stampa la voce inglese accanto al prima e al dopo. Le ho lette tutte: 92 valori cambiati nei primi due commit e 23 negli ultimi due.
- Ho cercato le forme vecchie rimaste in tutti i file `creatures-*`.

## Esito: 0 alte, 0 medie, 4 basse

## Controlli generali
- **Chiavi:** nessuna chiave cambiata. Lo script confronta base e testa campo per campo: non cambiano né `en`, `name`, `creatures`, né le chiavi di `names` e `strikes`, né la lunghezza degli `entries`. Cambiano solo `it` e i valori di `names` e `strikes`. Tutti i JSON si leggono.
- **Ogni sostituzione corrisponde all'inglese della stessa voce:**
  - **Trappola d'Avvertimento:** solo in Lay Web Trap, che dice «Warning Snare». Le 3 «Trappola d'Allarme» rimaste (l14, l40, l71) traducono davvero Alarm Snare.
  - **colpo potente superiore:** solo dove c'è «greater striking» (l56 Moon-Blessed Hoplite, l64 Faithful Weapon). I «maggiore» rimasti traducono tutti «major» (t05, t15, l25, l35, l39, l49, l51, l65; nel divine warden «al 19° livello… maggiore» è il major striking).
  - **Ultimo Rantolo:** solo su Death Gasp (nome in lotto-1, testi ed «Effetto:» in l04, l05, l07, l08, l61, l66, ed «Espirare pone fine a Ultimo Rantolo»). Death Rattle resta «Rantolo di Morte» (l21).
  - **Evoca Immondo:** solo dove l'inglese dice «Summon Fiend» (lotto-1, t14 ×2, l26, l73 ×2, l75). «evocare un demone» traduce «to summon a demon» e resta.
  - **Luce Rivelatrice:** dove l'inglese elenca Faerie Fire e Revealing Light insieme, resta una voce sola, giusto perché nel Remaster sono lo stesso incantesimo. Dove c'è solo Faerie Fire, diventa Luce Rivelatrice.
  - **Trasferire:** nelle 3 Archon's Door, dove l'inglese dice «dimension door» e «Translocate».
  - **tirapiedi** nei testi: solo dove l'inglese ha «minion».
  - **Velocità di scalata:** solo su «climb Speed».
- **Coerenza con glossario e dati:**
  - Smog Wraith = wraith dello smog, Thatchling resta in originale, Tanglebriar senza articolo («di Tanglebriar»), Juggernaut = Titano, warshard = frammento di guerra, ratfolk = rattoide: sono le righe del glossario.
  - Linea Ley come «Condotto di Linea Ley» di `translations.ts`.
  - Warning Snare, Alchemist Goggles, Stalk Goggles, Sword Cane, Greatsword = Spadone, Grappling Hook = Rampino, Revealing Light, Stone to Flesh: sono i nomi di `equipment.it.json` e `spells.it.json`.
  - «Velocità di scalata» è già la forma di `it.ts` e della maggioranza dei testi.
- **Refusi:** gli spazi dopo «Principe» e «Putrida» sono a posto. Non resta nessuna parola attaccata (l'unico caso trovato, «Principessa», è una parola vera). Non ne ho trovati di nuovi.
- **Forme vecchie rimaste** nei file `creatures-*`: nessuna Percezione della Vita, Scheggia di Guerra, linea di ley (salvo B3), Fuoco delle Fate, Piccolo di Paglia, Prosciugamente, Corruzione Feroce, Spettro di Smog, Brio, Cavalcali, Manicotto, Braccia Contorte, Pegno, Roveto Intricato, Occhialoni, Retributiva, lotta in battaglia, «Rantolo di Morte» su Death Gasp, «Evoca Demone», «porta dimensionale» né «uomini-ratto».

## Rilievi

### B1: tre nomi con «Minions» dicono ancora «Servitori»
- **Dove:** `creatures-bestiary-texts/lotto-2.it.json`:
  - riga 2266, Muster Minions = «Radunare i Servitori»;
  - riga 3257, Spider Minions = «Servitori Ragno»;
  - riga 3623, To Me, My Minions = «A Me, Miei Servitori».
- **Perché è un problema:** la PR applica la regola «minions generici = tirapiedi» (punto 11) ai testi e a Minion / Sacrifice Minion / Imp Minion, ma non a questi tre nomi. Sono minions generici: le creature teletrasportate dal verme conquistatore, i ragni evocati, le vespe della vespiria.
- **Correzione:** «Radunare i Tirapiedi», «Tirapiedi Ragno», «A Me, Miei Tirapiedi».

### B2: «Vulnerabile a Da Pietra a Carne» suona male, e il nome gemello usa un incantesimo che nell'app non esiste
- **Dove:**
  - `lotto-1.it.json:3876`, Vulnerable to Stone to Flesh = «Vulnerabile a Da Pietra a Carne» (nome nuovo DA DIRE);
  - `lotto-2.it.json:3868`, Vulnerable to Flesh to Stone = «Vulnerabile a Carne in Pietra» (preesistente, nello stesso file).
- **Perché è un problema:**
  - «a Da» si legge male.
  - «Carne in Pietra» non è il nome di nessun incantesimo dell'app. Il testo della stessa capacità (`lotto-2:4459`, `l75:150`) dice già «un incantesimo **Pietrificare**», il nome Remaster.
- **Correzione:**
  - «**Vulnerabile all'incantesimo Da Pietra a Carne**», nella stessa forma dei testi che citano la capacità («Un incantesimo Da Pietra a Carne annulla…», l02, l04, l20, l26, l64);
  - «**Vulnerabile a Pietrificare**», come «Vulnerabile a Frantumare» o «Vulnerabile a Rallentare».

### B3: «linea ley» ancora diversa in un nome
- **Dove:** `lotto-1.it.json:2795`, Resistance 5 to Physical Near a Ley Line = «Resistenza 5 al Fisico Vicino a una **Linea di Forza**».
- **Perché è un problema:** la PR uniforma ley line = «linea ley» (punto 27). Il testo della stessa capacità (`l60:79`) dice già «entro 150 m da una linea ley».
- **Correzione:** «Resistenza 5 al Fisico Vicino a una Linea Ley».

### B4: «Senso Vitale (N m)» con le parentesi, diverso dagli altri sensi
- **Dove:**
  - `lotto-1.it.json:2037-2038`, «Senso Vitale (300 m)» e «Senso Vitale (18 m)»;
  - `lotto-2.it.json:2034`, «Senso Vitale (12 m)».
  - La PR ha seguito la voce già esistente `lotto-2:2035`, Lifesense 60ft = «Senso Vitale (18 m)».
- **Perché è un problema:** gli altri sensi con la distanza non hanno parentesi quando non le ha l'inglese: «Percezione dei Pensieri 18 m», «Fiuto dei Demoni 18 m», «Fiuto (impreciso) 1,5 km». Anche i testi delle creature scrivono «Senso Vitale 36 m». Le parentesi stanno solo dove l'inglese le ha, come Motion Sense (60 feet).
- **Correzione:** «Senso Vitale 300 m», «Senso Vitale 18 m» (×2), «Senso Vitale 12 m».

## I nomi nuovi «DA DIRE»
| Nome | Giudizio |
|---|---|
| Retributive Suplex = Proiezione Punitiva | va bene: la reazione afferra chi sbaglia criticamente e lo scaglia sopra di sé (l04); Punitiva come Colpo Punitivo e Runa Punitiva |
| Retributive Bash = Percossa Punitiva | va bene: danni extra contro chi ha ferito lui o un alleato (l52). `formeTestiIt.test.ts:101` elenca ancora «Percossa Retributiva» tra le forme accettate: va tolta, ma il test resta verde |
| Imp Minion = Imp Tirapiedi | va bene, come i testi «un imp tirapiedi» (l75). «Ruolo prima della stirpe» vale per le stirpi (Guerriero Coboldo); imp è il tipo di creatura e tirapiedi fa da qualifica, come il tratto |
| Wingrider Trust = Fiducia del Cavaliere Alato | va bene (Murshek e la sua cavalcatura Xithnik che agiscono in squadra). Alternativa facoltativa: «Intesa del Cavaliere Alato» |
| Shed Manacle = Sganciare la Manetta | va bene, come il testo («I ganci della manetta si staccano») |
| Wooden Stake Pick = Piccone a Paletto di Legno | si capisce: è un femore con un paletto legato in cima, che funziona come piccone leggero (l56). Più naturale, facoltativo: «**Piccone con Paletto di Legno**» |
| Battle-Grapple Innovation = Innovazione del Rampino da Battaglia | va bene: il testo la descrive come un rampino (grappling hook = Rampino in `equipment.it.json`) |
| Manifest Facade = Manifestare Facade | va bene: Facade è il nome proprio dell'eidolon, che resta in originale in tutto il testo di l51 |
| Corruzione Ferina, Forgiare un'Arma di Frammento di Guerra, linea ley | vanno bene, coerenti con il glossario (warshard) e con «Condotto di Linea Ley» (`translations.ts:3553`); manca solo B3 |
| Vulnerabile a Da Pietra a Carne | **suona male**: B2 |
| «non riescono a non credere all'illusione» | corretta (prima diceva il contrario dell'inglese), ma la doppia negazione pesa. Alternativa facoltativa, fedele e più leggera: «Le creature che **continuano a credere** all'illusione» (t13, t14, l62) |
| minions generici = tirapiedi | va bene; mancano i 3 nomi di B1 |

## Note (fuori dalla PR)
- **Ordine di unione con la #524:** i testi ora dicono «Evoca Immondo», ma `spells.it.json:1524` dice ancora Summon Fiend = «Evoca Demone». La correzione la fa il lotto B, quindi le due PR vanno unite insieme, altrimenti la lista degli incantesimi e le schede delle creature non coincidono.
- **Glossario da aggiornare** (lo segnala anche il delegato):
  - la riga 57 dice «servitore traduce minion»;
  - la riga 170 dice dimension door = Porta Dimensionale;
  - una riga vecchia dice ratfolk = uomini-ratto, contro la riga nuova «rattoide».
- **Specializzazioni critiche:** «Specializzazione Critica **del** Martello» e «**dell'**Attaccabrighe» mescolano «del» e «con». È preesistente: da uniformare in un lotto di pulizia.

## Test eseguiti
Nel worktree del delegato (`uniformazioni-a-b83e4e`, fermo su `502cbe60b`, pulito), con `maxForks=2`:
- `formeTestiIt`, `glossarioVietati`, `creatureNames.unique`, `creatureTextEffettiIt`, `creatureTextGuards`, `creatureTextKey`;
- 6 file, **62 verdi**.

## Non verificato
- Suite completa, `tsc -b`, lint, `test:guardie` (il delegato non l'ha rilanciato dopo gli ultimi due commit), `test:isolated`.
- Nessuna prova nel browser: valgono le ricette del report del delegato, più Gurgist Mauler e Barushak.
