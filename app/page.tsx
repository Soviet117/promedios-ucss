'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  CampoNotaEditable,
  CampoNotaPrincipalEditable,
  Curso,
  EdicionesCurso,
  ModoCalculo,
  PrediccionCurso,
} from './types';
import DashboardHeader from './components/DashboardHeader';
import CursosGrid from './components/CursosGrid';
import LoginForm from './components/LoginForm/LoginForm';
import { loginConBackendReal } from './services/apiService';
import {
  aplicarEdicionesYCalcular,
  calcularPrediccionPostParcial2,
} from './services/calculos';
import { APP_VERSION } from '@/lib/version';

const PRINCIPALES_EDITABLES = new Set<string>(['EC', 'E1', 'E2', 'E3', 'EF']);

export default function HomePage() {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cursosOriginales, setCursosOriginales] = useState<Curso[]>([]);
  const [edicionesPorCurso, setEdicionesPorCurso] = useState<Record<string, EdicionesCurso>>({});
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [modoCalculo, setModoCalculo] = useState<ModoCalculo>('ninguno');

  // Precalienta el endpoint y el socket TLS/Keep-Alive hacia la intranet al abrir la app
  useEffect(() => {
    if (!isLoggedIn) {
      fetch('/api/warmup', { cache: 'no-store' }).catch(() => {});
    }
  }, [isLoggedIn]);

  const cursos = useMemo(() => {
    if (cursosOriginales.length === 0) return [];
    return aplicarEdicionesYCalcular(cursosOriginales, edicionesPorCurso, modoCalculo);
  }, [cursosOriginales, edicionesPorCurso, modoCalculo]);

  const prediccionesPorCurso = useMemo(() => {
    const mapa: Record<string, PrediccionCurso> = {};
    for (const cursoOriginal of cursosOriginales) {
      mapa[cursoOriginal.id] = calcularPrediccionPostParcial2(cursoOriginal);
    }
    return mapa;
  }, [cursosOriginales]);

  const hayEdicionesActivas = Object.keys(edicionesPorCurso).length > 0;

  const handleEditGrade = useCallback(
    (cursoId: string, campo: CampoNotaEditable, valor: string) => {
      setEdicionesPorCurso((prev) => {
        const cursoOrig = cursosOriginales.find((c) => c.id === cursoId);
        const actual = prev[cursoId] || {};
        const nextPrincipales = { ...(actual.notasPrincipales || {}) };
        const nextContinuas = { ...(actual.evaluacionesContinuas || {}) };

        if (PRINCIPALES_EDITABLES.has(campo)) {
          const key = campo as CampoNotaPrincipalEditable;
          const origVal = cursoOrig?.notasPrincipales[key] ?? '';
          if (valor === origVal) {
            delete nextPrincipales[key];
          } else {
            nextPrincipales[key] = valor;
          }
        } else {
          const origVal = cursoOrig?.evaluacionesContinuas[campo] ?? '';
          if (valor === origVal) {
            delete nextContinuas[campo];
          } else {
            nextContinuas[campo] = valor;
          }
          // Si edita una continua, libera EC directo para recalcular EC automáticamente
          delete nextPrincipales.EC;
        }

        const tienePrincipales = Object.keys(nextPrincipales).length > 0;
        const tieneContinuas = Object.keys(nextContinuas).length > 0;

        if (!tienePrincipales && !tieneContinuas) {
          const restante = { ...prev };
          delete restante[cursoId];
          return restante;
        }

        return {
          ...prev,
          [cursoId]: {
            notasPrincipales: tienePrincipales ? nextPrincipales : undefined,
            evaluacionesContinuas: tieneContinuas ? nextContinuas : undefined,
          },
        };
      });
    },
    [cursosOriginales],
  );

  const handleSimularPrediccion = useCallback(
    (cursoId: string, e3?: number, ef?: number) => {
      setEdicionesPorCurso((prev) => {
        const actual = prev[cursoId] || {};
        const nextPrincipales = { ...(actual.notasPrincipales || {}) };
        if (e3 !== undefined) nextPrincipales.E3 = String(e3);
        if (ef !== undefined) nextPrincipales.EF = String(ef);

        return {
          ...prev,
          [cursoId]: {
            ...actual,
            notasPrincipales: nextPrincipales,
          },
        };
      });
    },
    [],
  );

  const handleRestaurarCurso = useCallback((cursoId: string) => {
    setEdicionesPorCurso((prev) => {
      if (!prev[cursoId]) return prev;
      const restante = { ...prev };
      delete restante[cursoId];
      return restante;
    });
  }, []);

  const handleRestaurarTodo = useCallback(() => {
    setEdicionesPorCurso({});
  }, []);

  const handleLoginReal = async (usuarioInput: string, passwordInput: string) => {
    setCargando(true);
    setError(null);

    const resultado = await loginConBackendReal(usuarioInput, passwordInput);

    if (resultado.success && resultado.cursos) {
      setCursosOriginales(resultado.cursos);
      setEdicionesPorCurso({});
      setIsLoggedIn(true);
      setError(null);
    } else {
      setError(resultado.error || 'Error desconocido');
      setCursosOriginales([]);
      setEdicionesPorCurso({});
      setIsLoggedIn(false);
    }

    setCargando(false);
  };

  const handleLogout = () => {
    setUsuario('');
    setPassword('');
    setCursosOriginales([]);
    setEdicionesPorCurso({});
    setIsLoggedIn(false);
    setError(null);
    setModoCalculo('ninguno');
  };

  if (isLoggedIn && cursos.length > 0) {
    return (
      <div className="min-h-screen bg-[#0b1118] p-4 md:p-8">
        <div className="fixed top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#00aad2] to-transparent opacity-30"></div>

        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            usuario={usuario}
            cursos={cursos}
            onLogout={handleLogout}
            modoCalculo={modoCalculo}
            onModoCalculoChange={setModoCalculo}
            hayEdicionesActivas={hayEdicionesActivas}
            onRestaurarTodo={handleRestaurarTodo}
          />
          <CursosGrid
            cursos={cursos}
            modoCalculo={modoCalculo}
            prediccionesPorCurso={prediccionesPorCurso}
            onEditGrade={handleEditGrade}
            onRestaurarCurso={handleRestaurarCurso}
            onSimularPrediccion={handleSimularPrediccion}
          />
        </div>

        <div className="mt-8 text-center">
          <p className="text-[10px] font-mono text-[#3d6070]">
            <span className="text-[#00aad2]">UCSS</span> Promedio_calculator v{APP_VERSION}
          </p>
        </div>
      </div>
    );
  }

  return (
    <LoginForm
      cargando={cargando}
      error={error}
      usuario={usuario}
      password={password}
      onLoginReal={handleLoginReal}
      onUsuarioChange={setUsuario}
      onPasswordChange={setPassword}
    />
  );
}
