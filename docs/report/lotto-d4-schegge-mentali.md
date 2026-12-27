# Lotto D4 — Schegge Mentali (Mind Shards) come azione della scheda

## Esito
Mind Shards (Mind Smith, liv. 6, 2 azioni) ha ora una carta sotto la sua riga nel pannello Azioni (stesso schema del Soffio del Draghetto).
Il talento compariva già come azione «virtuale» col solo testo; ora ha dadi, CD e tiri di danno.

## Cosa fa
- Dadi: `ceil(livello/2)d6` mentali, calcolati con `evaluateFormula('ceil(@actor.level/2)')`: 3d6 a liv. 6, 4d6 a 7, 5d6 a 9, 10d6 a 20.
- Tre tasti di danno (TS base): fallito, fallimento critico (doppio), successo (dimezzato). Il TS lo tira il bersaglio: la carta mostra «TS Volontà base, CD X».
- CD = la più alta tra CD di classe e CD degli incantesimi, riusando `getDragonetBreathDC` (senza incantesimi conta solo la CD di classe; contano anche le voci di dedica). La Dedica Mind Smith non crea una CD di classe propria (verificato nel JSON).
- **Revisione #142:** `getDragonetBreathDC` ora considera anche tutte le fonti di `getSpellSources` (classe dei non incantatori puri come il Campione, dediche, devozione, talenti focus, innati, apparizioni), con `getSpellcastingStats({kind:'source'})`: la stessa lista delle intestazioni di FocusSpellsTab/InnateSpellsTab. Vale anche per il Soffio del Draghetto. Il test `dragonetBreath.test.ts` «senza incantesimi» è stato adattato: con il blocco fittizio legendary di un Guerriero la fonte innata del Soffio (derivata dalla competenza base unica) ora conta, come nella scheda. `hasMindShards` ora esclude anche la dedica Mind Smith mancante (`getUnmetDedicationFeats`), come la lista azioni.
- Cono di 15 ft (4,5 m in italiano, `formatDistance`).
- Ricarica: solo promemoria testuale (1 minuto); nessun contatore, nessuna spunta (decisione: nessun sistema di frequenza per minuti esiste per i talenti).
- Compare solo con il talento attivo al livello corrente, riconosciuto per slug e `_id` (`getEffectiveFeats`: sotto il livello, archetipo inattivo o dedica mancante → assente; la voce resta in `feats`).

## File
- Nuovo `src/utils/mindShards.ts` (+ `mindShards.test.ts`)
- Nuovo `src/components/desktop/MindShardsCard.tsx` (+ `MindShardsCard.test.tsx`)
- `src/components/desktop/ActionsPanel.tsx` (aggancio sotto la riga «Mind Shards»)
- `src/i18n/en.ts`, `src/i18n/it.ts` (chiavi `mindShards.*`)
- Nessun CSS toccato: la carta riusa le classi `dragonet-breath-*` (niente «Misure CSS»).

## Comandi
- `npx vitest run src/utils/mindShards.test.ts src/components/desktop/MindShardsCard.test.tsx` (2 fork): 9 test verdi (dadi a 6/7/9/20; CD classe, incantesimi, nessun incantesimo; assente senza talento e sotto il 6°; slug e `_id`; carta con tre tiri).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.

## NON verificato
- Suite completa, `test:isolated`, audit, build: non lanciati (regola delegati, un QA usa il PC).
- Nessuna prova nel browser. Non coperta la scheda mobile: `MobileCharacterSheet` non ha le carte delle azioni (come per il Soffio).

## Da ricontrollare nel browser
- Scheda Mind Smith (dedica + Schegge Mentali) a liv. 6, poi 7 e 9: nel pannello Azioni, sotto «Schegge Mentali», la carta mostra 3d6/4d6/5d6, «TS Volontà base CD X», cono 4,5 m (it) / 15 ft (en).
- Tre tasti: il dado sul tavolo dei dadi è mentale; fallimento critico tira il doppio dei dadi.
- Sotto il 6° livello la carta e la riga non ci sono; risalendo tornano.
- Mago con dedica: la CD mostrata è la maggiore tra CD di classe e incantesimi.

## Decisioni richieste
- Nessuna. (Candidato di pulizia: `getDragonetBreathDC` potrebbe prendere un nome generico, es. `getClassOrSpellDC`.)
