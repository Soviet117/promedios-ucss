'use client';

import { useState, useEffect, useMemo } from 'react';
import { Curso, ModoCalculo } from './types';
import DashboardHeader from './components/DashboardHeader';
import CursosGrid from './components/CursosGrid';
import LoginForm from './components/LoginForm/LoginForm';
import { loginConBackendReal } from './services/apiService';
import { actualizarCursosConModoCalculo } from './services/calculos';
import { APP_VERSION } from '@/lib/version';

export default function HomePage() {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cursosOriginales, setCursosOriginales] = useState<Curso[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [modoCalculo, setModoCalculo] = useState<ModoCalculo>('ninguno');

  // Precalienta el endpoint y el socket TLS/HTTP2 hacia la intranet al abrir la app
  useEffect(() => {
    if (!isLoggedIn) {
      fetch('/api/warmup', { cache: 'no-store' }).catch(() => {});
    }
  }, [isLoggedIn]);

  const cursos = useMemo(() => {
    if (cursosOriginales.length === 0) return [];
    return actualizarCursosConModoCalculo(cursosOriginales, modoCalculo);
  }, [cursosOriginales, modoCalculo]);

  const handleLoginReal = async (usuarioInput: string, passwordInput: string) => {
    setCargando(true);
    setError(null);

    const resultado = await loginConBackendReal(usuarioInput, passwordInput);

    if (resultado.success && resultado.cursos) {
      setCursosOriginales(resultado.cursos);
      setIsLoggedIn(true);
      setError(null);
    } else {
      setError(resultado.error || 'Error desconocido');
      setCursosOriginales([]);
      setIsLoggedIn(false);
    }

    setCargando(false);
  };

  const handleLogout = () => {
    setUsuario('');
    setPassword('');
    setCursosOriginales([]);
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
          />
          <CursosGrid cursos={cursos} modoCalculo={modoCalculo} />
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
