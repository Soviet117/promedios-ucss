'use client';

import { useState, useEffect, useMemo, useCallback, useSyncExternalStore } from 'react';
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
import OfflineView from './components/OfflineView';
import { loginConBackendReal } from './services/apiService';
import {
  aplicarEdicionesYCalcular,
  calcularPrediccionPostParcial2,
} from './services/calculos';
import { APP_VERSION } from '@/lib/version';

const PRINCIPALES_EDITABLES = new Set<string>(['EC', 'E1', 'E2', 'E3', 'EF']);

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

export default function HomePage() {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cursosOriginales, setCursosOriginales] = useState<Curso[]>([]);
  const [edicionesPorCurso, setEdicionesPorCurso] = useState<Record<string, EdicionesCurso>>({});
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [modoCalculo, setModoCalculo] = useState<ModoCalculo>('habilitadas');

  // Precalienta el endpoint y el socket TLS/Keep-Alive hacia la intranet al abrir la app
  useEffect(() => {
    if (isOnline && !isLoggedIn) {
      fetch('/api/warmup', { cache: 'no-store' }).catch(() => {});
    }
  }, [isOnline, isLoggedIn]);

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

  const cantidadContinuasBasePorCurso = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const cursoOriginal of cursosOriginales) {
      mapa[cursoOriginal.id] = cursoOriginal.cantidadContinuas || 0;
    }
    return mapa;
  }, [cursosOriginales]);

  const semestreActivo = useMemo(
    () => cursosOriginales.find((c) => Boolean(c.semestre))?.semestre,
    [cursosOriginales],
  );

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
          if (valor === origVal || (key === 'EC' && valor === '')) {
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
          delete nextPrincipales.EC;
        }

        const tienePrincipales = Object.keys(nextPrincipales).length > 0;
        const tieneContinuas = Object.keys(nextContinuas).length > 0;
        const tieneExtras = Boolean(actual.extraContinuas && actual.extraContinuas > 0);

        if (!tienePrincipales && !tieneContinuas && !tieneExtras) {
          const restante = { ...prev };
          delete restante[cursoId];
          return restante;
        }

        return {
          ...prev,
          [cursoId]: {
            ...actual,
            notasPrincipales: tienePrincipales ? nextPrincipales : undefined,
            evaluacionesContinuas: tieneContinuas ? nextContinuas : undefined,
          },
        };
      });
    },
    [cursosOriginales],
  );

  const handleAddExtraEc = useCallback((cursoId: string) => {
    setEdicionesPorCurso((prev) => {
      const actual = prev[cursoId] || {};
      return {
        ...prev,
        [cursoId]: {
          ...actual,
          extraContinuas: (actual.extraContinuas || 0) + 1,
        },
      };
    });
  }, []);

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
    setModoCalculo('habilitadas');
  };

  if (!isOnline) {
    return <OfflineView onRetry={() => window.location.reload()} />;
  }

  if (isLoggedIn && cursos.length > 0) {
    return (
      <div className="min-h-dvh">
        <DashboardHeader
          usuario={usuario}
          cursos={cursos}
          semestre={semestreActivo}
          onLogout={handleLogout}
          modoCalculo={modoCalculo}
          onModoCalculoChange={setModoCalculo}
          hayEdicionesActivas={hayEdicionesActivas}
          onRestaurarTodo={handleRestaurarTodo}
        />

        <main className="mx-auto max-w-[1328px] px-4 pb-8 sm:px-8">
          <CursosGrid
            cursos={cursos}
            cantidadContinuasBasePorCurso={cantidadContinuasBasePorCurso}
            modoCalculo={modoCalculo}
            prediccionesPorCurso={prediccionesPorCurso}
            onEditGrade={handleEditGrade}
            onAddExtraEc={handleAddExtraEc}
            onRestaurarCurso={handleRestaurarCurso}
            onSimularPrediccion={handleSimularPrediccion}
          />

          <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm text-muted">
            <span>Promedios UCSS · Herramienta no oficial</span>
            <span>v{APP_VERSION}</span>
          </footer>
        </main>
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
