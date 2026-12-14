'use client';

import { CampoNotaEditable, Curso, ModoCalculo, PrediccionCurso } from '../types';
import CursoCard from './CursoCard';
import { Icon } from './Icon';

interface CursosGridProps {
  cursos: Curso[];
  cantidadContinuasBasePorCurso?: Record<string, number>;
  modoCalculo: ModoCalculo;
  prediccionesPorCurso?: Record<string, PrediccionCurso>;
  onEditGrade?: (cursoId: string, campo: CampoNotaEditable, valor: string) => void;
  onAddExtraEc?: (cursoId: string) => void;
  onRestaurarCurso?: (cursoId: string) => void;
  onSimularPrediccion?: (cursoId: string, e3?: number, ef?: number) => void;
}

const NOOP = () => {};

export default function CursosGrid({
  cursos,
  cantidadContinuasBasePorCurso = {},
  modoCalculo,
  prediccionesPorCurso = {},
  onEditGrade = NOOP,
  onAddExtraEc = NOOP,
  onRestaurarCurso = NOOP,
  onSimularPrediccion = NOOP,
}: CursosGridProps) {
  if (cursos.length === 0) {
    return (
      <div className="py-12 text-center">
        <h3 className="mb-2 text-xl font-semibold text-ink">No se encontraron cursos</h3>
        <p className="text-muted">Intenta iniciar sesión nuevamente</p>
      </div>
    );
  }

  return (
    <section className="mt-6" aria-labelledby="courses-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-primary">
            <Icon name="book" size={21} />
          </span>
          <h2 id="courses-heading" className="text-xl font-bold tracking-[-.025em]">
            Mis cursos
          </h2>
          <span className="rounded-full bg-[#dcebf8] px-2.5 py-0.5 text-[12px] font-bold text-[#245481]">
            {cursos.length} cursos
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {cursos.map((curso) => (
          <CursoCard
            key={curso.id}
            id={curso.id}
            nombre={curso.nombre}
            codigo={curso.codigo}
            creditos={curso.creditos}
            tipo={curso.tipo}
            docente={curso.docente}
            semestre={curso.semestre}
            notasPrincipales={curso.notasPrincipales}
            evaluacionesContinuas={curso.evaluacionesContinuas}
            cantidadContinuas={curso.cantidadContinuas}
            cantidadContinuasBase={cantidadContinuasBasePorCurso[curso.id]}
            notasCalculadas={curso.notasCalculadas}
            notasEditadas={curso.notasEditadas}
            modoCalculo={modoCalculo}
            prediccion={prediccionesPorCurso[curso.id]}
            onEditGrade={onEditGrade}
            onAddExtraEc={onAddExtraEc}
            onRestaurarCurso={onRestaurarCurso}
            onSimularPrediccion={onSimularPrediccion}
          />
        ))}
      </div>
    </section>
  );
}
