import { describe, expect, it } from 'vitest';
import {
  actualizarCursosConModoCalculo,
  aplicarEdicionesYCalcular,
  calcularCreditosTotales,
  calcularPrediccionPostParcial2,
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

describe('aplicarEdicionesYCalcular — simulación interactiva', () => {
  it('recalcula EC y PF al editar una evaluación continua en modo "habilitadas"', () => {
    const original = crearCursoBase({
      notasPrincipales: { EC: '', E1: '10', E2: '10', E3: '', EF: '', PF: '' },
      promedioFinal: '',
    });

    const resultado = aplicarEdicionesYCalcular(
      [original],
      {
        curso_1: {
          evaluacionesContinuas: { EC3: '16', EC4: '16' },
          notasPrincipales: { E3: '12', EF: '11' },
        },
      },
      'habilitadas',
    );

    // EC = (16+12+16+16)/4 = 15.00; PF = 15*0.2 + 10*0.1 + 10*0.2 + 12*0.2 + 11*0.3 = 3 + 1 + 2 + 2.4 + 3.3 = 11.70
    expect(resultado[0].notasPrincipales.EC).toBe('15.00');
    expect(resultado[0].notasPrincipales.PF).toBe('11.70');
    expect(resultado[0].notasEditadas).toEqual({
      EC3: true,
      EC4: true,
      E3: true,
      EF: true,
    });
  });

  it('permite editar EC directamente y restaura el estado original al quitar ediciones', () => {
    const original = crearCursoBase();
    const editado = aplicarEdicionesYCalcular(
      [original],
      { curso_1: { notasPrincipales: { EC: '18' } } },
      'habilitadas',
    );
    expect(editado[0].notasPrincipales.EC).toBe('18');
    // 18*0.2 + 12*0.1 + 15*0.2 + 16*0.2 + 14*0.3 = 3.6 + 1.2 + 3.0 + 3.2 + 4.2 = 15.20
    expect(editado[0].notasPrincipales.PF).toBe('15.20');

    const restaurado = aplicarEdicionesYCalcular([original], {}, 'habilitadas');
    expect(restaurado[0].notasPrincipales.EC).toBe('7.00');
    expect(restaurado[0].notasPrincipales.PF).toBe('13.00');
    expect(restaurado[0].notasEditadas).toBeUndefined();
  });

  it('soporta extraContinuas (+ EC) en modo "publicadas"', () => {
    const original = crearCursoBase({
      evaluacionesContinuas: { EC1: '14', EC2: '14' },
      cantidadContinuas: 2,
    });
    const res = aplicarEdicionesYCalcular(
      [original],
      {
        curso_1: {
          extraContinuas: 1,
          evaluacionesContinuas: { EC3: '20' },
        },
      },
      'publicadas',
    );
    expect(res[0].cantidadContinuas).toBe(3);
    // (14 + 14 + 20) / 3 = 16.00
    expect(res[0].notasPrincipales.EC).toBe('16.00');
  });
});

describe('calcularPrediccionPostParcial2 — candado en E2 y predicción con EC publicadas', () => {
  it('permanece INACTIVO si E2 aún no está publicado en intranet', () => {
    const sinE2 = crearCursoBase({
      notasPrincipales: { EC: '', E1: '12', E2: '', E3: '', EF: '', PF: '' },
    });
    expect(calcularPrediccionPostParcial2(sinE2).activo).toBe(false);

    const conE2Guiones = crearCursoBase({
      notasPrincipales: { EC: '', E1: '12', E2: '--', E3: '', EF: '', PF: '' },
    });
    expect(calcularPrediccionPostParcial2(conE2Guiones).activo).toBe(false);
  });

  it('permanece INACTIVO si E3 y EF ya están publicados', () => {
    const completo = crearCursoBase();
    expect(calcularPrediccionPostParcial2(completo).activo).toBe(false);
  });

  it('calcula E3 y EF mínimos usando EC publicadas cuando E2 ya está publicada', () => {
    // EC publicadas = (11+11)/2 = 11.00; E1 = 8; E2 = 9
    // Acumulado = 11*0.2 + 8*0.1 + 9*0.2 = 2.2 + 0.8 + 1.8 = 4.80; falta 5.70
    // Con E3=12, EF=11 => 2.4 + 3.3 = 5.70 => PF = 10.50 exacto
    const curso = crearCursoBase({
      notasPrincipales: { EC: '', E1: '8', E2: '9', E3: '', EF: '', PF: '' },
      evaluacionesContinuas: { EC1: '11', EC2: '11', EC3: '', EC4: '' },
      cantidadContinuas: 4,
    });

    const pred = calcularPrediccionPostParcial2(curso);
    expect(pred.activo).toBe(true);
    expect(pred.estado).toBe('alcanzable');
    expect(pred.modo).toBe('e3_y_ef');
    expect(pred.ecPublicadasUsada).toBe('11.00');
    expect(pred.e3Sugerido).toBe(12);
    expect(pred.efSugerido).toBe(11);
    expect(pred.pfProyectado).toBe('10.50');
  });

  it('calcula solo EF cuando E3 ya fue publicada', () => {
    // EC publicadas = 10; E1 = 10; E2 = 10; E3 = 10 => Acumulado = 2 + 1 + 2 + 2 = 7.00
    // Falta 3.50 => EF = 12 (0.3*12 = 3.60 -> 10.60)
    const curso = crearCursoBase({
      notasPrincipales: { EC: '', E1: '10', E2: '10', E3: '10', EF: '', PF: '' },
      evaluacionesContinuas: { EC1: '10', EC2: '', EC3: '', EC4: '' },
    });

    const pred = calcularPrediccionPostParcial2(curso);
    expect(pred.activo).toBe(true);
    expect(pred.modo).toBe('solo_ef');
    expect(pred.estado).toBe('alcanzable');
    expect(pred.efSugerido).toBe(12);
    expect(pred.pfProyectado).toBe('10.60');
  });

  it('detecta estados pendiente_continuas, ya_aprobado e inalcanzable', () => {
    // Caso real de la captura: EC1=18, EC2=17 (EC3, EC4 vacías), E1=16, E2=18.5, E3=16, EF=''
    // Con EC pub (17.50) suma 12.00 >= 10.50, pero faltando 2 EC el piso real asegurado es 10.25 (<10.50)
    const conContinuasPendientes = crearCursoBase({
      notasPrincipales: { EC: '', E1: '16', E2: '18.50', E3: '16', EF: '', PF: '' },
      evaluacionesContinuas: { EC1: '18', EC2: '17', EC3: '', EC4: '' },
      cantidadContinuas: 4,
    });
    const predPendiente = calcularPrediccionPostParcial2(conContinuasPendientes);
    expect(predPendiente.activo).toBe(true);
    expect(predPendiente.estado).toBe('pendiente_continuas');
    expect(predPendiente.continuasPendientes).toBe(2);
    expect(predPendiente.efSugerido).toBe(1);

    const yaAprobado = crearCursoBase({
      notasPrincipales: { EC: '', E1: '19', E2: '20', E3: '15', EF: '', PF: '' },
      evaluacionesContinuas: { EC1: '20', EC2: '20', EC3: '20', EC4: '20' },
      cantidadContinuas: 4,
    });
    expect(calcularPrediccionPostParcial2(yaAprobado).estado).toBe('ya_aprobado');

    const imposible = crearCursoBase({
      notasPrincipales: { EC: '', E1: '0', E2: '1', E3: '', EF: '', PF: '' },
      evaluacionesContinuas: { EC1: '0', EC2: '0' },
    });
    const predImposible = calcularPrediccionPostParcial2(imposible);
    expect(predImposible.activo).toBe(true);
    expect(predImposible.estado).toBe('inalcanzable');
    expect(predImposible.pfMaximoPosible).toBe('10.20');
  });
});
