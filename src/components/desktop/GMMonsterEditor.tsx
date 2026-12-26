import { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { monsterNumberFields, monsterTextFields, monsterSizes, monsterRarities, monsterActionCosts } from '../../data/gmMonsters';
import type { GMMonster, MonsterAttack } from '../../data/gmMonsters';
import { isArchiveCopy, shownMonsterName } from '../../utils/summonLocalization';

export const DAMAGE_TYPE_CANONICAL: Record<string, string> = {
    tagliente: 'tagliente',
    slashing: 'tagliente',
    perforante: 'perforante',
    piercing: 'perforante',
    contundente: 'contundente',
    bludgeoning: 'contundente',
    fuoco: 'fuoco',
    fire: 'fuoco',
    freddo: 'freddo',
    gelo: 'freddo',
    cold: 'freddo',
    elettricità: 'elettricità',
    electricity: 'elettricità',
    acido: 'acido',
    acid: 'acido',
    sonoro: 'sonoro',
    sonic: 'sonoro',
    veleno: 'veleno',
    poison: 'veleno',
    mentale: 'mentale',
    mental: 'mentale',
    forza: 'forza',
    force: 'forza',
    spirituale: 'spirituale',
    spirito: 'spirituale',
    spirit: 'spirituale',
    vitalità: 'vitalità',
    vitale: 'vitalità',
    vitality: 'vitalità',
    vuoto: 'vuoto',
    void: 'vuoto',
    sanguinamento: 'sanguinamento',
    bleed: 'sanguinamento',
    precisione: 'precisione',
    precision: 'precisione'
};

export const DAMAGE_TYPE_OPTIONS = [
    { value: 'tagliente', labelIt: 'Tagliente', labelEn: 'Slashing' },
    { value: 'perforante', labelIt: 'Perforante', labelEn: 'Piercing' },
    { value: 'contundente', labelIt: 'Contundente', labelEn: 'Bludgeoning' },
    { value: 'fuoco', labelIt: 'Fuoco', labelEn: 'Fire' },
    { value: 'freddo', labelIt: 'Freddo', labelEn: 'Cold' },
    { value: 'elettricità', labelIt: 'Elettricità', labelEn: 'Electricity' },
    { value: 'acido', labelIt: 'Acido', labelEn: 'Acid' },
    { value: 'sonoro', labelIt: 'Sonoro', labelEn: 'Sonic' },
    { value: 'veleno', labelIt: 'Veleno', labelEn: 'Poison' },
    { value: 'mentale', labelIt: 'Mentale', labelEn: 'Mental' },
    { value: 'forza', labelIt: 'Forza', labelEn: 'Force' },
    { value: 'spirituale', labelIt: 'Spirituale', labelEn: 'Spirit' },
    { value: 'vitalità', labelIt: 'Vitalità', labelEn: 'Vitality' },
    { value: 'vuoto', labelIt: 'Vuoto', labelEn: 'Void' },
    { value: 'sanguinamento', labelIt: 'Sanguinamento', labelEn: 'Bleed' },
    { value: 'precisione', labelIt: 'Precisione', labelEn: 'Precision' },
    { value: 'custom', labelIt: 'Altro / Personalizzato...', labelEn: 'Other / Custom...' }
] as const;

export const DIE_TYPES = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'] as const;

export interface SecondaryDamage {
    hasDice: boolean;
    diceCount: number;
    dieType: string;
    damageType: string;
    riderEffect: string;
    customType?: string;
}

export interface ParsedFullDamage {
    primary: {
        diceCount: number;
        dieType: string;
        modifier: number;
        modifierSpaces?: [string, string];
        damageType: string;
        customType?: string;
    };
    secondary: SecondaryDamage[];
}

export function parseFullDamage(damageStr: string): { parsed: ParsedFullDamage; isStandard: boolean; customText: string } {
    if (!damageStr || !damageStr.trim()) {
        return {
            parsed: {
                primary: { diceCount: 1, dieType: 'd8', modifier: 0, damageType: 'tagliente' },
                secondary: []
            },
            isStandard: true,
            customText: ''
        };
    }
    const trimmed = damageStr.trim();

    // Split on secondary damage/effect separator: " più ", " plus ", or " + " (with spaces around)
    const spaced = /^(\d+d\d+)(\s*)([+-])(\s*)(\d+)\b/i.exec(trimmed);
    const compact = spaced ? spaced[1] + spaced[3] + spaced[5] + trimmed.slice(spaced[0].length) : trimmed;
    const parts = compact.split(/\s+(?:più|plus|\+)\s+/i);
    const primStr = parts[0] || '';
    const secParts = parts.slice(1);

    const primMatch = primStr.match(/^(\d+)(d4|d6|d8|d10|d12|d20)(?:([+-]\d+))?(?:\s+([a-zA-Zà-úÀ-Ú]+))?$/i);
    if (!primMatch) {
        return {
            parsed: {
                primary: { diceCount: 1, dieType: 'd8', modifier: 0, damageType: 'tagliente' },
                secondary: []
            },
            isStandard: false,
            customText: damageStr
        };
    }

    const rawPrimType = (primMatch[4] || '').toLowerCase();
    const primCanonical = DAMAGE_TYPE_CANONICAL[rawPrimType] ?? 'custom';

    const secondary: SecondaryDamage[] = [];
    for (const secStr of secParts) {
        if (!secStr.trim()) continue;
        // Multi-word types (e.g. "persistent bleed") are a single literal, not a rider.
        const secMatch = secStr.match(/^(\d+)(d4|d6|d8|d10|d12|d20)(?:\s+(.+?))?(?:\s+(?:e|and)\s+(.+))?$/i);
        if (secMatch) {
            const type = secMatch[3] ?? '';
            const secCanonical = DAMAGE_TYPE_CANONICAL[type.toLowerCase()] ?? 'custom';
            secondary.push({
                hasDice: true,
                diceCount: parseInt(secMatch[1], 10) || 1,
                dieType: secMatch[2].toLowerCase(),
                damageType: secCanonical,
                ...(secCanonical === 'custom' && { customType: type }),
                riderEffect: secMatch[4] ?? ''
            });
        } else {
            secondary.push({
                hasDice: false,
                diceCount: 1,
                dieType: 'd6',
                damageType: 'fuoco',
                riderEffect: secStr.trim()
            });
        }
    }

    return {
        parsed: {
            primary: {
                diceCount: parseInt(primMatch[1], 10) || 1,
                dieType: primMatch[2].toLowerCase(),
                modifier: primMatch[3] ? parseInt(primMatch[3], 10) : 0,
                ...(spaced && (spaced[2] || spaced[4]) && { modifierSpaces: [spaced[2], spaced[4]] as [string, string] }),
                damageType: primCanonical,
                ...(primCanonical === 'custom' && { customType: primMatch[4] ?? '' })
            },
            secondary
        },
        isStandard: true,
        customText: ''
    };
}

export function formatFullDamage(parsed: ParsedFullDamage, language: string): string {
    const { primary, secondary } = parsed;
    const [before, after] = primary.modifierSpaces ?? ['', ''];
    const modStr = primary.modifier ? before + (primary.modifier > 0 ? '+' : '-') + after + Math.abs(primary.modifier) : '';
    let primTypeName = primary.customType ?? '';
    if (primary.damageType !== 'custom') {
        const opt = DAMAGE_TYPE_OPTIONS.find(o => o.value === primary.damageType);
        primTypeName = opt ? (language === 'it' ? opt.labelIt.toLowerCase() : opt.labelEn.toLowerCase()) : primary.damageType;
    }
    const primPart = `${primary.diceCount}${primary.dieType}${modStr}${primTypeName ? ` ${primTypeName}` : ''}`;

    if (!secondary || secondary.length === 0) {
        return primPart.trim();
    }

    const plusWord = language === 'it' ? 'più' : 'plus';
    const andWord = language === 'it' ? 'e' : 'and';

    const secParts = secondary.map(sec => {
        if (sec.hasDice) {
            let secTypeName = sec.customType ?? '';
            if (sec.damageType !== 'custom') {
                const opt = DAMAGE_TYPE_OPTIONS.find(o => o.value === sec.damageType);
                secTypeName = opt ? (language === 'it' ? opt.labelIt.toLowerCase() : opt.labelEn.toLowerCase()) : sec.damageType;
            }
            let text = `${sec.diceCount}${sec.dieType}${secTypeName ? ` ${secTypeName}` : ''}`;
            if (sec.riderEffect && sec.riderEffect.trim()) {
                text += ` ${andWord} ${sec.riderEffect.trim()}`;
            }
            return text;
        } else if (sec.riderEffect && sec.riderEffect.trim()) {
            return sec.riderEffect.trim();
        }
        return '';
    }).filter(Boolean);

    if (secParts.length === 0) {
        return primPart.trim();
    }

    return `${primPart} ${plusWord} ${secParts.join(` ${plusWord} `)}`.trim();
}

// Only enter guided mode when formatting reproduces the original text exactly.
// In particular an English archive copy stays English even when the controls are Italian.
function guidedDamage(text: string, language: string) {
    const { parsed, isStandard } = parseFullDamage(text);
    if (!isStandard || parsed.secondary.some(sec => sec.customType && /[^\p{L} -]/u.test(sec.customType))) return null;
    const source = [language, language === 'it' ? 'en' : 'it'].find(lang => !text || formatFullDamage(parsed, lang) === text);
    if (!source) return null;
    return { text, source, parsed, keys: parsed.secondary.map((_, i) => i), nextKey: parsed.secondary.length };
}

// Draft strings allow a lone minus and an empty field while editing. Only integers reach the monster.
function IntegerField({ value, onValue, ...props }: React.InputHTMLAttributes<HTMLInputElement> & {
    value: number; onValue: (value: number) => void;
}) {
    const [draft, setDraft] = useState<string>();
    const min = Number(props.min ?? -Infinity);
    const signed = min < 0;
    return <input {...props} type={signed ? 'text' : 'number'} inputMode={signed ? 'text' : 'numeric'}
        value={draft ?? value}
        onFocus={event => event.currentTarget.select()}
        onMouseDown={event => {
            if (event.button !== 0 || document.activeElement === event.currentTarget) return;
            event.preventDefault();
            event.currentTarget.focus();
        }}
        onKeyDown={event => {
            if (!signed) return;
            if (event.key === '-') {
                event.preventDefault();
                setDraft('-');
            } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault();
                const next = (Number(draft ?? value) || 0) + (event.key === 'ArrowUp' ? 1 : -1);
                if (!Number.isSafeInteger(next)) return;
                setDraft(String(next));
                onValue(next);
            }
        }}
        onChange={event => {
            const input = event.target.value;
            // Mobile keyboards may send only an input event, with the sign after the old digit.
            const raw = signed && /[-−]/.test(input) && input.replace(/[-−]/, '') === String(draft ?? value)
                && (value === 0 || !/^[-−]/.test(input))
                ? '-' : input.replace('−', '-');
            if (!/^-?\d*$/.test(raw)) return;
            if (raw === '-' || !raw) { setDraft(raw); return; }
            const number = Number(raw);
            if (!Number.isSafeInteger(number) || number < min) return;
            setDraft(raw);
            onValue(number);
        }}
        onBlur={() => {
            if (draft === '' || draft === '-') onValue(Math.max(0, min));
            setDraft(undefined);
        }} />;
}

