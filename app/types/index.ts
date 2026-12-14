export type ModoCalculo = 'ninguno' | 'habilitadas' | 'publicadas';

export type CampoNotaPrincipalEditable = 'EC' | 'E1' | 'E2' | 'E3' | 'EF';
export type CampoNotaEditable = CampoNotaPrincipalEditable | `EC${number}`;

export interface NotasPrincipales {
  EC?: string;
  E1?: string;
  E2?: string;
  E3?: string;
  EF?: string;
  PF?: string;
}

export interface EdicionesCurso {
  notasPrincipales?: Partial<Record<CampoNotaPrincipalEditable, string>>;
  evaluacionesContinuas?: Record<string, string>;
  extraContinuas?: number;
}

export type EstadoPrediccion =
  | 'inactivo'
  | 'alcanzable'
  | 'pendiente_continuas'
  | 'ya_aprobado'
  | 'inalcanzable';

export interface PrediccionCurso {
  activo: boolean;
  estado: EstadoPrediccion;
  modo: 'e3_y_ef' | 'solo_ef' | 'ninguno';
  ecPublicadasUsada: string;
  puntosAcumulados: number;
  puntosAsegurados?: number;
  continuasPendientes?: number;
  puntosFaltantes: number;
  notaParejaDecimal?: string;
  e3Sugerido?: number;
  efSugerido?: number;
  pfProyectado?: string;
  pfMaximoPosible?: string;
}

export interface Curso {
  id: string;
  nombre: string;
  codigo: string;
  creditos: number;
  tipo: string;
  docente: string;
  semestre?: string;
  notasPrincipales: NotasPrincipales;
  evaluacionesContinuas: Record<string, string>;
  cantidadContinuas?: number;
  promedioFinal: string;
  notasCalculadas?: {
    ecCalculado?: boolean;
    pfCalculado?: boolean;
  };
  notasEditadas?: Record<string, boolean>;
}

export interface ResultadoCalculo {
  valor: string;
  esCalculado: boolean;
}

export interface LoginApiResult {
  success: boolean;
  cursos?: Curso[];
  error?: string;
  sugerencia?: string;
}
