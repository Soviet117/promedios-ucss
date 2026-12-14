'use client';

import { useEffect, useRef, useState } from 'react';

interface EditableGradeCellProps {
  cellId: string;
  label: string;
  displayValue: string;
  rawEditableValue: string;
  isCalculated?: boolean;
  isEdited?: boolean;
  isArmed: boolean;
  onArmCell: (cellId: string | null) => void;
  onChangeGrade: (newValue: string) => void;
  valueColorClass: string;
  bgClassName?: string;
}

const VALID_INPUT_REGEX = /^\d{0,2}(\.\d{0,2})?$/;

function isValidGradeString(val: string): boolean {
  if (val === '') return true;
  if (!VALID_INPUT_REGEX.test(val)) return false;
  const num = Number.parseFloat(val);
  return Number.isFinite(num) && num >= 0 && num <= 20;
}

export default function EditableGradeCell({
  cellId,
  label,
  displayValue,
  rawEditableValue,
  isCalculated = false,
  isEdited = false,
  isArmed,
  onArmCell,
  onChangeGrade,
  valueColorClass,
  bgClassName = '',
}: EditableGradeCellProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(rawEditableValue);
  const previousValueRef = useRef(rawEditableValue);
  const lastTouchTimeRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const openEditor = () => {
    previousValueRef.current = rawEditableValue;
    setDraft(rawEditableValue);
    setIsEditing(true);
    setIsHovered(false);
    onArmCell(null);
  };

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleTouchStart = () => {
    lastTouchTimeRef.current = Date.now();
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLTableCellElement>) => {
    if (e.pointerType === 'mouse' && !isEditing) {
      setIsHovered(true);
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLTableCellElement>) => {
    if (e.pointerType === 'mouse') {
      setIsHovered(false);
    }
  };

  const handleCellClick = () => {
    if (isEditing) return;

    const isRecentTouch = Date.now() - lastTouchTimeRef.current < 600;
    const supportsHover =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // En PC con hover ya visible sobre "Editar", clic abre directo el input
    if (supportsHover && isHovered && !isRecentTouch) {
      openEditor();
      return;
    }

    // En celular / PWA (o toque sin hover previo), muestra primero el botón "Editar"
    onArmCell(isArmed ? null : cellId);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const normalized = e.target.value.replace(',', '.').trim();
    if (!isValidGradeString(normalized)) return;

    setDraft(normalized);

    if (normalized === '' || !normalized.endsWith('.')) {
      onChangeGrade(normalized);
    }
  };

  const commitAndClose = () => {
    const clean = draft.endsWith('.') ? draft.slice(0, -1) : draft;
    if (isValidGradeString(clean)) {
      onChangeGrade(clean);
    }
    setIsEditing(false);
    setIsHovered(false);
    onArmCell(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitAndClose();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onChangeGrade(previousValueRef.current);
      setIsEditing(false);
      setIsHovered(false);
      onArmCell(null);
    }
  };

  const showEditTrigger = !isEditing && (isHovered || isArmed);

  return (
    <td
      data-editable-cell="true"
      onTouchStart={handleTouchStart}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onClick={handleCellClick}
      title={`Editar nota de ${label}`}
      className={`border border-[rgba(0,170,210,0.14)] py-2 px-1.5 text-sm text-center font-bold align-middle transition-colors select-none cursor-pointer ${
        isEditing
          ? 'bg-[rgba(0,170,210,0.12)] border-[#00aad2]'
          : showEditTrigger
            ? 'bg-[rgba(0,170,210,0.08)]'
            : bgClassName
      }`}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          aria-label={`Nota ${label}`}
          value={draft}
          onChange={handleInputChange}
          onBlur={commitAndClose}
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
          placeholder="0-20"
          className="w-12 mx-auto block bg-[#0b1118] border border-[#00aad2] rounded px-1 py-0.5 text-center text-sm font-mono text-[#d0eaf4] outline-none"
        />
      ) : showEditTrigger ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openEditor();
          }}
          className="px-2 py-0.5 rounded bg-[rgba(0,170,210,0.16)] border border-[rgba(0,170,210,0.45)] text-[#5ac8e4] hover:text-[#d0eaf4] text-[11px] font-mono font-medium cursor-pointer"
        >
          Editar
        </button>
      ) : (
        <div className={valueColorClass}>
          <span>{displayValue}</span>
          {isEdited ? (
            <div className="text-[10px] font-mono text-[#00aad2] font-normal">edit</div>
          ) : (
            isCalculated && <div className="text-xs text-[#3d6070]">calc</div>
          )}
        </div>
      )}
    </td>
  );
}
