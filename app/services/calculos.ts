import {
  Curso,
  EdicionesCurso,
  ModoCalculo,
  PrediccionCurso,
  ResultadoCalculo,
} from '../types';

const NOTA_MINIMA_APROBATORIA = 10.5;

const parseNotaNumerica = (valor?: string): number | null => {
  if (!valor) return null;
  const limpio = valor.trim().replace(',', '.');
  if (!limpio || limpio === '--' || limpio.toUpperCase() === 'N/A' || limpio.toUpperCase() === 'NP') {
    return null;
  }
  const num = Number.parseFloat(limpio);
  return Number.isFinite(num) ? num : null;
};

// Logica para poder calcular EC según el modo seleccionado
export const calcularPromedioEC = (curso: Curso, modo: ModoCalculo): ResultadoCalculo => {
  if (modo === 'ninguno') {
    return { valor: curso.notasPrincipales.EC || '', esCalculado: false };
  }

  const evaluaciones = curso.evaluacionesContinuas;
  const cantidadHabilitadas = curso.cantidadContinuas || 0;

  if (modo === 'habilitadas') {
    // Calculamos el promedio dividiendo entre continuas habilitadas
    let suma = 0;
    for (let i = 1; i <= cantidadHabilitadas; i++) {
      const key = `EC${i}`;
      const valor = evaluaciones[key];
      if (valor && valor.trim() !== '') {
        suma += parseFloat(valor);
      }
    }

    if (cantidadHabilitadas > 0) {
      return {
        valor: (suma / cantidadHabilitadas).toFixed(2),
        esCalculado: true,
      };
    }
    return { valor: '', esCalculado: false };
  } else if (modo === 'publicadas') {
    // Calculamos el promedio solo con las notas publicadas
    let suma = 0;
    let contador = 0;

    for (let i = 1; i <= cantidadHabilitadas; i++) {
      const key = `EC${i}`;
      const valor = evaluaciones[key];
      if (valor && valor.trim() !== '') {
        suma += parseFloat(valor);
        contador++;
      }
    }

    if (contador > 0) {
      return {
        valor: (suma / contador).toFixed(2),
        esCalculado: true,
      };
    }
    return { valor: '', esCalculado: false };
  }

  return { valor: '', esCalculado: false };
};

// Función para calcular PF
export const calcularPromedioFinal = (
  curso: Curso,
  ecValor: string,
  ecEsCalculado: boolean,
): ResultadoCalculo => {
  if (!ecValor || ecValor.trim() === '') {
    return { valor: curso.promedioFinal || '', esCalculado: false };
  }

  const ecNum = parseFloat(ecValor) || 0;
  const e1Num = parseFloat(curso.notasPrincipales.E1 || '0') || 0;
  const e2Num = parseFloat(curso.notasPrincipales.E2 || '0') || 0;
  const e3Num = parseFloat(curso.notasPrincipales.E3 || '0') || 0;
  const efNum = parseFloat(curso.notasPrincipales.EF || '0') || 0;

  // Fórmula: EC*20% + E1*10% + E2*20% + E3*20% + EF*30%
  const pf = ecNum * 0.20 + e1Num * 0.10 + e2Num * 0.20 + e3Num * 0.20 + efNum * 0.30;

  return {
    valor: pf.toFixed(2),
    esCalculado: ecEsCalculado || !curso.notasPrincipales.PF,
  };
};

// Función para calcular Promedio Ponderado
export const calcularPromedioPonderado = (cursos: Curso[]): string => {
  let sumaPonderada = 0;
  let creditosTotales = 0;
  let cursosConNota = 0;

  cursos.forEach((curso) => {
    const pf = parseFloat(curso.notasPrincipales.PF || curso.promedioFinal || '0');
    const creditos = curso.creditos || 0;

    if (!isNaN(pf) && pf > 0 && creditos > 0) {
      sumaPonderada += pf * creditos;
      creditosTotales += creditos;
      cursosConNota++;
    }
  });

  if (creditosTotales > 0 && cursosConNota > 0) {
    return (sumaPonderada / creditosTotales).toFixed(2);
  }

  return '0.00';
};

