import { useEffect, useId, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { conditionLabelPart } from '../../utils/monsterConditionRolls';
import { renderRollLabel } from '../../utils/rollLabel';
import { applyConditionsToTarget, type ApplyTarget, type StrikeApplyTargets } from '../../utils/strikeEffectApply';
import { en } from '../../i18n/en';

export interface StrikeEffectApplyProps {
    /** Condizioni dell'esito (Afferrato, Trattenuto, Prono…); senza condizioni il pulsante non c'è. */
    conditionIds: readonly string[];
    targets: StrikeApplyTargets;
    /** Solo per i test (nessun DOM per il clic): menu già aperto. */
    initialOpen?: boolean;
}

type Done = Record<string, 'done' | 'gone' | 'error'>;
const keyOf = (target: ApplyTarget) => `${target.kind}:${target.id}`;

/**
 * F6 L17-9. «Applica a…» sotto l'esito della manovra: elenco dei bersagli del tracker (righe-mostro e PG), un clic scrive la condizione proposta.
 * È una scorciatoia: il selettore completo delle condizioni resta quello della riga. Nessuna logica di scrittura qui (vedi `strikeEffectApply.ts`).
 * Chi lo monta lo rimonta a ogni tiro nuovo (`key`): lo stato «applicato» vale per un solo esito.
 */
export function StrikeEffectApply({ conditionIds, targets, initialOpen }: StrikeEffectApplyProps) {
    const { t, language } = useLanguage();
    const menuId = useId();
    const [open, setOpen] = useState(initialOpen ?? false);
    const [done, setDone] = useState<Done>({});
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    // Aperto: il fuoco va sul primo bersaglio, un clic fuori chiude (il listener vive solo finché il menu è aperto)
    useEffect(() => {
        if (!open) return;
        menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
        const onPointerDown = (event: PointerEvent) => {
            if (rootRef.current && event.target instanceof Node && !rootRef.current.contains(event.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [open]);

    if (conditionIds.length === 0) return null;
    const text = (key: string) => { const value = t(key); return value === key ? (en as Record<string, string>)[key] ?? '' : value; };
    const fill = (template: string, values: Record<string, string>) =>
        Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, value), template);
    const conditionText = conditionIds.map(id => renderRollLabel([conditionLabelPart({ id })], t, language)).join(' + ');
    const empty = targets.monsters.length === 0 && targets.players.length === 0;

    const apply = async (target: ApplyTarget) => {
        try {
            const written = await applyConditionsToTarget(targets, target, conditionIds);
            setDone(prev => ({ ...prev, [keyOf(target)]: written ? 'done' : 'gone' }));
        } catch {
            setDone(prev => ({ ...prev, [keyOf(target)]: 'error' }));
        }
    };
    const close = () => { setOpen(false); buttonRef.current?.focus(); };
    const group = (kind: ApplyTarget['kind'], labelKey: string, rows: StrikeApplyTargets['monsters']) => rows.length === 0 ? null
        : <div className="gm-apply-group" role="group" aria-label={text(labelKey)}>
            <span className="gm-apply-group-title">{text(labelKey)}</span>
            {rows.map(row => {
                const state = done[keyOf({ kind, id: row.id })];
                return <button key={row.id} type="button" className={`gm-apply-target${state ? ` is-${state}` : ''}`} onClick={() => void apply({ kind, id: row.id })}>
                    <span className="gm-apply-target-name">{row.label}</span>
                    {state === 'done' && <span className="gm-apply-state" role="status"><Icon name="check" /> {fill(text('gm.strikeApply.applied'), { conditions: conditionText })}</span>}
                    {state === 'gone' && <span className="gm-apply-state" role="status">{text('gm.strikeApply.gone')}</span>}
                    {state === 'error' && <span className="gm-apply-state" role="alert">{text('gm.strikeApply.error')}</span>}
                </button>;
            })}
        </div>;

    return <div className="gm-apply" ref={rootRef} onKeyDown={event => { if (open && event.key === 'Escape') { event.stopPropagation(); close(); } }}>
        <button ref={buttonRef} type="button" className="btn btn-secondary gm-apply-button" aria-expanded={empty ? undefined : open}
            aria-controls={open && !empty ? menuId : undefined} aria-disabled={empty || undefined}
            onClick={() => { if (!empty) setOpen(value => !value); }}>
            {fill(text('gm.strikeApply.button'), { conditions: conditionText })}
        </button>
        {empty && <small className="gm-apply-empty">{text('gm.strikeApply.noTargets')}</small>}
        {open && !empty && <div id={menuId} ref={menuRef} className="gm-apply-menu" role="group" aria-label={fill(text('gm.strikeApply.menu'), { conditions: conditionText })}>
            {group('monster', 'gm.strikeApply.monsters', targets.monsters)}
            {group('player', 'gm.strikeApply.players', targets.players)}
        </div>}
    </div>;
}
