'use client';

import { useMemo } from 'react';
import { Curso, ModoCalculo } from '../types';
import {
  calcularCreditosTotales,
  calcularPromedioPonderado,
  contarCursosAprobados,
  contarCursosDesaprobados,
} from '../services/calculos';
import { Brand, OUTLINE_BTN_CLASS, SURFACE_CLASS } from './Brand';
import { Icon, IconName } from './Icon';
import PwaInstallButton from './PwaInstallButton';

interface DashboardHeaderProps {
  usuario: string;
  cursos: Curso[];
  semestre?: string;
  onLogout: () => void;
  modoCalculo: ModoCalculo;
  onModoCalculoChange: (modo: ModoCalculo) => void;
  hayEdicionesActivas?: boolean;
  onRestaurarTodo?: () => void;
}

const MODOS: Array<{
  id: ModoCalculo;
  label: string;
  description: string;
  icon: IconName;
}> = [
  { id: 'ninguno', label: 'Sin calcular', description: 'Solo notas oficiales', icon: 'file' },
  { id: 'habilitadas', label: 'Por habilitadas', description: 'EC vacías = 0.0', icon: 'layers' },
  { id: 'publicadas', label: 'Por publicadas', description: 'Solo EC publicadas', icon: 'calc' },
];

const STAT_TONE = {
  blue: {
    card: 'border-[#b5d7ee]! bg-active!',
    icon: 'bg-[#d2e8f6] text-primary',
    value: 'text-primary',
  },
  neutral: {
    card: '',
    icon: 'bg-[#eef4fa] text-[#315b80]',
    value: 'text-ink',
  },
  green: {
    card: '',
    icon: 'bg-[#ecfdf5] text-success',
    value: 'text-success',
  },
  red: {
    card: '',
    icon: 'bg-[#fff1f2] text-danger',
    value: 'text-danger',
  },
} as const;

function StatCard({
  icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: IconName;
  label: string;
  value: string | number;
  detail: string;
  tone: keyof typeof STAT_TONE;
}) {
  const colors = STAT_TONE[tone];
  return (
    <div className={`${SURFACE_CLASS} min-w-0 p-3.5 sm:p-4 ${colors.card}`}>
      <div className="flex items-start justify-between gap-1.5">
        <h3 className="self-center text-sm leading-tight font-semibold text-muted">{label}</h3>
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg sm:size-9 ${colors.icon}`}
        >
          <Icon name={icon} size={18} />
        </span>
      </div>
      <div
        className={`mt-1 text-[29px] leading-tight font-bold tracking-tight sm:text-[34px] ${colors.value}`}
      >
        {value}
      </div>
      <p className="mt-1 text-sm leading-tight text-muted">{detail}</p>
    </div>
  );
}

export default function DashboardHeader({
  usuario,
  cursos,
  semestre,
  onLogout,
  modoCalculo,
  onModoCalculoChange,
  hayEdicionesActivas = false,
  onRestaurarTodo,
}: DashboardHeaderProps) {
  const { promedioPonderado, creditosTotales, cursosAprobados, cursosDesaprobados } = useMemo(
    () => ({
      promedioPonderado: calcularPromedioPonderado(cursos),
      creditosTotales: calcularCreditosTotales(cursos),
      cursosAprobados: contarCursosAprobados(cursos),
      cursosDesaprobados: contarCursosDesaprobados(cursos),
    }),
    [cursos],
  );

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1328px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-8 sm:py-3">
          <Brand />
          <div className="flex flex-wrap items-center gap-2">
            <span className="order-last inline-flex items-center gap-1.5 rounded-lg bg-active px-2.5 py-1.5 text-sm font-semibold text-[#245481] sm:order-first">
              <Icon name="user" size={15} /> Usuario: {usuario}
            </span>
            <PwaInstallButton />
            <button
              type="button"
              onClick={onLogout}
              className={`${OUTLINE_BTN_CLASS} border-[#f2c5c5]! text-[#b42323]! hover:border-danger! hover:bg-[#fff1f2]!`}
            >
              <Icon name="logout" size={17} /> Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1328px] px-4 pt-6 sm:px-8 sm:pt-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
          <div>
            <h1 className="text-[32px] leading-tight font-bold tracking-[-.045em] sm:text-[36px]">
              Mis notas
            </h1>
            <p className="mt-1 text-sm text-muted sm:text-[15px]">
              Consulta tu rendimiento académico y simula tus calificaciones.
            </p>
          </div>
          {semestre && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-[#315677]">
              <Icon name="calendar" size={16} /> Semestre {semestre}
            </div>
          )}
        </div>

        <section className={`${SURFACE_CLASS} p-3.5 sm:p-4`} aria-labelledby="mode-heading">
          <h2 id="mode-heading" className="mb-3 flex items-center gap-2 text-[16px] font-bold">
            <span className="text-primary">
              <Icon name="calc" size={19} />
            </span>{' '}
            Modo de cálculo
          </h2>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
            {MODOS.map((item) => {
              const selected = modoCalculo === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onModoCalculoChange(item.id)}
                  className={`flex min-h-[58px] w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left shadow-sm transition-colors sm:px-3 ${
                    selected
                      ? 'border-primary bg-primary text-white hover:bg-primary-hover'
                      : 'border-line bg-[#f8fbff] text-ink hover:border-primary hover:bg-active'
                  }`}
                >
                  <span
                    className={`grid size-8 shrink-0 place-items-center rounded-lg ${
                      selected ? 'bg-white text-primary' : 'bg-active text-primary'
                    }`}
                  >
                    <Icon name={item.icon} size={18} />
                  </span>
                  <span className="flex-1">
                    <b className="block text-sm">{item.label}</b>
                    <span className={`block text-sm ${selected ? 'text-white' : 'text-muted'}`}>
                      {item.description}
                    </span>
                  </span>
                  {selected && (
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white text-primary">
                      <Icon name="check" size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <span className="text-primary">
                <Icon name="info" size={16} />
              </span>{' '}
              Pasa el cursor o toca cualquier nota para simular cambios.
            </p>
            {hayEdicionesActivas && onRestaurarTodo && (
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-primary transition-colors hover:bg-active"
                onClick={onRestaurarTodo}
              >
                <Icon name="undo" size={17} /> Restaurar notas originales
              </button>
            )}
          </div>
        </section>

        <section
          className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4"
          aria-label="Resumen académico"
          aria-live="polite"
        >
          <StatCard
            icon="chart"
            label="Promedio ponderado"
            detail={
              modoCalculo === 'ninguno' ? 'Según PF disponibles' : 'Proyección del semestre'
            }
            value={promedioPonderado}
            tone="blue"
          />
          <StatCard
            icon="layers"
            label="Créditos totales"
            detail="Créditos matriculados"
            value={creditosTotales}
            tone="neutral"
          />
          <StatCard
            icon="checkCircle"
            label="Cursos aprobados"
            detail="PF ≥ 10.50"
            value={cursosAprobados}
            tone="green"
          />
          <StatCard
            icon="closeCircle"
            label="Cursos desaprobados"
            detail="PF < 10.50"
            value={cursosDesaprobados}
            tone="red"
          />
        </section>
      </div>
    </>
  );
}
