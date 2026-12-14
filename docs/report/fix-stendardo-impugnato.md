# Stendardo del Comandante: dov'è e cosa permette

Ramo `claude/fix-stendardo-impugnato`, sopra la #767 (`07f961fe5`). **Da unire dopo la #767.**

## Esito

Fatto: nella scheda «Stendardo» c'è «Dov'è lo stendardo», predefinito «In mano», per classe (anche seconda classe) e Dedizione.

| Posizione | Aura (+1 paura, tattiche «nell'aura») | Abilità con Sfoggio |
|---|---|---|
| In mano (asta, o arma impugnata) | sì | sì |
| Allo zaino o sullo scudo (in vista) | sì | no |
| Piantato (solo con Pianta Stendardo) | sì | no |
| Sul compagno (solo con Compagno del Comandante) | sì | no |
| Riposto o perso | no | no |

Con «Riposto o perso» l'aura cade: niente +1, niente offerta agli alleati, niente riga nel pannello situazionale. Tornando a un'altra posizione riparte da sola (chi l'aveva sospesa la ritrova sospesa).

## File cambiati e comportamento

- `src/utils/bannerPosition.ts` (nuovo): la posizione di adesso; una che la scheda non ha più (talento sopra il livello) vale «In mano» e torna risalendo. Il vecchio `bannerPlanted` vale «Piantato».
- `src/utils/auraDefaultOn.ts`: lo stendardo «Riposto o perso» non dà l'aura.
- `src/utils/situationalEffects.ts`: in quel caso niente riga `commanders-banner`.
- `src/utils/tacticBannerAura.ts`: `bannerStop` dice il motivo (perso, non in mano, spento); Sfoggio letto dai tratti della tattica.
- `TacticsPanel.tsx`, `WeaponsPanel.tsx`: l'avviso dice il motivo. `TacticUseBlock.tsx` non cambia (usa già `bannerStopsTactic`): tiri e «Spendi» si spengono da soli.
- `CommanderModal.tsx`: il controllo sostituisce il tasto «Pianta/Ritira»; il tasto del Vessillo della Vittoria si spegne fuori dalla mano. `commander-modal.css`: selettore da 44 px.
- `src/types/character.ts`: `commanderTactics.bannerPosition`. `src/i18n/it.ts`, `en.ts`: chiavi nuove.
- `docs/BUG-REGISTRO.md`: riga B772 (B763-B771 sono della #768).
- Dopo la revisione: tratto brandish = «Brandire» (`traitLabel.ts`, avviso, glossario); testo della scheda Stendardo riscritto (l'aura c'è finché lo stendardo è visibile e in possesso); etichette delle posizioni; classi `aura-on`/`aura-off`; tolte le regole CSS rimaste senza uso.

## Nomi da confermare dall'utente

- Brandish (tratto) = «Brandire», deciso dal coordinatore.

## Comandi eseguiti

- `bannerPosition.test.ts` visto rosso prima del codice (8 su 10), poi verde; la spunta del Vessillo rossa prima del suo filtro. Il tasto del Vessillo visto rosso per mutazione (tolto `disabled`, poi rimesso). `TacticBannerNotice.test.tsx` e i casi «+1», «Dedizione», «offerte» sono stati scritti dopo il codice e non visti rossi.
- 316 file di test collegati: un solo rosso, `compositionDuration.test.ts` «sono quelle il cui testo dice…», per le due voci `includesSelf` del Comandante già nella base #767 (questo ramo non tocca né il catalogo né il test).
- `gameDataModuleScan` isolato, `tsc -b`, `npm run lint` (0 errori, 60 avvisi): verdi.

## Misure CSS

Letta la lista «Prima di toccare un CSS» di `CSS-MAPPA.md`. Regole nuove solo in `commander-modal.css`, sotto `.commander-modal-content` (selettore e riga d'avviso). Niente misure nel browser: il selettore dichiara `min-height: 44px` e `width: 100%`; altezza e larghezza a 1440 e 375 px restano da guardare in QA. Il tasto «Pianta/Ritira» che sostituisce non c'è più.

## Cosa NON è verificato

Audit, suite completa, build (li fa la CI); nessuna prova nel browser; 44 px e aspetto del selettore.

## Da ricontrollare nel browser

Tutto a 1440 e 375, IT ed EN. Nomi: Colpire Forte! / Strike Hard!, Scudi Alzati! / Shields Up!, Più Grandi Sono / The Bigger They Are, Stendardo della Vittoria / Pennant of Victory.

1. Comandante di 4° con Colpire Forte! e Scudi Alzati! preparate. Finestra del Comandante → Stendardo: «Dov'è lo stendardo» (Where your banner is) = «In mano (asta, o arma impugnata)» / «In hand (pole, or wielded weapon)»; il selettore è alto almeno 44 px.
2. «Allo zaino o sullo scudo (in vista)» / «On your pack or shield (visible)»: su Colpire Forte! «Brandire: serve lo stendardo in mano» / «Brandish: hold your banner», tasti spenti; Scudi Alzati! senza avviso; nel pannello situazionale la riga dello stendardo resta.
3. «Riposto o perso» / «Stowed or lost»: entrambe le carte «Stendardo riposto o perso: nessuna aura» / «Banner stowed or lost: no aura»; la riga dello stendardo sparisce. Tornando «In mano» avvisi spariti e riga accesa.
4. Con Pianta Stendardo e Compagno del Comandante compaiono «Piantato» e «Sul compagno» / «Planted», «On your companion».
5. Guerriero di 4° con la Dedizione del Comandante e Colpire Forte! preparata: stessi passi 1-3 dalla finestra «Archetipo Comandante».
6. Comandante di 20° con Stendardo della Vittoria: «Allo zaino» spegne «Ottieni i PF temporanei per te» e toglie la spunta del talento dal pannello; accesa prima di cambiare posizione, la spunta resta e si può spegnere.
7. In sessione (login), Comandante con Più Grandi Sono preparata: con «Allo zaino» la carta non si può offrire a un alleato; con «In mano» sì.

## Visto di passaggio

- La #769 tocca `TacticUseBlock.tsx` (tasto «Segnala», che usa `bannerStopsTactic`): prende il blocco senza modifiche. In comune con questo ramo restano solo `it.ts` ed `en.ts` (chiavi diverse).

## Advisor

Tre consultazioni: modello a posizioni; test mancanti e la spunta del Vessillo come secondo accesso; prima, il piano.

## Lezione nuova / Candidato hook

- Candidato hook: `import … from '@testing-library/react'` in un test (lezione già in `docs/lezioni/qa-browser-2.md`) → `react-dom/client` + `act` o `renderToStaticMarkup`.

## Decisioni

- Testi nuovi (IT / EN): «Dov'è lo stendardo», le cinque posizioni, «Brandire: serve lo stendardo in mano», «Stendardo riposto o perso: nessuna aura».
- Scudo: lo stendardo sullo scudo è ammesso (Commander's Banner: «affixed to a weapon or shield you are wielding»), ma il tratto brandish nomina l'asta in una mano o l'arma: lo scudo sta con lo zaino (aura sì, Brandire no).
- La spunta di Stendardo della Vittoria non si accende fuori dalla mano; una già accesa resta (l'effetto dura fino al turno dopo).
- Un salvataggio con «piantato» e Pianta Stendardo ora ferma le tattiche con Sfoggio.
- L'interruttore nel pannello resta «sospendi il +1» (scelta di U per la classe): la perdita dello stendardo passa dalla posizione.
- «Allo zaino, sull'asta» tiene l'aura: il testo lo ammette come posizione («worn affixed to a pole alongside your backpack»).
- Piantato o sul compagno niente Sfoggio: deduzione dal tratto («holding your banner in one hand or wielding a weapon it is attached to»).
- «Allo zaino» c'è sempre; «Piantato» e «Sul compagno» solo col talento.
- I talenti con Sfoggio senza tasto (Roteare, Ispirazione, Sfida, Radunata, Accelerazione, Sacrificio) restano descrittivi; così il resto (Spaventato 1 se rubato, +3 m del compagno, penalità ai nemici).