// Keys belong to the editing session, never to the saved monster.
function useRowKeys(length: number) {
    const [stored, setKeys] = useState(() => Array.from({ length }, (_, i) => i));
    let keys = stored;
    // A sync can grow or shrink a list without using the local add/remove handlers.
    if (keys.length !== length) {
        const next = (keys[keys.length - 1] ?? -1) + 1;
        keys = keys.length > length ? keys.slice(0, length)
            : [...keys, ...Array.from({ length: length - keys.length }, (_, i) => next + i)];
        setKeys(keys);
    }
    return {
        keys,
        add: () => setKeys(current => [...current, (current[current.length - 1] ?? -1) + 1]),
        remove: (index: number) => setKeys(current => current.filter((_, i) => i !== index)),
    };
}

function AttackEditorItem({
    attack,
    language,
    t,
    onUpdate,
    onRemove
}: {
    attack: MonsterAttack;
    language: string;
    t: (key: string) => string;
    onUpdate: (updated: Partial<MonsterAttack>) => void;
    onRemove: () => void;
}) {
    const [draft, setDraft] = useState(() => guidedDamage(attack.damage, language));
    const [manual, setManual] = useState(!draft);
    const [warning, setWarning] = useState(false);
    const guide = draft?.text === attack.damage ? draft : guidedDamage(attack.damage, language);
    const manualMode = manual || !guide;
    const toggleMode = () => {
        if (!manualMode) { setManual(true); return; }
        const next = guidedDamage(attack.damage, language);
        setWarning(!next);
        if (next) { setDraft(next); setManual(false); }
    };

    // The string sent to storage is not the draft. It omits empty rows and trailing spaces.
    const update = (parsed: ParsedFullDamage, keys = guide!.keys, nextKey = guide!.nextKey) => {
        const text = formatFullDamage(parsed, guide!.source);
        setDraft({ text, source: guide!.source, parsed, keys, nextKey });
        onUpdate({ damage: text });
    };
    const handleUpdatePrimary = (partial: Partial<ParsedFullDamage['primary']>) => {
        const { parsed } = guide!;
        if (partial.damageType === 'custom' && !parsed.primary.customType) { setManual(true); return; }
        update({ ...parsed, primary: { ...parsed.primary, ...partial } });
    };
    const handleAddSecondary = () => {
        const { parsed, keys, nextKey } = guide!;
        const extra = { hasDice: true, diceCount: 1, dieType: 'd6', damageType: 'fuoco', riderEffect: '' };
        update({ ...parsed, secondary: [...parsed.secondary, extra] }, [...keys, nextKey], nextKey + 1);
    };
    const handleUpdateSecondary = (idx: number, partial: Partial<SecondaryDamage>) => {
        const { parsed } = guide!;
        if (partial.damageType === 'custom' && !parsed.secondary[idx].customType) { setManual(true); return; }
        update({ ...parsed, secondary: parsed.secondary.map((sec, i) => i === idx ? { ...sec, ...partial } : sec) });
    };
    const handleRemoveSecondary = (idx: number) => {
        const { parsed, keys } = guide!;
        update({ ...parsed, secondary: parsed.secondary.filter((_, i) => i !== idx) }, keys.filter((_, i) => i !== idx));
    };

    return (
        <div
            className="gm-attack-card"
            style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-primary)',
                borderRadius: '8px',
                padding: '14px',
                marginBottom: '14px'
            }}
        >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(130px, 100%), 1fr))', gap: '12px', marginBottom: '12px', alignItems: 'end' }}>
                <label style={{ margin: 0 }}>
                    <span style={{ fontSize: '0.8rem', color: '#9ca3af', fontWeight: 600 }}>{t('gm.attackName')}</span>
                    <input
                        placeholder={language === 'it' ? "es. Fauci, Spada d'Arme" : 'e.g. Jaws, Longsword'}
                        value={attack.name}
                        onChange={e => onUpdate({ name: e.target.value })}
                    />
                </label>
                <label style={{ margin: 0 }}>
                    <span style={{ fontSize: '0.8rem', color: '#9ca3af', fontWeight: 600 }}>{t('gm.bonus')}</span>
                    <IntegerField
                        placeholder="0"
                        value={attack.bonus}
                        onValue={bonus => onUpdate({ bonus })}
                    />
                </label>
                <label style={{ margin: 0 }}>
                    <span style={{ fontSize: '0.8rem', color: '#9ca3af', fontWeight: 600 }}>{t('gm.traits')}</span>
                    <input
                        placeholder={language === 'it' ? 'es. agile, accurata' : 'e.g. agile, finesse'}
                        value={attack.traits}
                        onChange={e => onUpdate({ traits: e.target.value })}
                    />
                </label>
            </div>

            {/* Damage Builder Box */}
            <div style={{ background: 'rgba(0, 0, 0, 0.3)', border: '1px solid rgba(212, 154, 55, 0.3)', borderRadius: '6px', padding: '10px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f6c968', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        <Icon name="explosion" /> {t('gm.damage')}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>{t('gm.damagePreview')}:</span>
                        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f6c968', background: 'rgba(212, 154, 55, 0.15)', border: '1px solid rgba(212, 154, 55, 0.4)', padding: '2px 8px', borderRadius: '4px' }}>
                            {attack.damage || '—'}
                        </span>
                        <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ fontSize: '0.72rem', padding: '2px 6px', color: '#60a5fa' }}
                            onClick={toggleMode}
                            title={manualMode ? t('gm.damageGuided') : t('gm.damageFreeText')}
                        >
                            {manualMode ? <><Icon name="settings" /> {t('gm.damageGuided')}</> : <><Icon name="edit" /> {t('gm.damageFreeText')}</>}
                        </button>
                    </div>
                </div>

                {warning && <p role="alert">{t('gm.damageManualOnly')}</p>}
                {manualMode ? (
                    <input
                        type="text"
                        placeholder={language === 'it' ? 'es. 1d8+4 tagliente' : 'e.g. 1d8+4 slashing'}
                        value={attack.damage}
                        onChange={e => { setWarning(false); onUpdate({ damage: e.target.value }); }}
                    />
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {/* Primary Damage Row */}
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                            {/* Number of dice */}
                            <label style={{ margin: 0, minWidth: '55px', flex: '0 0 auto' }}>
                                <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{t('gm.diceCount')}</span>
                                <IntegerField
                                    min="1"
                                    max="30"
                                    style={{ width: '60px', textAlign: 'center', fontWeight: 'bold' }}
                                    value={guide.parsed.primary.diceCount}
                                    onValue={diceCount => handleUpdatePrimary({ diceCount })}
                                />
                            </label>

                            {/* Die type */}
                            <label style={{ margin: 0, minWidth: '75px', flex: '0 0 auto' }}>
                                <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{t('gm.dieType')}</span>
                                <select
                                    style={{ width: '75px', fontWeight: 'bold' }}
                                    value={guide.parsed.primary.dieType}
                                    onChange={e => handleUpdatePrimary({ dieType: e.target.value })}
                                >
                                    {DIE_TYPES.map(d => (
                                        <option key={d} value={d}>{d}</option>
                                    ))}
                                </select>
                            </label>

                            {/* Modifier */}
                            <label style={{ margin: 0, minWidth: '70px', flex: '0 0 auto' }}>
                                <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{t('gm.damageMod')} (+/-)</span>
                                <IntegerField
                                    placeholder="0"
                                    style={{ width: '70px', textAlign: 'center' }}
                                    value={guide.parsed.primary.modifier}
                                    onValue={modifier => handleUpdatePrimary({ modifier })}
                                />
                            </label>

                            {/* Damage type dropdown */}
                            <label style={{ margin: 0, minWidth: '150px', flex: '1 1 150px' }}>
                                <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{t('gm.damageType')}</span>
                                <select
                                    value={guide.parsed.primary.damageType}
                                    onChange={e => handleUpdatePrimary({ damageType: e.target.value })}
                                >
                                    {DAMAGE_TYPE_OPTIONS.map(opt => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.value === 'custom' && guide.parsed.primary.customType || (language === 'it' ? opt.labelIt : opt.labelEn)}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            {/* Add secondary damage button when collapsed (no secondaries yet) */}
                            {guide.parsed.secondary.length === 0 && (
                                <button
                                    type="button"
                                    className="btn btn-ghost gm-add-secondary-btn"
                                    style={{
                                        fontSize: '0.78rem',
                                        padding: '6px 10px',
                                        color: '#d49a37',
                                        border: '1px dashed rgba(212, 154, 55, 0.45)',
                                        borderRadius: '4px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        background: 'rgba(212, 154, 55, 0.08)'
                                    }}
                                    onClick={handleAddSecondary}
                                    title={t('gm.addSecondaryDamage')}
                                >
                                    <Icon name="plus" /> {t('gm.addSecondaryDamage')}
                                </button>
                            )}
                        </div>

                        {/* List of Extra / Secondary Damages */}
                        {guide.parsed.secondary.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {guide.parsed.secondary.map((sec, secIdx) => (
                                    <div
                                        key={guide.keys[secIdx]}
                                        style={{
                                            background: 'rgba(212, 154, 55, 0.06)',
                                            border: '1px solid rgba(212, 154, 55, 0.25)',
                                            borderRadius: '6px',
                                            padding: '8px 10px'
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f6c968', textTransform: 'uppercase' }}>
                                                    <Icon name="plus" /> {t('gm.extraDamageNum')} #{secIdx + 1}
                                                </span>
                                                <label style={{ fontSize: '0.75rem', color: '#d1d5db', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={sec.hasDice}
                                                        onChange={e => handleUpdateSecondary(secIdx, { hasDice: e.target.checked })}
                                                    />
                                                    {t('gm.secondaryDice')}
                                                </label>
                                            </div>
                                            <button
                                                type="button"
                                                className="btn btn-ghost"
                                                style={{ fontSize: '0.72rem', color: '#f87171', padding: '1px 6px' }}
                                                onClick={() => handleRemoveSecondary(secIdx)}
                                                title={t('gm.removeSecondary')}
                                            >
                                                <Icon name="close" /> {t('gm.removeSecondary')}
                                            </button>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                                            {sec.hasDice && (
                                                <>
                                                    <label style={{ margin: 0, minWidth: '55px', flex: '0 0 auto' }}>
                                                        <span style={{ fontSize: '0.72rem', color: '#9ca3af' }}>{t('gm.diceCount')}</span>
                                                        <IntegerField
                                                            min="1"
                                                            max="20"
                                                            style={{ width: '60px', textAlign: 'center', fontWeight: 'bold' }}
                                                            value={sec.diceCount}
                                                            onValue={diceCount => handleUpdateSecondary(secIdx, { diceCount })}
                                                        />
                                                    </label>
                                                    <label style={{ margin: 0, minWidth: '75px', flex: '0 0 auto' }}>
                                                        <span style={{ fontSize: '0.72rem', color: '#9ca3af' }}>{t('gm.dieType')}</span>
                                                        <select
                                                            style={{ width: '75px', fontWeight: 'bold' }}
                                                            value={sec.dieType}
                                                            onChange={e => handleUpdateSecondary(secIdx, { dieType: e.target.value })}
                                                        >
                                                            {DIE_TYPES.map(d => (
                                                                <option key={d} value={d}>{d}</option>
                                                            ))}
                                                        </select>
                                                    </label>
                                                    <label style={{ margin: 0, minWidth: '140px', flex: '1 1 140px' }}>
                                                        <span style={{ fontSize: '0.72rem', color: '#9ca3af' }}>{t('gm.damageType')}</span>
                                                        <select
                                                            value={sec.damageType}
                                                            onChange={e => handleUpdateSecondary(secIdx, { damageType: e.target.value })}
                                                        >
                                                            {DAMAGE_TYPE_OPTIONS.map(opt => (
                                                                <option key={opt.value} value={opt.value}>
                                                                    {opt.value === 'custom' && sec.customType || (language === 'it' ? opt.labelIt : opt.labelEn)}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </label>
                                                </>
                                            )}

                                            {/* Special / Rider Effect */}
                                            <label style={{ margin: 0, minWidth: '180px', flex: '1.5 1 180px' }}>
                                                <span style={{ fontSize: '0.72rem', color: '#9ca3af' }}>{t('gm.riderEffect')}</span>
                                                <input
                                                    type="text"
                                                    placeholder={language === 'it' ? 'es. Afferrare, Sgambettare, Veleno...' : 'e.g. Grab, Knockdown, Poison...'}
                                                    value={sec.riderEffect}
                                                    onChange={e => handleUpdateSecondary(secIdx, { riderEffect: e.target.value })}
                                                />
                                            </label>
                                        </div>
                                    </div>
                                ))}

                                <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '2px' }}>
                                    <button
                                        type="button"
                                        className="btn btn-ghost"
                                        style={{
                                            fontSize: '0.76rem',
                                            padding: '4px 10px',
                                            color: '#d49a37',
                                            border: '1px dashed rgba(212, 154, 55, 0.45)',
                                            borderRadius: '4px',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            background: 'rgba(212, 154, 55, 0.08)'
                                        }}
                                        onClick={handleAddSecondary}
                                        title={t('gm.addAnotherDamage')}
                                    >
                                        <Icon name="plus" /> {t('gm.addAnotherDamage')}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ color: '#f87171', fontSize: '0.8rem', padding: '2px 8px' }}
                    onClick={onRemove}
                >
                    <Icon name="trash" /> {t('gm.remove')}
                </button>
            </div>
        </div>
    );
}

const noteFields = [['source', 'gm.archive.source'], ['acNote', 'gm.acNote'], ['hpNote', 'gm.hpNote'], ['saveNote', 'gm.saveNote']] as const;

export function GMMonsterEditor({ monster, onChange }: { monster: GMMonster; onChange: (monster: GMMonster) => void }) {
    const { t, language } = useLanguage();
    const attacks = useRowKeys(monster.attacks.length);
    const actions = useRowKeys(monster.actions.length);
    const set = <K extends keyof GMMonster>(key: K, value: GMMonster[K]) => {
        const next = { ...monster, [key]: value };
        // Il GM scrive un nome (italiano o inglese): da qui in poi il nome italiano è suo, non più quello composto dall'app
        // (rev. #521 M1, B2: con «Bob (Elite)» la resa diceva «Bob (Élite)» e il campo italiano «Cacciatore Orco (Élite)»)
        if (key === 'nameIt' || key === 'name') delete next.nameItAuto;
        if (key === 'nameIt') {
            if (value) delete next.nameItCleared; else next.nameItCleared = true;
        }
        onChange(next);
    };
    // QA n257: una copia dell'archivio senza nome italiano ha il campo già compilato con quello che l'app mostra, senza salvarlo (in
    // sessione resta il nome inglese, tradotto per ognuno). Se il GM lo svuota resta vuoto, anche al ricaricamento (QA n258 R4g).
    const knownNameIt = !monster.nameIt && !monster.nameItCleared && isArchiveCopy(monster) ? shownMonsterName(monster, 'it') : '';
    const fieldValue = (key: typeof monsterTextFields[number]) =>
        key === 'nameIt' && knownNameIt && knownNameIt !== monster.name ? knownNameIt : monster[key];
    const setNote =(key: typeof noteFields[number][0], value: string) => {
        const next = { ...monster };
        if (value) next[key] = value; else delete next[key];
        onChange(next);
    };
    return <section className="gm-panel" aria-labelledby="gm-editor-title">
        <h2 id="gm-editor-title">{t('gm.editor')}</h2>
        <div className="gm-fields">
            {monsterTextFields.filter(key => !['description', 'descriptionIt', 'spells'].includes(key)).map(key =>
                <label key={key}>{t(`gm.${key}`)}<input value={fieldValue(key)}
                    onChange={e => set(key, e.target.value)} /></label>)}
            {monsterNumberFields.map(key => <label key={key}>{t(`gm.${key}`)}<IntegerField value={monster[key] ?? 0}
                min={key === 'hp' || key === 'hardness' ? 0 : undefined}
                onValue={value => set(key, value)} /></label>)}
            <label>{t('gm.size')}<select value={monster.size} onChange={e => set('size', e.target.value as GMMonster['size'])}>
                {monsterSizes.map(size => <option key={size} value={size}>{t(`gm.${size}`)}</option>)}
            </select></label>
            <label>{t('gm.rarity')}<select value={monster.rarity} onChange={e => set('rarity', e.target.value as GMMonster['rarity'])}>
                {monsterRarities.map(rarity => <option key={rarity} value={rarity}>{t(`gm.${rarity}`)}</option>)}
            </select></label>
            {/* PNG: the GM's choice, never deduced from the rarity; unticking removes the key so nothing stale is saved */}
            <label className="gm-npc-field" title={t('gm.npcFieldHint')}>
                <input type="checkbox" aria-describedby="gm-npc-field-hint" checked={monster.isNpc === true} onChange={e => {
                    const next = { ...monster };
                    if (e.target.checked) next.isNpc = true; else delete next.isNpc;
                    onChange(next);
                }} />
                {t('gm.npcField')}
            </label>
            {/* The `title` alone is invisible on touch: the same text as a line under the box */}
            <p id="gm-npc-field-hint" className="gm-npc-field-hint">{t('gm.npcFieldHint')}</p>
            {/* Optional notes of a creature copied from the archive: emptying a field removes the key, so nothing stale is saved */}
            {noteFields.map(([key, labelKey]) => <label key={key}>{t(labelKey)}<input value={monster[key] ?? ''} onChange={e => setNote(key, e.target.value)} /></label>)}
        </div>
        <fieldset><legend>{t('gm.attacks')}</legend>
            {monster.attacks.map((attack, index) => (
                <AttackEditorItem
                    key={attacks.keys[index]}
                    attack={attack}
                    language={language}
                    t={t}
                    onUpdate={updated => {
                        set('attacks', monster.attacks.map((entry, i) => i === index ? { ...entry, ...updated } : entry));
                    }}
                    onRemove={() => {
                        attacks.remove(index);
                        set('attacks', monster.attacks.filter((_, i) => i !== index));
                    }}
                />
            ))}
            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => { attacks.add(); set('attacks', [...monster.attacks, {
                    name: '',
                    bonus: 0,
                    damage: language === 'it' ? '1d8 tagliente' : '1d8 slashing',
                    traits: ''
                }]); }}
            >
                <Icon name="plus" /> {t('gm.addAttack')}
            </button>
        </fieldset>
        <fieldset><legend>{t('gm.actions')}</legend>
            {monster.actions.map((action, index) => <div className="gm-entry" key={actions.keys[index]}>
                <label>{t('gm.actionName')}<input value={action.name} onChange={e => set('actions', monster.actions.map((entry, i) => i === index ? { ...entry, name: e.target.value } : entry))} /></label>
                <label>{t('gm.cost')}<select value={action.cost} onChange={e => set('actions', monster.actions.map((entry, i) => i === index ? { ...entry, cost: e.target.value as GMMonster['actions'][number]['cost'] } : entry))}>
                    {monsterActionCosts.map(cost => <option key={cost} value={cost}>{t(`gm.${cost}`)}</option>)}
                </select></label>
                <label>{t('gm.text')}<textarea rows={4} value={action.text} onChange={e => set('actions', monster.actions.map((entry, i) => i === index ? { ...entry, text: e.target.value } : entry))} /></label>
                <button type="button" className="btn btn-secondary" onClick={() => { actions.remove(index); set('actions', monster.actions.filter((_, i) => i !== index)); }}>{t('gm.remove')}</button>
            </div>)}
            <button type="button" className="btn btn-secondary" onClick={() => { actions.add(); set('actions', [...monster.actions, { name: '', cost: 'one', text: '' }]); }}>{t('gm.addAction')}</button>
        </fieldset>
        {(['spells', 'description', 'descriptionIt'] as const).map(key => <label key={key}>{t(`gm.${key}`)}
            <textarea rows={5} value={monster[key]} onChange={e => set(key, e.target.value)} />
        </label>)}
    </section>;
}
