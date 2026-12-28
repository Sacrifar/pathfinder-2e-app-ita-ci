# Revisione PR #771: «Dov'è lo stendardo» del Comandante

Ramo `claude/fix-stendardo-impugnato`, punta `f5345d074`, diff contro la #767 (`07f961fe5`).
Metodo: prima il diff e i chiamanti, poi le schede, poi le description, i manuali e AoN; solo alla fine il report del delegato.

## Esito

**0 alte, 0 medie, 1 bassa, 3 cosmetiche.**

## Rilievi

### Basse

**B1. «Sfoggio» per il tratto brandish: nel glossario è la resa di Flourish.**
`docs/GLOSSARIO-IT.md:39`: «Flourish (tratto…) | Sfoggio». Le stringhe nuove `commander.bannerNotHeld` («Sfoggio: serve lo stendardo in mano»), il report e i passi di QA usano «Sfoggio» per **brandish**. L'origine è preesistente: `traitLabel.ts` traduce sia `flourish` (riga 37) sia `brandish` (riga 132) con «Sfoggio», quindi sulle carte delle tattiche i due tratti hanno già lo stesso nome. Il PR però porta l'omonimia in testi nuovi che spiegano una regola: un giocatore italiano legge «Sfoggio» e pensa al tratto «una sola azione per turno» (Flourish). I due tratti possono stare sulla stessa scheda, per esempio un Comandante con una Dedizione da Spadaccino.
Serve un nome per brandish, ed è un termine italiano nuovo da far approvare (proposte: «Sventolare», «Brandire»; «Brandire» è già usato nei nomi «Brandire lo Sguardo della Gorgone» e «Brandire le Baionette!»). Poi va cambiato in `traitLabel.ts`, nella stringa nuova e nel glossario.

### Cosmetiche

**C1. Etichetta «In mano (asta, o arma o scudo impugnati)» e tratto brandish.** Commander's Banner ammette lo stendardo «affixed to a weapon or shield you are wielding», ma brandish chiede «holding your banner in one hand or wielding a weapon it is attached to» (Battlecry!, riquadro dei termini; uguale su AoN): lo scudo non è nominato. La scheda tratta lo scudo come «in mano» e permette le tattiche con brandish. La lettura è difendibile (uno scudo impugnato si agita come un'arma), ma è una scelta: va scritta nelle Decisioni del report, oppure lo scudo va tolto dall'etichetta.

**C2. Riquadro della panoramica: classe CSS `planted` per tutte le posizioni tranne «perso».** In `CommanderModal.tsx:283` «In mano» e «Allo zaino» hanno lo stile verde dello stendardo piantato; solo l'icona distingue «piantato». Funziona, ma il nome della classe ora vuol dire «aura attiva»: meglio rinominarla (`active` / `inactive`) o commentarla.

**C3. `bannerStop(character, tactic)` chiamato due volte per carta** (`TacticsPanel.tsx:121`, `WeaponsPanel.tsx:526`), anche dentro `getBannerPosition` → `hasPlantBanner` e `hasCommandersCompanion`. Il costo è trascurabile, ma una variabile locale sarebbe più pulita.

## Schede provate sul codice (reggono)

`bannerPosition.ts`:
- Comandante di classe 1° senza talenti: posizioni `held`, `pack`, `gone`. Predefinita `held`. Regge.
- Con Plant Banner e Commander's Companion: compaiono `planted` e `companion`. Regge.
- Cambio di livello: «piantato» salvato, poi livello sotto Plant Banner: `getBannerPosition` dà `held` senza riscrivere il dato; risalendo torna `planted`. Il vecchio `bannerPlanted: true` resta, ma nessun altro lo legge (`git grep`: solo `bannerPosition.ts`). Regge (invariante del builder).
- Scheda salvata prima del PR con `bannerPlanted: true` e Plant Banner: legge `planted`; senza il talento legge `held`; `bannerPlanted` falso o assente legge `held`. `setBannerPosition` riscrive i due campi coerenti. Regge.
- Seconda classe Comandante (Dual Class) e sola Dedizione: le posizioni dipendono solo dai talenti, il selettore c'è per tutti e due. Per la Dedizione il riquadro di stato ora si vede sempre (prima solo con Plant Banner): corretto, perché la description della Dedizione dice «You gain a commander's banner». Regge.
- Personaggio che non è Comandante: `getBannerPosition` dà `held`, quindi il filtro del Vessillo in `collectSituationalEffects` non cambia nulla. Regge.