export const contarCursosDesaprobados = (cursos: Curso[]): number => {
  return cursos.filter((curso) => {
    const pf = parseNotaNumerica(curso.notasPrincipales.PF || curso.promedioFinal);
    return pf !== null && pf < 10.50;
  }).length;
};

// Función para actualizar todos los cursos con el modo de cálculo
export const actualizarCursosConModoCalculo = (
  cursosOriginales: Curso[],
  modoCalculo: ModoCalculo,
): Curso[] => {
  return cursosOriginales.map((curso) => {
    const { valor: ecValor, esCalculado: ecEsCalculado } = calcularPromedioEC(curso, modoCalculo);
    const { valor: pfValor, esCalculado: pfEsCalculado } = calcularPromedioFinal(
      curso,
      ecValor,
      ecEsCalculado,
    );

    return {
      ...curso,
      notasPrincipales: {
        ...curso.notasPrincipales,
        EC: ecValor,
        PF: pfValor,
      },
      notasCalculadas: {
        ecCalculado: ecEsCalculado,
        pfCalculado: pfEsCalculado,
      },
    };
  });
};

/**
 * Combina las notas originales con las ediciones simuladas por el estudiante
 * y recalcula EC, PF y las marcas de campos editados sin mutar el estado original.
 */
export const aplicarEdicionesYCalcular = (
  cursosOriginales: Curso[],
  edicionesPorCurso: Record<string, EdicionesCurso>,
  modoCalculo: ModoCalculo,
): Curso[] => {
  return cursosOriginales.map((cursoOriginal) => {
    const ediciones = edicionesPorCurso[cursoOriginal.id];
    const tienePrincipalesEditadas = Boolean(
      ediciones?.notasPrincipales && Object.keys(ediciones.notasPrincipales).length > 0,
    );
    const tieneContinuasEditadas = Boolean(
      ediciones?.evaluacionesContinuas && Object.keys(ediciones.evaluacionesContinuas).length > 0,
    );
    const extraContinuas = ediciones?.extraContinuas || 0;

    if (!tienePrincipalesEditadas && !tieneContinuasEditadas && extraContinuas === 0) {
      return actualizarCursosConModoCalculo([cursoOriginal], modoCalculo)[0];
    }

    const notasCombinadas = {
      ...cursoOriginal.notasPrincipales,
      ...(ediciones?.notasPrincipales ?? {}),
    };

    const continuasCombinadas: Record<string, string> = {
      ...cursoOriginal.evaluacionesContinuas,
      ...(ediciones?.evaluacionesContinuas ?? {}),
    };

    const notasEditadas: Record<string, boolean> = {};
    if (ediciones?.notasPrincipales) {
      for (const [k, v] of Object.entries(ediciones.notasPrincipales)) {
        if (v !== undefined) notasEditadas[k] = true;
      }
    }
    if (ediciones?.evaluacionesContinuas) {
      for (const [k, v] of Object.entries(ediciones.evaluacionesContinuas)) {
        if (v !== undefined) notasEditadas[k] = true;
      }
    }

    const totalContinuas = Math.max(
      cursoOriginal.cantidadContinuas || 0,
      (cursoOriginal.cantidadContinuas || 0) + extraContinuas,
    );

    const cursoCombinado: Curso = {
      ...cursoOriginal,
      cantidadContinuas: totalContinuas,
      notasPrincipales: notasCombinadas,
      evaluacionesContinuas: continuasCombinadas,
    };

    let ecValor = notasCombinadas.EC || '';
    let ecEsCalculado = false;

    if (ediciones?.notasPrincipales?.EC !== undefined) {
      ecValor = ediciones.notasPrincipales.EC;
      ecEsCalculado = false;
    } else if (modoCalculo === 'habilitadas') {
      const resEc = calcularPromedioEC(
        { ...cursoCombinado, cantidadContinuas: cursoOriginal.cantidadContinuas },
        'habilitadas',
      );
      ecValor = resEc.valor;
      ecEsCalculado = resEc.esCalculado;
    } else if (modoCalculo === 'publicadas') {
      const resEc = calcularPromedioEC(cursoCombinado, 'publicadas');
      ecValor = resEc.valor;
      ecEsCalculado = resEc.esCalculado;
    } else if (tieneContinuasEditadas) {
      const resEc = calcularPromedioEC(cursoCombinado, 'publicadas');
      ecValor = resEc.valor;
      ecEsCalculado = resEc.esCalculado;
    }

    const ecNum = parseNotaNumerica(ecValor) ?? 0;
    const e1Num = parseNotaNumerica(notasCombinadas.E1) ?? 0;
    const e2Num = parseNotaNumerica(notasCombinadas.E2) ?? 0;
    const e3Num = parseNotaNumerica(notasCombinadas.E3) ?? 0;
    const efNum = parseNotaNumerica(notasCombinadas.EF) ?? 0;

    const pfNum = ecNum * 0.20 + e1Num * 0.10 + e2Num * 0.20 + e3Num * 0.20 + efNum * 0.30;

    return {
      ...cursoCombinado,
      notasPrincipales: {
        ...notasCombinadas,
        EC: ecValor,
        PF: pfNum.toFixed(2),
      },
      notasCalculadas: {
        ecCalculado: ecEsCalculado,
        pfCalculado: true,
      },
      notasEditadas,
    };
  });
};

