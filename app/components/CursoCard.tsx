import { FC } from 'react';
import type {
  CampoNotaEditable,
  Curso,
  ModoCalculo,
  NotasPrincipales,
  PrediccionCurso,
} from '../types';
import { SURFACE_CLASS } from './Brand';
import EditableGradeCell from './EditableGradeCell';
import { Icon } from './Icon';
import PrediccionParcialPanel from './PrediccionParcialPanel';

type CursoCardProps = Omit<Curso, 'promedioFinal'> & {
  cantidadContinuasBase?: number;
  modoCalculo?: ModoCalculo;
  prediccion?: PrediccionCurso;
  activeCellId?: string | null;
  onArmCell?: (cellId: string | null) => void;
  onEditGrade: (cursoId: string, campo: CampoNotaEditable, valor: string) => void;
  onAddExtraEc?: (cursoId: string) => void;
  onRestaurarCurso?: (cursoId: string) => void;
  onSimularPrediccion?: (cursoId: string, e3?: number, ef?: number) => void;
};

const EXAMENES_KEYS: Array<{
  key: keyof Pick<NotasPrincipales, 'E1' | 'E2' | 'E3' | 'EF'>;
  percent: string;
}> = [
  { key: 'E1', percent: '10%' },
  { key: 'E2', percent: '20%' },
  { key: 'E3', percent: '20%' },
  { key: 'EF', percent: '30%' },
];

const PASSING_GRADE = 10.5;

function formatPfBadge(pfStr?: string): { text: string; num: number | null } {
  if (!pfStr) return { text: '—', num: null };
  const clean = pfStr.trim().replace(',', '.');
  if (!clean || clean === '--' || clean.toUpperCase() === 'N/A') {
    return { text: '—', num: null };
  }
  const num = Number(clean);
  if (!Number.isFinite(num)) return { text: '—', num: null };
  return { text: num.toFixed(2), num };
}

