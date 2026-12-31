/**
 * Registro nominale degli scarti noti delle etichette e dei testi col glossario (`etichette.test.ts`), con le stesse regole di `eccezioni.ts`: una
 * voce per scarto, firma esatta (i termini inglesi che in italiano non hanno la parola del glossario), `eccezione` = il testo è giusto, `difetto`
 * = errore vero non ancora corretto. Gravità e casi minimi: docs/report/banco-dati.md.
 */
import type { Noto } from './eccezioni';

/** Un gruppo con lo stesso motivo: ogni voce resta nominata, e una corretta diventa rossa da sola */
const gruppo = (tipo: Noto['tipo'], motivo: string, scarto: string[], ...voci: string[]): Record<string, Noto> => Object.fromEntries(voci.map(v => [v, { scarto, tipo, motivo }]));


// ---- Etichette scritte nei sorgenti ----

export const SCARTI_ETICHETTE: Record<string, Noto> = {
    // Eccezioni
    ...gruppo('eccezione', 'è il nome della scheda (creare oggetti), non dell\'abilità', ['Crafting'], 'tabs.crafting'),
    ...gruppo('eccezione', 'esempio di testo libero, non l\'abilità', ['Performance'], 'buff.sourcePlaceholder'),
    ...gruppo('eccezione', 'parola comune: un combattimento come spettacolo', ['Performance'], 'utils/swashbucklerPanache.ts | You treat combat as a performance art, mesmerizing foes with graceful '),
    ...gruppo('eccezione', 'parola comune: il tatuaggio è svuotato di potere', ['Drained'], 'runesmith.tattooDrained'),
    ...gruppo('eccezione', 'parola comune: un oggetto non in vista', ['Concealed'], 'situational.situation.concealed-object', 'utils/monsterRowsIt.ts | to find concealed objects'),
    ...gruppo('eccezione', 'parola comune: le mani legate', ['Restrained'], 'gmCheat.combat.action.grab-an-edge.requirements'),
    ...gruppo('eccezione', 'parola comune: aver studiato', ['trained'], 'components/desktop/CommanderModal.tsx | You approach battle with the knowledge that tactics and strategy are e'),
    ...gruppo('eccezione', 'parola comune: la tempesta infuria', ['Rage'], 'utils/oracleMystery.ts | Wind, waves, and storms rage at your beck and call.'),
    ...gruppo('eccezione', '«un\'azione singola o gratuita»: la parola «azione» non si ripete', ['free action'], 'gmCheat.combat.action.ready.summary'),
    ...gruppo('eccezione', 'gli argomenti di Sapienza sono elencati da soli', ['Lore'], 'utils/monsterRowsIt.ts | any one subcategory related to their job, such as alcohol lore, baking'),
    ...gruppo('eccezione', '«danni persistenti» è nella parte calcolata (`persistentDamageIt`)', ['persistent'],
        'utils/monkStrikeAlterations.ts | +{} persistent {} damage (×2 on a critical hit), taken at the end of t', 'utils/weaponOptionalModifiers.ts | +{} persistent {} damage{}{}, taken at the end of the target\'s turns: '),
    ...gruppo('eccezione', 'l\'immunità è detta per esteso («non possono nausearla di nuovo»)', ['immunity'], 'utils/weaponNotes.ts | A creature you grab or restrain attempts a DC {} Fortitude save: on a '),
    ...gruppo('eccezione', 'l\'italiano riassume la runa e non riporta quel pezzo', ['attack roll'], 'data/weaponRunes.ts | Activate R (concentrate, mental), when you damage a creature it must s', 'data/weaponRunes.ts | A spell reservoir rune creates a pool of eldritch energy within the et'),
    ...gruppo('eccezione', 'l\'italiano riassume la runa e non riporta quel pezzo', ['counteract'], 'data/weaponRunes.ts | This rune makes a weapon capable of impossible offense and defense. Th'),
    ...gruppo('eccezione', 'l\'italiano riassume la runa e non riporta quel pezzo', ['Fleeing'], 'data/weaponRunes.ts | This rune prevents enemies from escaping your grasp by Fleeing to othe'),
    ...gruppo('eccezione', 'Strength è nel nome dell\'effetto di Foundry in coda al testo («Trudd\'s Strength»)', ['Strength'], 'data/weaponRunes.ts | This filigree depiction of a warhammer in front of a kite-shaped shiel'),
    ...gruppo('eccezione', 'parola comune: le schegge girano alla solita velocità', ['Speed'], 'data/weaponRunes.ts | A serrating weapon\'s bladed edge separates into jagged, swirling shard'),
};

// ---- Descrizioni del catalogo ----

export const SCARTI_TERMINI_TESTI: Record<string, Noto> = {
    // Eccezioni
    ...gruppo('eccezione', 'parola comune: l\'impegno dell\'alleanza', ['Dedication'], 'backgrounds/fFnQ4mH2ZOdGDsn5 Envoy\'s Alliance'),
    ...gruppo('eccezione', 'parola comune: i primi tempi da ladra', ['Thievery'], 'equipment/Rup7OOQ8aQi3sdZr Magnet Coin'),
    ...gruppo('eccezione', 'il tipo è nell\'annotazione `@Damage[16d6[mental]]`, che l\'app scrive da sé', ['danno mental'], 'spells/MJx7DmjsWYzDZ3a4 Phantasmagoria'),
    ...gruppo('eccezione', 'la condizione è un collegamento, che l\'app scrive da sé', ['Dazzled'], 'equipment/TIq0xuvRpIdPglsA Alghollthu Whip'),
    ...gruppo('eccezione', '«resistente ai danni»: stessa regola', ['resistance'], 'equipment/aOFly4vZu24x85b0 Eldritch Flare'),
    ...gruppo('eccezione', 'un arco riflesso (la forma dell\'arco)', ['Reflex'], 'equipment/0E9ADJkQUVsz7A4G Gakgung'),
    ...gruppo('eccezione', 'parola comune: forza d\'animo', ['Fortitude'], 'equipment/RdVXWMxgvs8WmrXH Shield of Mental Fortitude', 'actions/KofrLYBif2QKyiqe Unwavering Resilience'),
    ...gruppo('eccezione', 'parola comune: la bravura di un artigiano', ['Crafting'], 'equipment/YeSWRltYzLYBUJbN Passage Pane'),
    ...gruppo('eccezione', 'parola comune: un modo di fare goffo', ['Clumsy'], 'equipment/kd4iBsB3pLkc0Lfc The Fool'),
};

/** Lettere accentate diventate «?» nel sorgente */
export const ACCENTI_ROVINATI: Record<string, Noto> = {};
