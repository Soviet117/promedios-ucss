'use client';
import { useEffect, useState } from 'react';
import { CampoNotaEditable, Curso, ModoCalculo, PrediccionCurso } from '../types';
import CursoCard from './CursoCard';

interface CursosGridProps {
  cursos: Curso[];
  modoCalculo: ModoCalculo;
  prediccionesPorCurso?: Record<string, PrediccionCurso>;
  onEditGrade?: (cursoId: string, campo: CampoNotaEditable, valor: string) => void;
  onRestaurarCurso?: (cursoId: string) => void;
  onSimularPrediccion?: (cursoId: string, e3?: number, ef?: number) => void;
}

const NOOP = () => {};

export default function CursosGrid({
  cursos,
  modoCalculo,
  prediccionesPorCurso = {},
  onEditGrade = NOOP,
  onRestaurarCurso = NOOP,
  onSimularPrediccion = NOOP,
}: CursosGridProps) {
  const [activeCellId, setActiveCellId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeCellId) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-editable-cell="true"]')) {
        setActiveCellId(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDownOutside);
    return () => document.removeEventListener('pointerdown', handlePointerDownOutside);
  }, [activeCellId]);

  if (cursos.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 text-6xl mb-4"></div>
        <h3 className="text-xl font-semibold text-gray-600 mb-2">
          No se encontraron cursos
        </h3>
        <p className="text-gray-500">
          Intenta iniciar sesión nuevamente
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
      {cursos.map((curso) => (
        <CursoCard
          key={curso.id}
          id={curso.id}
          nombre={curso.nombre}
          codigo={curso.codigo}
          creditos={curso.creditos}
          tipo={curso.tipo}
          docente={curso.docente}
          notasPrincipales={curso.notasPrincipales}
          evaluacionesContinuas={curso.evaluacionesContinuas}
          cantidadContinuas={curso.cantidadContinuas}
          notasCalculadas={curso.notasCalculadas}
          notasEditadas={curso.notasEditadas}
          modoCalculo={modoCalculo}
          prediccion={prediccionesPorCurso[curso.id]}
          activeCellId={activeCellId}
          onArmCell={setActiveCellId}
          onEditGrade={onEditGrade}
          onRestaurarCurso={onRestaurarCurso}
          onSimularPrediccion={onSimularPrediccion}
        />
      ))}
    </div>
  );
}
