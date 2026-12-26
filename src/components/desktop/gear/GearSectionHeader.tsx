import { formatMessage } from '../../../utils/formatMessage';
import type { DragEventHandler } from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import { Icon, type IconProps } from '../../common/Icon';

interface GearSectionHeaderProps {
    title: string;
    icon?: IconProps['name'];
    count: number;
    open: boolean;
    onToggle: () => void;
    bodyId: string;
    dragOver?: boolean;
    dropHandlers?: {
        onDragOver: DragEventHandler;
        onDragEnter: DragEventHandler;
        onDragLeave: DragEventHandler;
        onDrop: DragEventHandler;
    };
}

export function GearSectionHeader({ title, icon, count, open, onToggle, bodyId, dragOver, dropHandlers }: GearSectionHeaderProps) {
    const { t } = useLanguage();
    const countId = `${bodyId}-count`;
    return (
        <h4 className="gear-section-heading">
            <button
                type="button"
                className={`section-header gear-section-toggle${dragOver ? ' drag-over' : ''}`}
                aria-label={formatMessage(t(open ? 'inventory.collapse' : 'inventory.expand'), { name: title })}
                aria-expanded={open}
                aria-controls={bodyId}
                aria-describedby={countId}
                onClick={onToggle}
                {...dropHandlers}
            >
                <span className="gear-section-title">
                    <Icon name={open ? 'chevron-down' : 'chevron-right'} size={12} />
                    {icon && <Icon name={icon} size={16} />}
                    {title}
                </span>
                <span className="section-count" id={countId}>{count}</span>
            </button>
        </h4>
    );
}
