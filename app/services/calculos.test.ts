import { describe, expect, it } from 'vitest';
import {
  actualizarCursosConModoCalculo,
  calcularCreditosTotales,
  calcularPromedioEC,
  calcularPromedioFinal,
  calcularPromedioPonderado,
  contarCursosAprobados,
  contarCursosDesaprobados,
} from './calculos';
import { Curso } from '../types';

const crearCursoBase = (overrides: Partial<Curso> = {}): Curso => ({
  id: 'curso_1',
  nombre: 'Ingeniería de Software',
  codigo: 'IS-101',
  creditos: 4,
  tipo: 'Obligatorio',
  docente: 'Docente Demo',
  notasPrincipales: {
    EC: '14.00',
    E1: '12',
    E2: '15',
    E3: '16',
    EF: '14',
    PF: '14.40',
  },
  evaluacionesContinuas: {
    EC1: '16',
    EC2: '12',
    EC3: '',
    EC4: '',
  },
  cantidadContinuas: 4,
  promedioFinal: '14.40',
  ...overrides,
});

describe('calculos.ts — preservación exacta de la lógica de negocio', () => {
  it('modo "ninguno" devuelve EC publicado sin marcar como calculado', () => {
    const curso = crearCursoBase();
    expect(calcularPromedioEC(curso, 'ninguno')).toEqual({
      valor: '14.00',
      esCalculado: false,
    });
  });

  it('modo "habilitadas" divide entre todas las EC habilitadas (vacías = 0)', () => {
    const curso = crearCursoBase();
    expect(calcularPromedioEC(curso, 'habilitadas')).toEqual({
      valor: '7.00',
      esCalculado: true,
    });
  });

  it('modo "publicadas" divide solo entre las EC con nota publicada', () => {
    const curso = crearCursoBase();
    expect(calcularPromedioEC(curso, 'publicadas')).toEqual({
      valor: '14.00',
      esCalculado: true,
    });
  });

  it('calcularPromedioFinal aplica exactamente 20% EC + 10% E1 + 20% E2 + 20% E3 + 30% EF', () => {
    const curso = crearCursoBase();
    // 14*0.2 + 12*0.1 + 15*0.2 + 16*0.2 + 14*0.3 = 2.8 + 1.2 + 3.0 + 3.2 + 4.2 = 14.40
    expect(calcularPromedioFinal(curso, '14.00', false)).toEqual({
      valor: '14.40',
      esCalculado: false,
    });
  });

  it('calcularPromedioFinal devuelve promedioFinal existente si EC está vacío', () => {
    const curso = crearCursoBase({ promedioFinal: '11.50' });
    expect(calcularPromedioFinal(curso, '', false)).toEqual({
      valor: '11.50',
      esCalculado: false,
    });
  });

  it('actualizarCursosConModoCalculo recalcula EC y PF para toda la lista', () => {
    const cursos = [crearCursoBase()];
    const resultado = actualizarCursosConModoCalculo(cursos, 'habilitadas');
    expect(resultado[0].notasPrincipales.EC).toBe('7.00');
    // 7*0.2 + 12*0.1 + 15*0.2 + 16*0.2 + 14*0.3 = 1.4 + 1.2 + 3.0 + 3.2 + 4.2 = 13.00
    expect(resultado[0].notasPrincipales.PF).toBe('13.00');
    expect(resultado[0].notasCalculadas).toEqual({
      ecCalculado: true,
      pfCalculado: true,
    });
  });

  it('calcularPromedioPonderado pondera correctamente según créditos', () => {
    const cursos = [
      crearCursoBase({ id: '1', creditos: 4, notasPrincipales: { PF: '16.00' }, promedioFinal: '16.00' }),
      crearCursoBase({ id: '2', creditos: 2, notasPrincipales: { PF: '10.00' }, promedioFinal: '10.00' }),
    ];
    // (16*4 + 10*2) / (4+2) = 84 / 6 = 14.00
    expect(calcularPromedioPonderado(cursos)).toBe('14.00');
  });

  it('contarCursosAprobados y contarCursosDesaprobados usan el umbral 10.50', () => {
    const cursos = [
      crearCursoBase({ id: '1', notasPrincipales: { PF: '10.50' }, promedioFinal: '10.50' }),
      crearCursoBase({ id: '2', notasPrincipales: { PF: '10.49' }, promedioFinal: '10.49' }),
      crearCursoBase({ id: '3', notasPrincipales: { PF: '15.00' }, promedioFinal: '15.00' }),
    ];
    expect(contarCursosAprobados(cursos)).toBe(2);
    expect(contarCursosDesaprobados(cursos)).toBe(1);
    expect(calcularCreditosTotales(cursos)).toBe(12);
  });
});
