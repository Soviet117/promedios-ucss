import { describe, expect, it } from 'vitest';
import { formatGradeDisplay } from './EditableGradeCell';
import { aplicarEdicionesYCalcular } from '../services/calculos';
import type { Curso } from '../types';

describe('EditableGradeCell — renderizado de EC calculado vs celdas vacías 0.0', () => {
  it('muestra el promedio real de EC (ej. 17.50) en ambos modos y no 0.0', () => {
    const cursoCaptura: Curso = {
      id: 'curso_1',
      nombre: 'Curso Captura',
      codigo: 'CC-101',
      creditos: 4,
      tipo: 'Obligatorio',
      docente: 'Docente',
      notasPrincipales: {
        EC: '',
        E1: '14.00',
        E2: '15.50',
        E3: '19.00',
        EF: '14.00',
        PF: '',
      },
      evaluacionesContinuas: {
        EC1: '18.00',
        EC2: '18.00',
        EC3: '17.00',
        EC4: '17.00',
      },
      cantidadContinuas: 4,
      promedioFinal: '',
    };

    const enHabilitadas = aplicarEdicionesYCalcular([cursoCaptura], {}, 'habilitadas')[0];
    expect(enHabilitadas.notasPrincipales.EC).toBe('17.50');
    expect(enHabilitadas.notasPrincipales.PF).toBe('16.00');
    expect(formatGradeDisplay(enHabilitadas.notasPrincipales.EC || '', false)).toEqual({
      text: '17.50',
      empty: false,
    });

    const enPublicadas = aplicarEdicionesYCalcular([cursoCaptura], {}, 'publicadas')[0];
    expect(enPublicadas.notasPrincipales.EC).toBe('17.50');
    expect(enPublicadas.notasPrincipales.PF).toBe('16.00');
    expect(formatGradeDisplay(enPublicadas.notasPrincipales.EC || '', false)).toEqual({
      text: '17.50',
      empty: false,
    });
  });

  it('actualiza el texto de EC al cambiar entre "Por habilitadas" y "Por publicadas" con EC vacías', () => {
    const cursoParcial: Curso = {
      id: 'curso_2',
      nombre: 'Curso Parcial',
      codigo: 'CP-102',
      creditos: 3,
      tipo: 'Obligatorio',
      docente: 'Docente',
      notasPrincipales: { EC: '', E1: '14', E2: '15', E3: '', EF: '', PF: '' },
      evaluacionesContinuas: { EC1: '18', EC2: '16', EC3: '', EC4: '' },
      cantidadContinuas: 4,
      promedioFinal: '',
    };

    const hab = aplicarEdicionesYCalcular([cursoParcial], {}, 'habilitadas')[0];
    expect(formatGradeDisplay(hab.notasPrincipales.EC || '', false)).toEqual({
      text: '8.50',
      empty: false,
    });

    const pub = aplicarEdicionesYCalcular([cursoParcial], {}, 'publicadas')[0];
    expect(formatGradeDisplay(pub.notasPrincipales.EC || '', false)).toEqual({
      text: '17.00',
      empty: false,
    });
  });

  it('mantiene 0.0 con empty=true únicamente para casillas vacías (isPlaceholder=true) y — cuando no hay nota', () => {
    expect(formatGradeDisplay('0.0', true)).toEqual({ text: '0.0', empty: true });
    expect(formatGradeDisplay('', false)).toEqual({ text: '—', empty: true });
    expect(formatGradeDisplay('--', false)).toEqual({ text: '—', empty: true });
  });
});
