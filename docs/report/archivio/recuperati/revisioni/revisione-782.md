# Revisione PR #782 (claude/fix-qa265-b) — giro finale

Punta `cf5c6bb0a`, diff contro `19f08b2a3`. Sola lettura. Sonde eseguite in un worktree staccato sulla punta della PR (scratchpad, poi rimosso).

## Esito

**Nessun rilievo alto o medio.** Le correzioni di Conoscenza Automa e dei nomi italiani delle Conoscenze reggono a tutte le schede provate. Restano: un conflitto testuale sicuro con la #777 (due file), 4 rilievi bassi e 2 cosmetici.

Test: `automatonLoreEnhancement`, `loreItalianNames`, `loreAndLanguageLabels`, `skillIncreaseOrder` e le mie 10 sonde → 110/110 verdi (5 file, `maxForks=2`). Suite completa, tsc, lint e guardie non eseguiti (CI / coordinatore).

## Alte
Nessuna.

## Medie
Nessuna.

## Basse

1. **Nomi salvati in italiano prima della PR mostrati in inglese in EN (stampa e piano)**: `printLevels.ts:73` e `levelSections.ts` (aumento e aumento aggiuntivo) chiamano `getLoreLabel(raw, language)` **senza** `normalizeLoreName`. Su una scheda vecchia con `skillIncreases[5] = 'Spionaggio Lore'` la stampa EN dice «Spionaggio Lore» (sonda G; IT dice correttamente «Conoscenza (Spionaggio)»). Il ricalcolo e il menu riaperto invece normalizzano. Rimedio: `getLoreLabel(normalizeLoreName(raw), language)` per i nomi che finiscono in « Lore», cioè quello che fa già `loreDisplayName` (vedi conflitto con la #777: risolvendo il conflitto a favore di `getSkillLabel`/`loreDisplayName` il piano è a posto; la stampa resta da sistemare).
2. **Scelte di potenziamento di un talento non posseduto contano lo stesso** (preesistente, non introdotto qui, ma la nuova regola lo rende visibile): `getEnhancementPicks` controlla che lo slug sia nella lista globale (`enhancementSlugsOf`), non che il PG abbia il talento. Sonda E: senza Conoscenza Automa, «Potenziamento Inferiore» salvato su `automaton-lore` + `arc-expert` mostra ancora la casella dell'abilità con «arc-expert» (nessun grado, perché la regola vive sul talento assente). Sonda H: Superiore con `lesser-augmentation` → `automaton-lore` senza possedere Potenziamento Inferiore → Arcano esperto. Basso: in Foundry la lista si popola solo coi talenti posseduti; qui la scheda deve essere stata costruita e poi modificata.
3. **Doppio potenziamento dello stesso talento** (sonda D): Inferiore su Conoscenza Automa (`arc-expert`) e Superiore su Conoscenza Automa (`cra-expert`) danno entrambi esperto, e la casella del Superiore resta (`["cra-expert","arc-master"]`). Nei dati le aggiunte alla lista hanno `{"not":"enhancement:automaton-lore"}` e la casella del Superiore ha un `nor` sulle scelte già fatte: in Foundry non si arriva a questa scheda. Nell'app ci si arriva solo scegliendo prima al 17° e poi tornando al 9° (le opzioni già prese sono escluse da `featChoiceOptions`), quindi basso; nessuna marcatura «non attiva» però.
4. **Testo inglese riletto come italiano**: dichiarato nel report («Fate» → `Fey Lore`, «Inferno» → `Hell Lore`). Confermo che è un effetto voluto ma nota: «Fate» è una parola inglese comune per una Conoscenza a testo libero (destino), e in EN l'utente vedrà la riga «Fey Lore» senza spiegazione. Accettabile se deciso; altrimenti escludere le parole che sono anche inglesi comuni (Fate, Inferno) dalla ricerca al contrario.

## Cosmetiche

5. `growsWithLevel` (`featSkillEffects.ts:256`) ora è vero per **ogni** `ActiveEffectLike` con `enhancement:` nel predicato, anche quelli che non sono regole di grado (le due aggiunte `flags.system.automaton.enhancements.*` di Conoscenza Automa, Resistenza Magica…). Innocuo (`applyRuleSkillRanks` li scarta su `resolveSkillRankPath`), ma la funzione e il suo commento parlano di «rank rule»: basterebbe controllare `SKILL_RANK_PATH` nel nuovo ramo.
6. `featPlanChoices.ts:395`: commento in italiano in un file con commenti in inglese («Il grado si legge sempre senza questo talento…»).

Nota di tempo: il caso «scheda QA Q09» di `automatonLoreEnhancement.test.ts` impiega ~13 s (due giri completi del piano su una scheda di 17°): entra nella suite principale, non nell'isolata.

## Schede provate (reggono, una riga ciascuna)

- Guerriero Automa 17°, aumento su Arcano al 7°, Inferiore al 9° su `arc-expert`: Arcano esperto (non maestro), la voce è segnata «non attiva» e si offre «maestro» → la regola non viene applicata prima del 9° (sonda A). Stessa scheda al livello 8: esperto dall'aumento (A2).
- `arc-master` con aumento al 3° e aumento al 15° su Arcano: leggendario (B).
- Mago (Arcano dalla classe), Inferiore `arc-expert`: Arcano esperto, Artigianato addestrato (C).
- Riconfigurazione di Inferiore su Resistenza Magica con `arc-expert` rimasto all'indice 1: Arcano addestrato, la sotto-scelta di Resistenza Magica («all») si legge ancora (I).
- Conoscenza Automa presa in un posto più alto (13°) di Inferiore (9°): `characterWithoutEntry` alzato al 13°, aumenti fino al 12° compresi: giusto, il potenziamento esiste solo dal 13°.
- Superiore: la casella resta col proprio valore anche se il `nor` del predicato fallisce sulla scheda intera (salvato → mostrato).
- Lista minore del Superiore contata solo con `lesser-augmentation` nella prima casella: l'ordine dei ChoiceSet nel JSON lo garantisce (indice 0 prima di 1).
- `normalizeLoreName`: «Conoscenza (Guerra) Lore», «Conoscenza dei Non Morti», «Conoscenza Proibita» (→ «Proibita Lore»), «Elfi»/«Elf» (stessa riga), «Pesca», «Arte», «Legge», «Teatro», «Accademia», «Mercanti» (testo libero, invariato), «Lore», «Lore (Warfare)» (→ «Lore», preesistente) (sonda F).
- `canonicalLoreSubject` ora passa da `normalizeLoreName`: il selettore è minuscolo, quindi il cambio di maiuscole non cambia nulla; «Conoscenza (Gelato)» ora mira la riga «Gelato Lore» (prima `conoscenza-gelato`): miglioramento.
- `increaseSkill` normalizza solo nomi che finiscono in « lore»: le abilità base non passano di lì.
- Apostrofi: «Hell's Rebels» → «Hell'S Rebels Lore» — **preesistente** (`\b\w` di `normalizeLoreName`), confronti in minuscolo, solo estetico.

## Conflitti con la PR #777 (claude/fix-qa265-f, da unire prima)

`git merge-tree origin/claude/fix-qa265-f cf5c6bb0a`: **due conflitti testuali**, gli altri file si fondono da soli.

1. **`src/components/desktop/levelSections.ts`** — conflitto sicuro. La #777 introduce `getSkillLabel` (base → `getName`, Conoscenza → `loreDisplayName`) e la usa per aumento, aumento aggiuntivo e abilità da Intelligenza; la #782 cambia le stesse due righe con `getLoreLabel`. Risoluzione consigliata: **tenere `getSkillLabel` della #777** e togliere dalla #782 l'import `getLoreLabel` di `knownLore` (resterebbe inutilizzato → lint). `loreDisplayName` = `normalizeLoreName` + `getLoreNameIt`, quindi con la nuova `normalizeLoreName` della #782 copre anche il rilievo basso 1 per il piano. I test `piano mobile (it/en)` di `loreItalianNames.test.ts` vanno rilanciati dopo la fusione (`'Espionage Lore'` → `loreDisplayName` → «Conoscenza (Spionaggio)» / «Espionage Lore»: dovrebbero restare verdi).
2. **`src/utils/featPlanChoices.ts`** — conflitto solo sulla riga di import da `./featChoiceParsing` (la #777 aggiunge `fitsCantripChoice`, la #782 `isUnpickedEnhancement`): tenere entrambi. Gli altri blocchi (#777 righe ~336 e ~568, #782 ~233, ~307, ~395) non si toccano. Nota: la #777 ha uno spazio mancante (`LORE_SUBCATEGORY_PROMPT,FAVORED_TERRAINS`), da sistemare nella risoluzione.
3. `featChoiceParsing.ts`, `featSkillEffects.ts`: fusione automatica (zone diverse). `printLevels.ts` e `translations.ts`: **non** toccati dalla #777 (il brief li indicava). Interazione semantica: `fallbackFeatChoiceLabel(..., isLore)` della #777 traduce il testo salvato con `getLoreNameIt`; con la #782 il testo salvato nelle scelte resta quello scritto («Spionaggio»), quindi in IT mostra «Spionaggio» e in EN pure «Spionaggio» (non «Espionage»): coerente con «si normalizza in lettura», ma in EN il nome scritto in italiano resta italiano nell'etichetta della scelta. Basso, fuori da entrambe le PR.

## Confronto col report del delegato (`docs/report/fix-qa265-b.md`)

- Quello che dichiara, il codice lo fa: cause, file, tabella dei casi, decisioni sui doppioni (verificato `NOT_CANONICAL_LORE_SUBTYPES` e «primo vince»), limiti dichiarati (scelte salvate altrove col nome italiano, «Lore: X» della Giunzione, preselezione del menu senza test).
- Non detto nel report: il ramo di stampa/piano non normalizza i nomi vecchi in italiano (basso 1); `growsWithLevel` prende anche regole non di grado (cosmetico 5); le scelte di potenziamento di talenti non posseduti (basso 2, preesistente).
- Il report dice «nessuna stringa nuova»: confermato.

## Gemini

`gemini-782-finale.txt` vuoto al momento della chiusura: nessun rilievo da giudicare.
