import type { CastItemDef, ItemSpellCategory } from './define';

/** Talismans: affixed like spellhearts (utils/spellheartAffix.ts), and consumed when activated (GM Core, «Talismans») */

const SPELLS = {
    rewriteMemory: 'FhOaQDTSnsY7tiam', dragonBreath: 'JcobNl4iE9HmMYtE', invisibility: 'XXqE1eY3w3z6xJCB', dropDead: 'scTRIrTfXquVYHGw',
    heroism: 'KqvqNAfGIE5a9wSv', fly: 'A2JfEKe6BZcTG1S8', dispelMagic: '9HpwDN4MYQJnW0LG', sanctuary: '8xRzLhwGL7Dgy3EZ',
};

/** One activation, then the talisman is gone: the frequency is never read */
const talisman = (id: string, name: string, spellId: string, rank: number, note: string, noteIt: string, extra: Partial<Pick<CastItemDef, 'printedStats' | 'needsAffixed'>> = {}): CastItemDef =>
    ({ id, name, casts: [{ spellId, rank, frequency: 'daily' }], consumed: true, note, noteIt, ...extra });

const badger = (id: string, name: string, rank: number): CastItemDef => talisman(
    id, name, SPELLS.heroism, rank,
    'Free action when you lose the dying condition, while you are wounded: Heroism on you. It ends as soon as you lose the wounded condition.',
    'Azione gratuita quando perdi la condizione Morente, se sei Ferito: Eroismo su di te. Finisce appena perdi la condizione Ferito.',
);

const vial = (id: string, name: string, note: string, noteIt: string): CastItemDef => talisman(id, name, SPELLS.dropDead, 5, note, noteIt);

