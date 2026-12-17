export type EstadoEquipo = 'Disponible' | 'Prestado' | 'En reparación' | 'De baja';

export interface Equipo {
  id: string;
  tipo: string;
  marca: string;
  modelo: string;
  numero_serie: string;
  estado: EstadoEquipo;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface Persona {
  id: string;
  nombre: string;
  correo: string;
  area: string;
  activo: boolean;
  fecha_creacion: string;
}

export interface Prestamo {
  id: string;
  equipo_id: string;
  persona_id: string;
  fecha_prestamo: string;
  fecha_devolucion_esperada: string;
  fecha_devolucion_real: string | null;
  observaciones: string | null;
  equipos?: Equipo;
  personas?: Persona;
}