import { FC } from 'react';
import type {
  CampoNotaEditable,
  Curso,
  ModoCalculo,
  NotasPrincipales,
  PrediccionCurso,
} from '../types';
import EditableGradeCell from './EditableGradeCell';
import PrediccionParcialPanel from './PrediccionParcialPanel';

type CursoCardProps = Omit<Curso, 'promedioFinal'> & {
  modoCalculo?: ModoCalculo;
  prediccion?: PrediccionCurso;
  activeCellId: string | null;
  onArmCell: (cellId: string | null) => void;
  onEditGrade: (cursoId: string, campo: CampoNotaEditable, valor: string) => void;
  onRestaurarCurso?: (cursoId: string) => void;
  onSimularPrediccion?: (cursoId: string, e3?: number, ef?: number) => void;
  className?: string;
};

const EXAMENES_KEYS: Array<keyof Pick<NotasPrincipales, 'E1' | 'E2' | 'E3' | 'EF'>> = [
  'E1',
  'E2',
  'E3',
  'EF',
];

const CursoCard: FC<CursoCardProps> = ({
  id,
  nombre,
  codigo,
  creditos,
  tipo,
  docente,
  notasPrincipales,
  evaluacionesContinuas,
  cantidadContinuas = 6,
  notasCalculadas,
  notasEditadas,
  modoCalculo = 'ninguno',
  prediccion,
  activeCellId,
  onArmCell,
  onEditGrade,
  onRestaurarCurso,
  onSimularPrediccion,
  className = '',
}) => {
  const tieneEdiciones = Boolean(notasEditadas && Object.keys(notasEditadas).length > 0);

  const obtenerEvaluacionesMostrar = () => {
    const evaluaciones: Array<{
      label: `EC${number}`;
      rawValue: string;
      value: string;
      isPublicada: boolean;
      esCalculada: boolean;
      esEditada: boolean;
    }> = [];

    if (modoCalculo === 'publicadas') {
      let primeraSinNota: `EC${number}` | null = null;
      for (let i = 1; i <= cantidadContinuas; i++) {
        const key = `EC${i}` as `EC${number}`;
        const valor = evaluacionesContinuas[key] || '';
        if (valor.trim() !== '') {
          evaluaciones.push({
            label: key,
            rawValue: valor,
            value: valor,
            isPublicada: true,
            esCalculada: false,
            esEditada: Boolean(notasEditadas?.[key]),
          });
        } else if (!primeraSinNota) {
          primeraSinNota = key;
        }
      }
      if (primeraSinNota) {
        evaluaciones.push({
          label: primeraSinNota,
          rawValue: '',
          value: '+ EC',
          isPublicada: false,
          esCalculada: false,
          esEditada: false,
        });
      }
    } else {
      for (let i = 1; i <= cantidadContinuas; i++) {
        const key = `EC${i}` as `EC${number}`;
        const valor = evaluacionesContinuas[key] || '';
        const tieneValor = valor.trim() !== '';

        if (modoCalculo === 'habilitadas') {
          evaluaciones.push({
            label: key,
            rawValue: tieneValor ? valor : '',
            value: tieneValor ? valor : '0.0',
            isPublicada: tieneValor,
            esCalculada: !tieneValor,
            esEditada: Boolean(notasEditadas?.[key]),
          });
        } else {
          evaluaciones.push({
            label: key,
            rawValue: tieneValor ? valor : '',
            value: tieneValor ? valor : '--',
            isPublicada: tieneValor,
            esCalculada: false,
            esEditada: Boolean(notasEditadas?.[key]),
          });
        }
      }
    }

    return evaluaciones;
  };

  const evaluacionesMostrar = obtenerEvaluacionesMostrar();

  const obtenerColorNota = (notaStr: string): string => {
    const nota = parseFloat(notaStr);
    if (isNaN(nota)) return 'text-[#3d6070]';

    if (nota < 10.50) {
      return 'text-[#f14c4c] font-bold';
    }
    return 'text-[#4ec9b0]';
  };

  const obtenerColorCalculada = (): string => 'text-[#3d6070]';

  const obtenerColorEC = (): string => {
    const ecValor = notasPrincipales?.EC || '';
    if (notasEditadas?.EC) {
      return obtenerColorNota(ecValor);
    }
    if (modoCalculo !== 'ninguno' && ecValor) {
      return 'text-[#3d6070]';
    }
    return obtenerColorNota(ecValor);
  };

  const ecEsCalculada = Boolean(
    !notasEditadas?.EC && (notasCalculadas?.ecCalculado || (modoCalculo !== 'ninguno' && notasPrincipales?.EC)),
  );

  return (
    <div className={`bg-[#111820] rounded-lg shadow-md border border-[rgba(0,170,210,0.14)] p-4 mb-6 ${className}`}>
      <div className="mb-4 bg-[#0b1118] p-3 rounded-lg border border-[rgba(0,170,210,0.14)]">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h2 className="text-lg font-bold text-[#d0eaf4]">{nombre}</h2>
          {tieneEdiciones && onRestaurarCurso && (
            <button
              type="button"
              onClick={() => onRestaurarCurso(id)}
              className="shrink-0 px-2 py-0.5 rounded bg-[rgba(0,170,210,0.1)] border border-[rgba(0,170,210,0.35)] text-[#5ac8e4] hover:text-[#d0eaf4] text-[11px] font-mono transition-colors cursor-pointer"
              title="Restaurar notas reales de la intranet"
            >
              Restaurar
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-4 mb-2 text-sm">
          <p className="text-[#7aa3b4]">
            <span className="font-semibold text-[#3d6070]">CÓD.: </span> {codigo}
          </p>
          <p className="text-[#7aa3b4]">
            <span className="font-semibold text-[#3d6070]">CRÉD.: </span> {creditos}
          </p>
          <p className="text-[#7aa3b4]">
            <span className="font-semibold text-[#3d6070]">TIPO: </span> {tipo}
          </p>
          {cantidadContinuas > 0 && (
            <p className="text-[#7aa3b4]">
              <span className="font-semibold text-[#3d6070]">EC habilitadas: </span> {cantidadContinuas}
            </p>
          )}
        </div>
        <p className="text-[#7aa3b4] text-sm">
          <span className="font-semibold text-[#3d6070]">DOCENTE:</span> {docente}
        </p>
      </div>

      {modoCalculo !== 'ninguno' && (
        <div className="mb-3 p-2 rounded text-xs bg-[rgba(0,170,210,0.05)] text-[#7aa3b4] border border-[rgba(0,170,210,0.14)]">
          {modoCalculo === 'habilitadas'
            ? 'Calculado por continuas habilitadas (vacías = 0.0 en gris)'
            : 'Calculado por continuas publicadas'}
        </div>
      )}

      {/* Tabla de notas principales */}
      <div className="mb-4">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse">
            <thead>
              <tr className="bg-[#0b1118]">
                <th className="border border-[rgba(0,170,210,0.14)] py-2 px-2 text-sm text-[#7aa3b4]">EC [20%]</th>
                <th className="border border-[rgba(0,170,210,0.14)] py-2 px-2 text-sm text-[#7aa3b4]">E1 [10%]</th>
                <th className="border border-[rgba(0,170,210,0.14)] py-2 px-2 text-sm text-[#7aa3b4]">E2 [20%]</th>
                <th className="border border-[rgba(0,170,210,0.14)] py-2 px-2 text-sm text-[#7aa3b4]">E3 [20%]</th>
                <th className="border border-[rgba(0,170,210,0.14)] py-2 px-2 text-sm text-[#7aa3b4]">EF [30%]</th>
                <th className="border border-[rgba(0,170,210,0.14)] py-2 px-2 text-sm text-[#7aa3b4]">PF</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <EditableGradeCell
                  cellId={`${id}-EC`}
                  label="EC"
                  displayValue={notasPrincipales?.EC || '--'}
                  rawEditableValue={notasPrincipales?.EC || ''}
                  isCalculated={ecEsCalculada}
                  isEdited={Boolean(notasEditadas?.EC)}
                  isArmed={activeCellId === `${id}-EC`}
                  onArmCell={onArmCell}
                  onChangeGrade={(val) => onEditGrade(id, 'EC', val)}
                  valueColorClass={ecEsCalculada ? obtenerColorCalculada() : obtenerColorEC()}
                />

                {EXAMENES_KEYS.map((key) => {
                  const valor = notasPrincipales?.[key] || '';
                  const esEditada = Boolean(notasEditadas?.[key]);
                  const esCalculada = !esEditada && modoCalculo !== 'ninguno' && !valor;
                  const cellId = `${id}-${key}`;

                  return (
                    <EditableGradeCell
                      key={key}
                      cellId={cellId}
                      label={key}
                      displayValue={esCalculada ? '0.0' : valor || '--'}
                      rawEditableValue={valor}
                      isCalculated={esCalculada}
                      isEdited={esEditada}
                      isArmed={activeCellId === cellId}
                      onArmCell={onArmCell}
                      onChangeGrade={(val) => onEditGrade(id, key, val)}
                      valueColorClass={esCalculada ? 'text-[#3d6070]' : obtenerColorNota(valor)}
                    />
                  );
                })}

                <td
                  className={`border border-[rgba(0,170,210,0.14)] py-2 px-2 text-center font-bold text-lg bg-[#0b1118] ${
                    !tieneEdiciones && modoCalculo !== 'ninguno' && notasPrincipales?.PF
                      ? 'text-[#3d6070]'
                      : obtenerColorNota(notasPrincipales?.PF || '')
                  }`}
                >
                  {notasPrincipales?.PF || '--'}
                  {tieneEdiciones ? (
                    <div className="text-[10px] font-mono text-[#00aad2] font-normal">sim</div>
                  ) : (
                    modoCalculo !== 'ninguno' &&
                    notasPrincipales?.PF && <div className="text-xs text-[#3d6070]">calc</div>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabla de evaluaciones continuas */}
      {cantidadContinuas > 0 && evaluacionesMostrar.length > 0 && (
        <div className="mb-2">
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-[#0b1118]">
                  {evaluacionesMostrar.map((ec) => (
                    <th
                      key={`header-${ec.label}`}
                      className={`border border-[rgba(0,170,210,0.14)] py-2 px-2 text-sm font-semibold ${
                        ec.esCalculada ? 'text-[#3d6070]' : 'text-[#7aa3b4]'
                      }`}
                    >
                      {ec.label}
                      {ec.esCalculada && <span className="text-xs text-[#3d6070] block">calc</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {evaluacionesMostrar.map((ec) => {
                    const cellId = `${id}-${ec.label}`;
                    return (
                      <EditableGradeCell
                        key={`value-${ec.label}`}
                        cellId={cellId}
                        label={ec.label}
                        displayValue={ec.value}
                        rawEditableValue={ec.rawValue}
                        isCalculated={ec.esCalculada}
                        isEdited={ec.esEditada}
                        isArmed={activeCellId === cellId}
                        onArmCell={onArmCell}
                        onChangeGrade={(val) => onEditGrade(id, ec.label, val)}
                        valueColorClass={
                          ec.esCalculada || ec.value === '+ EC'
                            ? 'text-[#3d6070]'
                            : obtenerColorNota(ec.value)
                        }
                        bgClassName={ec.esCalculada ? 'bg-[#0b1118]' : ''}
                      />
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[#3d6070] mt-1 italic">
            {modoCalculo === 'ninguno' && (
              <>
                {cantidadContinuas} EC habilitadas •{' '}
                {Object.values(evaluacionesContinuas).filter((val) => val && val.trim() !== '').length}{' '}
                con nota registrada
              </>
            )}
            {modoCalculo === 'habilitadas' && (
              <>
                Mostrando {cantidadContinuas} EC habilitadas •{' '}
                {evaluacionesMostrar.filter((ec) => !ec.esCalculada).length} con nota •{' '}
                {evaluacionesMostrar.filter((ec) => ec.esCalculada).length} calculadas (0.0)
              </>
            )}
            {modoCalculo === 'publicadas' && (
              <>
                Mostrando {evaluacionesMostrar.filter((ec) => ec.value !== '+ EC').length} EC con nota publicada
              </>
            )}
          </p>
        </div>
      )}

      {prediccion && onSimularPrediccion && (
        <PrediccionParcialPanel
          prediccion={prediccion}
          onSimularNotas={(e3, ef) => onSimularPrediccion(id, e3, ef)}
        />
      )}
    </div>
  );
};

export default CursoCard;