export const TALISMANS: ItemSpellCategory = {
    items: [
        talisman('5jUIOETCI3QG69cS', 'Amnemonic Charm', SPELLS.rewriteMemory, 4,
            'Free action when you fail to Coerce, Lie, Make an Impression or Request (you must be a master in that skill): Rewrite Memory on one target of the check (Will DC 26); at most 3 minutes of memories.',
            'Azione gratuita quando fallisci per Costringere, Mentire, Fare Buona Impressione o Richiedere (devi essere maestro in quell\'abilità): Riscrivere la Memoria su un bersaglio della prova (su Volontà CD 26); al massimo 3 minuti di ricordi.',
            { printedStats: { dc: 26 } }),
        talisman('3joQBdbHQo66FT6S', 'Dragonclaw Scutcheon', SPELLS.dragonBreath, 8,
            'With the cameo and the trophy of the same dragon also affixed: activating the scutcheon (shield raised) gives immunity to the dragon\'s damage type and one Dragon Breath before the end of your next turn (Reflex DC 35, no Focus Point). Without the other two, burn it with «Use talisman» in the item\'s details.',
            'Con anche il cammeo e il trofeo dello stesso drago applicati: attivando lo scudetto (scudo alzato) hai l\'immunità al tipo di danno del drago e un Soffio di Drago prima della fine del tuo prossimo turno (su Riflessi CD 35, senza Punti Focalizzazione). Senza gli altri due, consumalo con «Usa il talismano» nei dettagli dell\'oggetto.',
            { printedStats: { dc: 35 }, needsAffixed: ['CkrsPua4g1IlcBO0', 'EmnU1xFDutJ70HaI'] }),
        talisman('FrbvejTNfS5fep9f', 'Fade Band', SPELLS.invisibility, 2,
            'Reaction when an attack misses you (you must be trained in Stealth): Invisibility on you.',
            'Reazione quando un attacco ti manca (devi essere addestrato in Furtività): Invisibilità su di te.'),
        vial('RtU28UqJuqJQMJym', 'False Death Vial',
            'Free action when damage would reduce you to 0 Hit Points (unarmored): you stay at 1 Hit Point, wounded increases by 1, Drop Dead on you and you move to a clear space within 30 feet.',
            'Azione gratuita quando un danno ti porterebbe a 0 Punti Ferita (senza armatura): resti a 1 Punto Ferita, Ferito aumenta di 1, Stramazzare su di te e ti sposti in uno spazio libero entro 9 m.'),
        vial('FZxrYMcH0uH617EQ', 'False Death Vial (Greater)',
            'Free action when damage would reduce you to 0 Hit Points (unarmored): you stay at 1 Hit Point, wounded increases by 1, Drop Dead on you and you teleport to a space you see within 120 feet, with up to one creature in contact.',
            'Azione gratuita quando un danno ti porterebbe a 0 Punti Ferita (senza armatura): resti a 1 Punto Ferita, Ferito aumenta di 1, Stramazzare su di te e ti teletrasporti in uno spazio che vedi entro 36 m, con al massimo una creatura a contatto.'),
        talisman('dmQAN56aMro0gecx', 'Ghost Dust', SPELLS.invisibility, 4,
            '1 action (you must be trained in Stealth): Invisibility on you, then you can Stride or Step.',
            '1 azione (devi essere addestrato in Furtività): Invisibilità su di te, poi puoi Muoverti o fare un Passo.'),
        badger('po9gLNA6GjystED5', 'Snarling Badger (Greater)', 9),
        badger('qnR646Oph1q88RNo', 'Snarling Badger (Lesser)', 3),
        badger('0ySQli0JRrkZySOB', 'Snarling Badger (Moderate)', 6),
        talisman('OCAwJ6CAqS0YkHCU', 'Stormfeather', SPELLS.fly, 4,
            '1 action (you must be an expert in Acrobatics): Fly on you for 1 minute. If you Dismiss it, you are affected by Gentle Landing.',
            '1 azione (devi essere esperto in Acrobazia): Volo su di te per 1 minuto. Se lo interrompi, hai l\'effetto di Atterraggio Dolce.'),
        talisman('dBevXop3G2P3PGjp', 'Vanishing Coin', SPELLS.invisibility, 2,
            'Free action when you roll Stealth for initiative, before rolling (trained in Stealth): Invisibility until the end of your next turn.',
            'Azione gratuita quando stai per tirare Furtività per l\'iniziativa (addestrato in Furtività): Invisibilità fino alla fine del tuo prossimo turno.'),
        talisman('mGIJCGFkBQLkzhTg', 'Dispelling Sliver', SPELLS.dispelMagic, 8,
            'Free action when your Strike damages a target: counteract one spell on it, counteract modifier +29 (every spell on it after a successful Dispelling Slice).',
            'Azione gratuita quando un tuo Colpo danneggia un bersaglio: controbilanci un incantesimo su di esso, modificatore di controbilanciamento +29 (tutti, dopo un Fendente Dissolvente riuscito).'),
        talisman('yO0CjTBpv5O9HhTJ', 'Peacemaker', SPELLS.sanctuary, 1,
            '1 action right after stowing the affixed firearm or crossbow: Sanctuary on you (DC 20) for 1 minute; drawing the weapon ends it.',
            '1 azione subito dopo aver riposto l\'arma da fuoco o la balestra a cui è applicato: Santuario su di te (CD 20) per 1 minuto; se estrai l\'arma finisce.',
            { printedStats: { dc: 20 } }),
        talisman('5KYn9J1Hj4IG3Z0X', 'Snapleaf', SPELLS.invisibility, 2,
            'Reaction when you begin to fall: Gentle Landing and Invisibility for 1 minute or until you stop falling.',
            'Reazione quando cominci a cadere: Atterraggio Dolce e Invisibilità per 1 minuto o finché non smetti di cadere.'),
    ],
    excluded: {},
    otherCasts: {},
    notRows: {
        'Stormfeather → Gentle Landing': 'arriva solo se interrompi il Volo: è parte della stessa attivazione, descritta nella nota',
        'Snapleaf → Gentle Landing': 'stessa attivazione dell\'Invisibilità: una riga sola, il talismano si consuma una volta',
    },
    noRankInText: [
        'Amnemonic Charm → Rewrite Memory', 'False Death Vial → Drop Dead', 'False Death Vial (Greater) → Drop Dead', 'Snarling Badger (Lesser) → Heroism',
        'Stormfeather → Fly', 'Peacemaker → Sanctuary',
    ],
};
