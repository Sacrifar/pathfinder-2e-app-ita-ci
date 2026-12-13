import React, { useEffect, useRef, useState } from 'react';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from './Icon';
import '../../styles/free-dice-roller.css';

const FREE_DICE = [4, 6, 8, 10, 12, 20] as const;

export interface FreeDiceRollerProps {
    className?: string;
}

/** Pulsante d20 che apre un piccolo pannello con i tiri liberi d4..d20 (1 dado). */
export const FreeDiceRoller: React.FC<FreeDiceRollerProps> = ({ className }) => {
    const { t } = useLanguage();
    const { rollDice, clearRolls } = useDiceRoller();
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent | TouchEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('touchstart', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('touchstart', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const handleRoll = (sides: number) => {
        clearRolls();
        rollDice(`1d${sides}`, `d${sides}`);
        setOpen(false);
    };

    const label = t('dice.freeRoll');

    return (
        <div className={`free-dice-roller ${className ?? ''}`} ref={rootRef}>
            <button
                type="button"
                className="free-dice-roller__toggle"
                aria-label={label}
                title={label}
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => setOpen(o => !o)}
            >
                <Icon name="dice-d20" size={24} />
            </button>
            {open && (
                <div className="free-dice-roller__panel" role="group" aria-label={label}>
                    {FREE_DICE.map(sides => (
                        <button
                            key={sides}
                            type="button"
                            className="free-dice-roller__die"
                            aria-label={`${t('dice.roll')} d${sides}`}
                            onClick={() => handleRoll(sides)}
                        >
                            d{sides}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default FreeDiceRoller;
