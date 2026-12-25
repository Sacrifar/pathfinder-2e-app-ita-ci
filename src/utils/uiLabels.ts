type TFn = (key: string) => string;

/** Localized short ability label (STR/FOR...), handling "free" and "dex or str" style boosts. */
export function abilityLabel(t: TFn, raw: string): string {
    const lower = String(raw).toLowerCase();
    if (lower === 'free') return t('abilities.free');
    const parts = lower.split(/[\s-]+or[\s-]+/);
    const word = t('common.or');
    return parts.map(p => {
        const k = 'stats.' + p.trim();
        const v = t(k);
        return v === k ? p.toUpperCase() : v;
    }).join(` ${word} `);
}

/** Localized label via `label.<slug>` keys, falling back to capitalised English. */
export function genericLabel(t: TFn, s: string): string {
    const k = 'label.' + s.toLowerCase().replace(/\s+/g, '-');
    const v = t(k);
    return v === k ? (s ? s.charAt(0).toUpperCase() + s.slice(1) : s) : v;
}