Aura (`auraDefaultOn.ts`, `situationalEffects.ts`) e alleati:
- «Riposto o perso»: `lost` toglie l'aura da `getAuraDefaultOnToggles`, quindi `isToggleOn('commanders-banner')` è falso. Le offerte con `requiresToggle: 'commanders-banner'` (`allyBuffCatalog.ts:676` e `695`) cadono, gli alleati in sessione perdono il +1, e la riga del pannello sparisce. Regge, conforme a «As long as your banner is visible and in your possession».
- Ritorno a «In mano» dopo una sospensione manuale: `off:commanders-banner` resta salvato, l'aura torna sospesa. Regge (come dichiarato).
- «Allo zaino» (in vista, in possesso): aura sì. «Piantato» e «Sul compagno»: aura sì, con origine sullo stendardo (description di Commander's Banner e Plant Banner). Regge.
- Dedizione con lo stendardo perso: `bannerStop` dà `gone` prima del controllo dell'interruttore; Dedizione con lo stendardo in mano e l'aura spenta: `off`, come prima. Regge.

Tattiche (`tacticBannerAura.ts`):
- Il campo `traits` arriva sia da `getTactics()` (pannelli) sia da `getPreparedTacticByName` (offerte, `MyAllyOffersSection`), che usa lo stesso `getTactics()`. 14 tattiche hanno brandish nei dati, e corrispondono al manuale (Battlecry! p. 25: Defensive Retreat e Coordinating Maneuvers «BRANDISH COMMANDER TACTIC»). Regge.
- Strike Hard! (brandish, nell'aura) con lo stendardo piantato: `notHeld`. La description di Plant Banner dice «you must signal your tactics abilities using only auditory signals», ma brandish chiede lo stendardo in mano; la lettura comune (forum Paizo sul Commander) è che le tattiche con brandish non si usano a stendardo piantato. Regge.
- Shields Up! (senza brandish) allo zaino: nessun avviso. Persa: `gone` (nell'aura). Regge.
- For Talmandor! (brandish, la description non parla di aura) con lo stendardo perso: `gone` dal ramo brandish. Regge.
- `TacticUseBlock` (tiri, «Spendi») e `MyAllyOffersSection` usano `bannerStopsTactic`, che ora comprende `gone` e `notHeld`: una tattica con brandish lontana dalla mano non si offre e non si tira. Regge (passo 7 del QA).

Stendardo della Vittoria:
- Livello 20, stendardo allo zaino: il tasto PF temporanei è disattivato con la spiegazione, e la riga `self:effect:pennant-of-victory` sparisce se è spenta. Se era accesa resta, per poterla spegnere. L'atomo è quello di `featSupplementRules.ts:231`. Regge.
- Livello 19: il blocco del Vessillo non c'è (`level >= 20`). Regge.

UI e lingue:
- IT/EN: tutte le 8 chiavi nuove in tutti e due i file; la chiave `commander.bannerPosition` è anche il prefisso delle cinque posizioni, il che funziona in un dizionario piatto. Regge (salvo B1).
- 375 px: il selettore ha `width: 100%`, `min-width: 0` e `min-height: 44px`, sotto `.commander-modal-content` (non tocca altri `select`). Le etichette più lunghe («In mano (asta, o arma o scudo impugnati)») vanno a capo nell'opzione o vengono tagliate dal browser: da guardare nel QA.

Gli altri talenti con brandish (Banner Twirl, Banner's Inspiration, Defiant Banner, Rallying Banner, Quickening Banner, Standard-Bearer's Sacrifice) non hanno tasti né spunte nell'app (`has…` mai usati fuori da `commanderSimpleFeats.ts`), quindi non serve il filtro. È coerente con le Decisioni del report.

## Regole verificate

- Commander's Banner (JSON): posizioni ammesse; aura «as long as your banner is visible and in your possession»; «pause or resume».
- Brandish (Battlecry!, riquadro dei termini, p. 24-25): «holding your banner in one hand or wielding a weapon it is attached to».
- Plant Banner (JSON): segnali solo uditivi a stendardo piantato; rimozione da parte di un nemico = nessun beneficio fino al recupero, coperta da «Riposto o perso».
- Commander Dedication (JSON): «You gain a commander's banner… 30-foot aura for the purposes of using your tactics».
- Pennant of Victory (JSON): tratto brandish.
- AoN e forum Paizo (thread su Plant Banner e brandish): le tattiche con brandish non si usano a stendardo piantato.

## Confronto con il report del delegato

- Dichiarato e fatto: tabella delle posizioni, aura persa, motivo dell'avviso, Vessillo, compatibilità con `bannerPlanted`, invariante del livello, test.
- Fatto ma non detto: il riquadro di stato ora si vede anche per la Dedizione senza Plant Banner (corretto); il nuovo `select` chiama `recalculateCharacter`, il vecchio tasto no.
- Detto e da rivedere: «Sfoggio» come nome di brandish (B1); scudo dentro «In mano» (C1) non è fra le Decisioni.
- Il rosso preesistente `compositionDuration.test.ts` viene dalla base #767: da verificare nella CI di quella PR, non qui.

## Non verificato

- Nessun test eseguito da me (ramo non in questo worktree); niente browser.
- Aspetto del selettore e lunghezza delle etichette a 375.

## Da ricontrollare nel browser

- I passi 1-7 del report del delegato, IT ed EN, 1440 e 375, con il nome del tratto aggiornato dopo B1.
- 375: il `select` non esce dal riquadro e le opzioni lunghe sono leggibili.