const CursoCard: FC<CursoCardProps> = ({
  id,
  nombre,
  codigo,
  creditos,
  tipo,
  docente,
  notasPrincipales,
  evaluacionesContinuas,
  cantidadContinuas = 0,
  cantidadContinuasBase,
  notasCalculadas,
  notasEditadas,
  modoCalculo = 'habilitadas',
  prediccion,
  onEditGrade,
  onAddExtraEc,
  onRestaurarCurso,
  onSimularPrediccion,
}) => {
  const baseContinuas = cantidadContinuasBase ?? cantidadContinuas;
  const tieneEdiciones = Boolean(
    (notasEditadas && Object.keys(notasEditadas).length > 0) ||
      cantidadContinuas > baseContinuas,
  );

  const pfInfo = formatPfBadge(notasPrincipales?.PF);
  const ecColumns = cantidadContinuas + (modoCalculo === 'publicadas' ? 1 : 0);

  const ecGridClass =
    ecColumns <= 4
      ? ''
      : ecColumns === 5
        ? 'sm:grid-cols-5'
        : ecColumns === 6
          ? 'sm:grid-cols-6'
          : ecColumns === 7
            ? 'sm:grid-cols-7'
            : 'sm:grid-cols-8';

  const ecEsCalculada = Boolean(
    !notasEditadas?.EC && (notasCalculadas?.ecCalculado || notasPrincipales?.EC),
  );

  const ecIndices = Array.from({ length: cantidadContinuas }, (_, idx) => idx + 1);

  return (
    <article className={`${SURFACE_CLASS} flex min-w-0 flex-col`}>
      <header className="rounded-t-[15px] border-b border-[#b5d7ee] bg-[#d2e8f6] px-4 py-4 sm:px-5">
        <div className="flex items-start gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/70 text-[#155890]">
            <Icon name="book" size={17} />
          </span>
          <h3 className="self-center text-[16px] leading-tight font-bold tracking-[-.015em] text-[#15334f] sm:text-[17px]">
            {nombre}
          </h3>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#39546b]">
          <span>
            Cód.: <b>{codigo}</b>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Créd.: <b>{creditos}</b>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Tipo: <b>{tipo}</b>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            EC habilitadas: <b>{baseContinuas}</b>
          </span>
        </div>

        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#39546b]">
          <Icon name="user" size={14} /> Docente: <b>{docente}</b>
        </p>

        {tieneEdiciones && onRestaurarCurso && (
          <div className="mt-1 flex min-h-11 items-center justify-end gap-2">
            <span className="rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-primary">
              Simulando
            </span>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-primary transition-colors hover:bg-white"
              onClick={() => onRestaurarCurso(id)}
            >
              <Icon name="undo" size={15} /> Restaurar
            </button>
          </div>
        )}
      </header>

      <div className="flex flex-1 flex-col gap-3.5 p-3 sm:p-4">
        <div>
          <h4 className="mb-2 text-sm font-semibold">Notas principales</h4>
          <table
            className="w-full table-fixed border-separate border-spacing-0 rounded-lg border border-line text-center"
            aria-label={`Notas principales de ${nombre}`}
          >
            <thead className="bg-[#e3f0fa]">
              <tr>
                <th
                  scope="col"
                  className="rounded-tl-[7px] border-b border-line px-0.5 py-2 text-sm font-bold"
                >
                  EC
                  <span className="block text-[12px] leading-4 font-medium text-muted sm:ml-1 sm:inline">
                    20%
                  </span>
                </th>
                {EXAMENES_KEYS.map(({ key, percent }) => (
                  <th
                    scope="col"
                    key={key}
                    className="border-b border-l border-line px-0.5 py-2 text-sm font-bold"
                  >
                    {key}
                    <span className="block text-[12px] leading-4 font-medium text-muted sm:ml-1 sm:inline">
                      {percent}
                    </span>
                  </th>
                ))}
                <th
                  scope="col"
                  className="rounded-tr-[7px] border-b border-l border-line bg-[#d2e8f6] px-0.5 py-2 text-sm font-bold text-[#194d80]"
                >
                  PF
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <EditableGradeCell
                    label="EC"
                    displayValue={notasPrincipales?.EC || ''}
                    rawEditableValue={notasEditadas?.EC ? notasPrincipales?.EC || '' : ''}
                    isCalculated={ecEsCalculada}
                    isPlaceholder={false}
                    isEdited={Boolean(notasEditadas?.EC)}
                    onChangeGrade={(val) => onEditGrade(id, 'EC', val)}
                  />
                </td>

                {EXAMENES_KEYS.map(({ key }) => {
                  const valor = notasPrincipales?.[key] || '';
                  const esEditada = Boolean(notasEditadas?.[key]);
                  const esCalculada = !esEditada && modoCalculo === 'habilitadas' && !valor;

                  return (
                    <td className="border-l border-line" key={key}>
                      <EditableGradeCell
                        label={key}
                        displayValue={esCalculada ? '0.0' : valor}
                        rawEditableValue={valor}
                        isCalculated={esCalculada}
                        isPlaceholder={esCalculada}
                        isEdited={esEditada}
                        onChangeGrade={(val) => onEditGrade(id, key, val)}
                      />
                    </td>
                  );
                })}

                <td className="rounded-br-[7px] border-l border-line bg-[#f4f9fe]">
                  <span
                    className={`inline-block rounded-md px-1 py-1 text-sm font-extrabold sm:px-2 ${
                      pfInfo.num === null
                        ? 'text-muted'
                        : pfInfo.num >= PASSING_GRADE
                          ? 'bg-[#ecfdf5] text-success'
                          : 'bg-[#fff1f2] text-danger'
                    }`}
                  >
                    {pfInfo.text}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {ecColumns > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between gap-1.5">
              <h4 className="text-sm font-semibold">Evaluaciones continuas</h4>
              <span className="rounded-full bg-[#eef4fa] px-2 py-0.5 text-[12px] font-semibold text-muted">
                {baseContinuas} habilitadas
              </span>
            </div>

            <div className={`grid grid-cols-4 gap-1.5 ${ecGridClass}`}>
              {ecIndices.map((num) => {
                const key = `EC${num}` as `EC${number}`;
                const valor = evaluacionesContinuas[key] || '';
                const tieneValor = valor.trim() !== '';
                const esEditada = Boolean(notasEditadas?.[key]);
                const esCalculada =
                  !esEditada && modoCalculo === 'habilitadas' && !tieneValor && num <= baseContinuas;

                return (
                  <div
                    className="min-w-0 overflow-visible rounded-lg border border-line text-center"
                    key={key}
                  >
                    <div className="rounded-t-[7px] border-b border-line bg-[#e3f0fa] py-1 text-sm font-semibold">
                      {key}
                    </div>
                    <EditableGradeCell
                      label={key}
                      displayValue={esCalculada ? '0.0' : valor}
                      rawEditableValue={tieneValor ? valor : ''}
                      isCalculated={esCalculada}
                      isPlaceholder={esCalculada}
                      isEdited={esEditada}
                      onChangeGrade={(val) => onEditGrade(id, key, val)}
                    />
                  </div>
                );
              })}

              {modoCalculo === 'publicadas' && onAddExtraEc && (
                <button
                  type="button"
                  onClick={() => onAddExtraEc(id)}
                  aria-label={`Agregar evaluación continua a ${nombre}`}
                  className={`min-h-11 rounded-lg border border-dashed border-[#86b7e2] bg-[#f8fbff] px-0.5 text-sm font-semibold text-primary transition-colors hover:bg-active ${
                    ecColumns % 4 === 1 ? 'col-span-4 sm:col-span-1' : ''
                  }`}
                >
                  + EC
                </button>
              )}
            </div>
          </div>
        )}

        {prediccion && onSimularPrediccion && (
          <PrediccionParcialPanel
            prediccion={prediccion}
            onSimularNotas={(e3, ef) => onSimularPrediccion(id, e3, ef)}
          />
        )}
      </div>
    </article>
  );
};

export default CursoCard;
