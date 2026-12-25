# Revisione #717: evocazioni da oggetto, secondo giro (claude/fix-evocazioni-oggetti-2, punta 6766748a4)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff rispetto a 14e7623f7 e dizionario degli incantesimi. Non ho lanciato test né `tsc -b`.

**Unione:** la base attuale (2e6f0c988, con la #715) non è ancora nel ramo. `git merge-tree --write-tree origin/lavoro/migliorie-6 6766748a4` è pulito, senza conflitti.

## 1. Bacchetta del Burattino di Cenere rotta
- Una bacchetta rotta o distrutta non è più una fonte (`getSummonItemSources`).
- Fa eccezione quella rotta dal sovraccarico di oggi (`asBeforeOvercharge`), perché il lancio c'è stato: la creatura si può aggiungere fino al riposo, come per le altre bacchette (Decisione 13 della #711). La copia «come prima del sovraccarico» serve solo alla lettura e non si salva.
- **Il mio B1 della #711 è risolto:** il controllo «chi non può lanciare» guarda la riga di questa copia (`castItemKey`). Torna all'oggetto del catalogo solo se la copia non ha una riga sua, come la seconda copia di un cuore incantato. Due Bacchette del Burattino di Cenere con una sola ingannata ora funzionano.

## 2. Oggetto tolto mentre la creatura si carica
- **Controllo** (`isItemSourceGone`), fatto sul personaggio di *adesso*, dopo il caricamento:
  - **fonte da oggetto** (Freccia Vipera, Frammenti, sigilli): deve esserci ancora la stessa fonte, e offrire ancora quella creatura. Così un sigillo spostato su un altro ospite, che cambia animale, blocca. Le fonti da talento (Fearsome Familiar) non sono oggetti e non si controllano;
  - **selettore aperto da una riga:** si controlla quella riga. Per il bastone (`staffRowStillThere`) la riga deve essere ancora evocabile, anche a cariche finite; per l'oggetto del giocatore (`customItemRowStillThere`) deve esserci ancora la sua riga. Un innato proprio non ha oggetti e non blocca;
  - **tra gli «Incantesimi»:** si blocca solo se al clic quella scelta la davano soltanto oggetti e ora non la dà più nessuno. Un incantesimo di classe insieme alla bacchetta non blocca, ed è giusto: la creatura si può comunque evocare.
- **Messaggio:** «L'oggetto non è più disponibile» (`SummonItemGoneError`) vale ora anche per le fonti che consumano (`consumes`), non solo per quelle che spendono.
- **Selettore fuori dalle liste:** in `InnateSpellsTab` e in `StaffSection` sta fuori dall'elenco, così sopravvive alla sparizione dell'ultimo bastone e può dire che l'oggetto non c'è più. Senza bastoni `StaffSection` non disegna nulla, quindi non resta un titolo vuoto.

## 3 e 4. instanceId e Artiglio di Wyrm
Non erano difetti. I test nuovi lo provano: i Frammenti salvati senza `instanceId` si distinguono grazie alla migrazione che già c'è, e l'Artiglio di Wyrm non toglie l'Evoca Drago di classe.

## 5. Nomi nell'Attenuatore
«Raffica di Vento», «Macerie Martellanti», «Flora Rigogliosa» e «Punta Trafiggente» sono i nomi del dizionario degli incantesimi (Gust of Wind, Pummeling Rubble, Flourishing Flora, Impaling Spike) e sono maiuscoli. C'è una guardia sulle 18 note dell'oggetto.

## Voce nuova in `featLevelReaders.audit.test.ts`
`summonPickerLogic.ts` ricalcola le fonti da oggetto con `getActiveFeats(now)`, cioè come `SummonPickerModal.getActiveExtraSummonSources`. Il livello dei talenti, che serve per Ingannare un Oggetto Magico, lo filtra `getEffectiveFeats` dentro le funzioni chiamate. La voce di tipo «callee» con quel motivo è giusta e non nasconde una lettura grezza dei talenti.

## Decisione 6 (telefono): va bene così, nessun avviso
- **Quando succede:** solo se l'oggetto sparisce dalla scheda *nell'istante* in cui la creatura si carica (cioè per sincronizzazione), e se quell'oggetto era l'unico motivo della linguetta Compagni. A mano non si riproduce.
- **Cosa vede il giocatore:** la scheda torna a «Build», il selettore si chiude e la creatura non c'è. È proprio il risultato giusto, perché l'oggetto non c'è più. La linguetta sparita mostra già che l'oggetto non c'è, e manca solo la frase.
- **Il costo dell'alternativa:** tenere la linguetta finché il selettore è aperto cambierebbe il comportamento delle linguette del telefono per un caso quasi impossibile.

Per il giocatore al tavolo non serve altro.

## Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io.
- **Browser:** le ricette 1-7 restano al QA. Il caso dell'oggetto tolto durante il caricamento lo coprono solo i test.
