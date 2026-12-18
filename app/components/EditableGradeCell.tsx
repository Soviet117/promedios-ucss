'use client';

import { useRef, useState } from 'react';
import { Icon } from './Icon';

interface EditableGradeCellProps {
  cellId?: string;
  label: string;
  displayValue: string;
  rawEditableValue: string;
  isCalculated?: boolean;
  isPlaceholder?: boolean;
  isEdited?: boolean;
  isArmed?: boolean;
  onArmCell?: (cellId: string | null) => void;
  onChangeGrade: (newValue: string) => void;
  valueColorClass?: string;
  bgClassName?: string;
}

const PASSING_GRADE = 10.5;

function parseNumeric(val: string): number | null {
  const clean = val.trim().replace(',', '.');
  if (!clean || clean === '--' || clean === '—' || clean.toUpperCase() === 'N/A' || clean.toUpperCase() === 'NP') {
    return null;
  }
  const num = Number(clean);
  return Number.isFinite(num) ? num : null;
}

export function formatGradeDisplay(
  displayValue: string,
  isPlaceholder = false,
): { text: string; empty: boolean } {
  if (isPlaceholder) return { text: '0.0', empty: true };
  const num = parseNumeric(displayValue);
  if (num === null) return { text: '—', empty: true };
  return { text: num.toFixed(2), empty: false };
}

export default function EditableGradeCell({
  label,
  displayValue,
  rawEditableValue,
  isCalculated = false,
  isPlaceholder = false,
  isEdited = false,
  onChangeGrade,
}: EditableGradeCellProps) {
  const [stage, setStage] = useState<'idle' | 'ready' | 'editing'>('idle');
  const [entry, setEntry] = useState('');
  const [dirty, setDirty] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const cancelRef = useRef(false);
  const initialRevertRef = useRef('');
  const triggerRef = useRef<HTMLButtonElement>(null);

  const numericGrade = isPlaceholder ? null : parseNumeric(displayValue);
  const { text, empty } = formatGradeDisplay(displayValue, isPlaceholder);

  const finish = () => {
    if (cancelRef.current) {
      cancelRef.current = false;
      return;
    }
    if (!dirty) {
      setStage('idle');
      return;
    }
    const trimmed = entry.trim().replace(',', '.');
    if (trimmed === '') {
      onChangeGrade('');
      setStage('idle');
      return;
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 20) {
      setInvalid(true);
      return;
    }

    const rounded = Math.round((parsed + 1e-8) * 100) / 100;
    onChangeGrade(String(rounded));
    setStage('idle');
  };

  if (stage === 'editing') {
    return (
      <div className="flex h-[50px] items-center px-0.5">
        <input
          autoFocus
          aria-label={`Editar ${label} de 0 a 20`}
          aria-invalid={invalid}
          title={invalid ? 'Escribe una nota de 0 a 20' : undefined}
          className={`h-11 w-full min-w-0 rounded-md border-2 bg-white px-0.5 text-center text-sm font-bold tabular-nums outline-none ${
            invalid ? 'border-danger text-danger' : 'border-primary text-primary'
          }`}
          inputMode="decimal"
          value={entry}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const val = e.target.value;
            setEntry(val);
            setDirty(true);
            setInvalid(false);
            const normalized = val.trim().replace(',', '.');
            if (normalized === '') {
              onChangeGrade('');
              return;
            }
            if (!normalized.endsWith('.')) {
              const num = Number(normalized);
              if (Number.isFinite(num) && num >= 0 && num <= 20) {
                onChangeGrade(String(Math.round((num + 1e-8) * 100) / 100));
              }
            }
          }}
          onBlur={finish}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              finish();
              requestAnimationFrame(() => triggerRef.current?.focus());
            }
            if (e.key === 'Escape') {
              cancelRef.current = true;
              if (dirty) {
                onChangeGrade(initialRevertRef.current);
              }
              e.currentTarget.blur();
              setStage('idle');
              requestAnimationFrame(() => triggerRef.current?.focus());
            }
          }}
        />
      </div>
    );
  }

  return (
    <button
      ref={triggerRef}
      type="button"
      aria-label={`Editar ${label}: ${text}${isEdited ? ', simulada' : ''}`}
      onBlur={() => setStage('idle')}
      onClick={() => {
        if (stage === 'idle' && window.matchMedia('(hover: none), (pointer: coarse)').matches) {
          setStage('ready');
          return;
        }
        const rawNum = parseNumeric(rawEditableValue);
        initialRevertRef.current = rawEditableValue;
        setEntry(rawNum === null || isPlaceholder ? '' : String(rawNum));
        setDirty(false);
        setInvalid(false);
        setStage('editing');
      }}
      className={`group relative flex h-[50px] w-full flex-col items-center justify-center rounded-[4px] text-sm font-bold tabular-nums hover:bg-active focus-visible:z-10 ${
        stage === 'ready' ? 'bg-active' : ''
      } ${
        empty || numericGrade === null
          ? 'text-muted'
          : numericGrade < PASSING_GRADE
            ? 'text-danger'
            : 'text-ink'
      }`}
    >
      {empty && (
        <span
          aria-hidden="true"
          className="absolute inset-1 rounded border border-dashed border-line"
        />
      )}
      <span className={stage === 'ready' ? 'invisible' : 'group-hover:invisible'}>
        {text}
        {isEdited || isCalculated ? (
          <span
            className={`block text-[12px] leading-3 ${isEdited ? 'text-primary' : 'text-muted'}`}
          >
            {isEdited ? 'edit' : 'calc'}
          </span>
        ) : null}
      </span>
      <span
        className={`absolute inset-0 items-center justify-center gap-0.5 font-semibold tracking-tight text-primary ${
          stage === 'ready' ? 'flex' : 'hidden group-hover:flex'
        }`}
      >
        <span className="hidden sm:inline">
          <Icon name="edit" size={12} />
        </span>
        Editar
      </span>
    </button>
  );
}