/**
 * Predice las notas mínimas en E3 y EF para aprobar con >= 10.50 usando el promedio de
 * evaluaciones continuas publicadas. Se activa SOLO si E2 ya está publicada en intranet
 * y aún falta publicar E3 y/o EF.
 */
export const calcularPrediccionPostParcial2 = (cursoOriginal: Curso): PrediccionCurso => {
  const inactivo: PrediccionCurso = {
    activo: false,
    estado: 'inactivo',
    modo: 'ninguno',
    ecPublicadasUsada: '',
    puntosAcumulados: 0,
    puntosFaltantes: 0,
  };

  // Candado estricto: requiere Parcial 2 (E2) publicado oficialmente
  const e2Num = parseNotaNumerica(cursoOriginal.notasPrincipales.E2);
  if (e2Num === null) {
    return inactivo;
  }

  const e3Num = parseNotaNumerica(cursoOriginal.notasPrincipales.E3);
  const efNum = parseNotaNumerica(cursoOriginal.notasPrincipales.EF);

  // Si E3 y EF ya fueron publicados, el curso no necesita predicción
  if (e3Num !== null && efNum !== null) {
    return inactivo;
  }

  // Usar promedio de continuas publicadas (fallback a EC principal si no hay detalle)
  const ecPublicadasRes = calcularPromedioEC(cursoOriginal, 'publicadas');
  const ecNum =
    parseNotaNumerica(ecPublicadasRes.valor) ??
    parseNotaNumerica(cursoOriginal.notasPrincipales.EC) ??
    0;
  const ecPublicadasUsada = ecNum.toFixed(2);
  const e1Num = parseNotaNumerica(cursoOriginal.notasPrincipales.E1) ?? 0;

  // Evaluar también cuántas continuas habilitadas faltan por publicar y el piso real asegurado
  const totalHabilitadas = cursoOriginal.cantidadContinuas || 0;
  let continuasPublicadasCount = 0;
  for (let i = 1; i <= totalHabilitadas; i++) {
    if (parseNotaNumerica(cursoOriginal.evaluacionesContinuas[`EC${i}`]) !== null) {
      continuasPublicadasCount++;
    }
  }
  const continuasPendientes = Math.max(0, totalHabilitadas - continuasPublicadasCount);
  const ecHabilitadasRes = calcularPromedioEC(cursoOriginal, 'habilitadas');
  const ecAseguradaNum =
    continuasPendientes > 0
      ? (parseNotaNumerica(ecHabilitadasRes.valor) ?? 0)
      : ecNum;

  // Caso A: E3 ya publicada y solo falta EF
  if (e3Num !== null && efNum === null) {
    const puntosAcumulados = ecNum * 0.20 + e1Num * 0.10 + e2Num * 0.20 + e3Num * 0.20;
    const puntosAsegurados = ecAseguradaNum * 0.20 + e1Num * 0.10 + e2Num * 0.20 + e3Num * 0.20;
    const puntosFaltantes = Math.max(0, NOTA_MINIMA_APROBATORIA - puntosAcumulados);

    if (Number(puntosAcumulados.toFixed(2)) >= NOTA_MINIMA_APROBATORIA) {
      if (continuasPendientes === 0 || Number(puntosAsegurados.toFixed(2)) >= NOTA_MINIMA_APROBATORIA) {
        return {
          activo: true,
          estado: 'ya_aprobado',
          modo: 'solo_ef',
          ecPublicadasUsada,
          puntosAcumulados,
          puntosAsegurados,
          continuasPendientes,
          puntosFaltantes: 0,
          efSugerido: 0,
          pfProyectado: puntosAcumulados.toFixed(2),
        };
      }

      const faltaAsegurar = Math.max(0, NOTA_MINIMA_APROBATORIA - puntosAsegurados);
      let efAsegurar = 20;
      for (let ef = 0; ef <= 20; ef++) {
        if (Number((puntosAsegurados + ef * 0.30).toFixed(2)) >= NOTA_MINIMA_APROBATORIA) {
          efAsegurar = ef;
          break;
        }
      }

      return {
        activo: true,
        estado: 'pendiente_continuas',
        modo: 'solo_ef',
        ecPublicadasUsada,
        puntosAcumulados,
        puntosAsegurados,
        continuasPendientes,
        puntosFaltantes: faltaAsegurar,
        efSugerido: efAsegurar,
        pfProyectado: puntosAcumulados.toFixed(2),
      };
    }

    const pfMax = puntosAcumulados + 20 * 0.30;
    if (Number(pfMax.toFixed(2)) < NOTA_MINIMA_APROBATORIA) {
      return {
        activo: true,
        estado: 'inalcanzable',
        modo: 'solo_ef',
        ecPublicadasUsada,
        puntosAcumulados,
        puntosFaltantes,
        notaParejaDecimal: (puntosFaltantes / 0.30).toFixed(2),
        pfMaximoPosible: pfMax.toFixed(2),
      };
    }

    let efOptimo = 20;
    let pfOptimo = pfMax;
    for (let ef = 0; ef <= 20; ef++) {
      const pf = puntosAcumulados + ef * 0.30;
      if (Number(pf.toFixed(2)) >= NOTA_MINIMA_APROBATORIA) {
        efOptimo = ef;
        pfOptimo = pf;
        break;
      }
    }

    return {
      activo: true,
      estado: 'alcanzable',
      modo: 'solo_ef',
      ecPublicadasUsada,
      puntosAcumulados,
      puntosFaltantes,
      notaParejaDecimal: (puntosFaltantes / 0.30).toFixed(2),
      efSugerido: efOptimo,
      pfProyectado: pfOptimo.toFixed(2),
    };
  }

  // Caso B: Faltan tanto E3 como EF
  const puntosAcumulados = ecNum * 0.20 + e1Num * 0.10 + e2Num * 0.20;
  const puntosAsegurados = ecAseguradaNum * 0.20 + e1Num * 0.10 + e2Num * 0.20;
  const puntosFaltantes = Math.max(0, NOTA_MINIMA_APROBATORIA - puntosAcumulados);

  if (Number(puntosAcumulados.toFixed(2)) >= NOTA_MINIMA_APROBATORIA) {
    if (continuasPendientes === 0 || Number(puntosAsegurados.toFixed(2)) >= NOTA_MINIMA_APROBATORIA) {
      return {
        activo: true,
        estado: 'ya_aprobado',
        modo: 'e3_y_ef',
        ecPublicadasUsada,
        puntosAcumulados,
        puntosAsegurados,
        continuasPendientes,
        puntosFaltantes: 0,
        e3Sugerido: 0,
        efSugerido: 0,
        pfProyectado: puntosAcumulados.toFixed(2),
      };
    }

    const faltaAsegurar = Math.max(0, NOTA_MINIMA_APROBATORIA - puntosAsegurados);
    let e3Asegurar = 0;
    let efAsegurar = 0;
    let mejorAseg: { e3: number; ef: number; pf: number; maxNota: number; diff: number } | null = null;
    for (let e3 = 0; e3 <= 20; e3++) {
      for (let ef = 0; ef <= 20; ef++) {
        const pf = puntosAsegurados + e3 * 0.20 + ef * 0.30;
        if (Number(pf.toFixed(2)) < NOTA_MINIMA_APROBATORIA) continue;
        const cand = { e3, ef, pf, maxNota: Math.max(e3, ef), diff: Math.abs(e3 - ef) };
        if (
          !mejorAseg ||
          cand.maxNota < mejorAseg.maxNota ||
          (cand.maxNota === mejorAseg.maxNota && cand.pf < mejorAseg.pf - 1e-9) ||
          (cand.maxNota === mejorAseg.maxNota && Math.abs(cand.pf - mejorAseg.pf) <= 1e-9 && cand.diff < mejorAseg.diff)
        ) {
          mejorAseg = cand;
        }
      }
    }
    if (mejorAseg) {
      e3Asegurar = mejorAseg.e3;
      efAsegurar = mejorAseg.ef;
    }

    return {
      activo: true,
      estado: 'pendiente_continuas',
      modo: 'e3_y_ef',
      ecPublicadasUsada,
      puntosAcumulados,
      puntosAsegurados,
      continuasPendientes,
      puntosFaltantes: faltaAsegurar,
      e3Sugerido: e3Asegurar,
      efSugerido: efAsegurar,
      pfProyectado: puntosAcumulados.toFixed(2),
    };
  }

  const pfMax = puntosAcumulados + 20 * 0.20 + 20 * 0.30;
  if (Number(pfMax.toFixed(2)) < NOTA_MINIMA_APROBATORIA) {
    return {
      activo: true,
      estado: 'inalcanzable',
      modo: 'e3_y_ef',
      ecPublicadasUsada,
      puntosAcumulados,
      puntosFaltantes,
      notaParejaDecimal: (puntosFaltantes / 0.50).toFixed(2),
      pfMaximoPosible: pfMax.toFixed(2),
    };
  }

  let mejor: { e3: number; ef: number; pf: number; maxNota: number; diff: number } | null = null;

  for (let e3 = 0; e3 <= 20; e3++) {
    for (let ef = 0; ef <= 20; ef++) {
      const pf = puntosAcumulados + e3 * 0.20 + ef * 0.30;
      if (Number(pf.toFixed(2)) < NOTA_MINIMA_APROBATORIA) continue;

      const candidato = {
        e3,
        ef,
        pf,
        maxNota: Math.max(e3, ef),
        diff: Math.abs(e3 - ef),
      };

      if (!mejor) {
        mejor = candidato;
        continue;
      }

      if (candidato.maxNota !== mejor.maxNota) {
        if (candidato.maxNota < mejor.maxNota) mejor = candidato;
      } else if (Math.abs(candidato.pf - mejor.pf) > 1e-9) {
        if (candidato.pf < mejor.pf) mejor = candidato;
      } else if (candidato.diff < mejor.diff) {
        mejor = candidato;
      }
    }
  }

  return {
    activo: true,
    estado: 'alcanzable',
    modo: 'e3_y_ef',
    ecPublicadasUsada,
    puntosAcumulados,
    puntosFaltantes,
    notaParejaDecimal: (puntosFaltantes / 0.50).toFixed(2),
    e3Sugerido: mejor?.e3 ?? 20,
    efSugerido: mejor?.ef ?? 20,
    pfProyectado: (mejor?.pf ?? pfMax).toFixed(2),
  };
};

export const calcularCreditosTotales = (cursos: Curso[]): number => {
  return cursos.reduce((total, curso) => total + curso.creditos, 0);
};

export const contarCursosAprobados = (cursos: Curso[]): number => {
  return cursos.filter((curso) => {
    const pf = parseNotaNumerica(curso.notasPrincipales.PF || curso.promedioFinal);
    return pf !== null && pf >= 10.5;
  }).length;
};
