'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Navbar from '@/components/navbar';
import type { Equipo, Prestamo } from '@/types/database';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  ArrowLeftRight,
  Wrench,
  Ban,
  AlertTriangle,
  Search,
  Download,
  RefreshCw,
} from 'lucide-react';

const hoyISO = () => new Date().toISOString().split('T')[0];

const calcularDiasAtraso = (fechaEsperada: string) => {
  const hoy = new Date(hoyISO() + 'T00:00:00');
  const esperada = new Date(fechaEsperada + 'T00:00:00');
  const diffMs = hoy.getTime() - esperada.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
};

export default function DashboardPage() {
  const supabase = createClient();

  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [prestamos, setPrestamos] = useState<Prestamo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros del buscador
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstadoPrestamo, setFiltroEstadoPrestamo] = useState<
    'todos' | 'activos' | 'atrasados' | 'devueltos'
  >('todos');
  const [filtroTipoEquipo, setFiltroTipoEquipo] = useState('todos');

  const cargarDatos = async () => {
    setLoading(true);
    setError(null);

    const [resUser, resEquipos, resPrestamos] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('equipos').select('*'),
      supabase
        .from('prestamos')
        .select('*, equipos(*), personas(*)')
        .order('fecha_prestamo', { ascending: false }),
    ]);

    if (resUser.data.user?.email) {
      setUserEmail(resUser.data.user.email);
    }

    if (resEquipos.error || resPrestamos.error) {
      setError(
        resEquipos.error?.message ||
          resPrestamos.error?.message ||
          'Error al cargar datos del panel.'
      );
    } else {
      setEquipos((resEquipos.data as Equipo[]) || []);
      setPrestamos((resPrestamos.data as Prestamo[]) || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hoy = hoyISO();

  // Contadores exactos de equipos por estado
  const conteos = useMemo(() => {
    return {
      total: equipos.length,
      disponible: equipos.filter((e) => e.estado === 'Disponible').length,
      prestado: equipos.filter((e) => e.estado === 'Prestado').length,
      reparacion: equipos.filter((e) => e.estado === 'En reparación').length,
      baja: equipos.filter((e) => e.estado === 'De baja').length,
    };
  }, [equipos]);

  // Préstamos atrasados (sin devolución real y fecha esperada menor a hoy)
  const prestamosAtrasados = useMemo(() => {
    return prestamos.filter(
      (p) => !p.fecha_devolucion_real && p.fecha_devolucion_esperada < hoy
    );
  }, [prestamos, hoy]);

  // Tipos únicos de equipos para el selector de filtro
  const tiposDisponibles = useMemo(() => {
    const setTipos = new Set(equipos.map((e) => e.tipo));
    return Array.from(setTipos).sort();
  }, [equipos]);

  // Historial filtrado
  const prestamosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();

    return prestamos.filter((p) => {
      const activo = !p.fecha_devolucion_real;
      const atrasado = activo && p.fecha_devolucion_esperada < hoy;

      if (filtroEstadoPrestamo === 'activos' && !activo) return false;
      if (filtroEstadoPrestamo === 'atrasados' && !atrasado) return false;
      if (filtroEstadoPrestamo === 'devueltos' && activo) return false;

      if (filtroTipoEquipo !== 'todos' && p.equipos?.tipo !== filtroTipoEquipo) {
        return false;
      }

      if (!q) return true;

      const texto = [
        p.equipos?.numero_serie,
        p.equipos?.tipo,
        p.equipos?.marca,
        p.equipos?.modelo,
        p.personas?.nombre,
        p.personas?.correo,
        p.personas?.area,
        p.observaciones,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return texto.includes(q);
    });
  }, [prestamos, busqueda, filtroEstadoPrestamo, filtroTipoEquipo, hoy]);

  // Exportación a Excel (.xlsx) del historial filtrado
  const handleExportarExcel = () => {
    const filas = prestamosFiltrados.map((p) => {
      const activo = !p.fecha_devolucion_real;
      const atrasado = activo && p.fecha_devolucion_esperada < hoy;
      const estadoTexto = !activo
        ? 'Devuelto'
        : atrasado
          ? `Atrasado (${calcularDiasAtraso(p.fecha_devolucion_esperada)} días)`
          : 'En préstamo';

      return {
        'N° Serie': p.equipos?.numero_serie || '',
        'Tipo Equipo': p.equipos?.tipo || '',
        Marca: p.equipos?.marca || '',
        Modelo: p.equipos?.modelo || '',
        'Estado Actual Equipo': p.equipos?.estado || '',
        Persona: p.personas?.nombre || '',
        Correo: p.personas?.correo || '',
        Área: p.personas?.area || '',
        'Fecha Préstamo': p.fecha_prestamo,
        'Devolución Esperada': p.fecha_devolucion_esperada,
        'Devolución Real': p.fecha_devolucion_real || 'Pendiente',
        'Estado Préstamo': estadoTexto,
        Observaciones: p.observaciones || '',
      };
    });

    const hoja = XLSX.utils.json_to_sheet(filas);
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, 'Historial Préstamos');
    XLSX.writeFile(libro, `historial_prestamos_${hoy}.xlsx`);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar userEmail={userEmail} />
      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Panel de Control · Inventario TI
            </h1>
            <p className="text-sm text-slate-500">
              Resumen en tiempo real de {conteos.total} equipos registrados en Supabase.
            </p>
          </div>
          <button
            onClick={cargarDatos}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer self-start"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Tarjetas de conteo por estado */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Disponibles</p>
              <p className="text-3xl font-bold text-emerald-600 mt-1">{conteos.disponible}</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Prestados</p>
              <p className="text-3xl font-bold text-blue-600 mt-1">{conteos.prestado}</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
              <ArrowLeftRight className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">En reparación</p>
              <p className="text-3xl font-bold text-amber-600 mt-1">{conteos.reparacion}</p>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg text-amber-600">
              <Wrench className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">De baja</p>
              <p className="text-3xl font-bold text-slate-600 mt-1">{conteos.baja}</p>
            </div>
            <div className="p-3 bg-slate-100 rounded-lg text-slate-600">
              <Ban className="w-6 h-6" />
            </div>
          </div>
        </section>

        {/* Alerta de Préstamos Atrasados */}
        <section className="bg-white rounded-xl border border-red-200 overflow-hidden">
          <div className="px-6 py-4 bg-red-50 border-b border-red-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-red-800 font-semibold text-sm">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Préstamos atrasados ({prestamosAtrasados.length})
            </div>
          </div>

          {prestamosAtrasados.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No hay préstamos atrasados en este momento.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Equipo</th>
                    <th className="px-4 py-3">Persona</th>
                    <th className="px-4 py-3">Fecha esperada</th>
                    <th className="px-4 py-3">Días de atraso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {prestamosAtrasados.map((p) => (
                    <tr key={p.id} className="hover:bg-red-50/40">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {p.equipos?.marca} {p.equipos?.modelo}
                        </div>
                        <div className="text-xs font-mono text-slate-500">
                          {p.equipos?.numero_serie} · {p.equipos?.tipo}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{p.personas?.nombre}</div>
                        <div className="text-xs text-slate-500">
                          {p.personas?.correo} ({p.personas?.area})
                        </div>
                      </td>
                      <td className="px-4 py-3 text-red-700 font-medium">
                        {p.fecha_devolucion_esperada}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                          {calcularDiasAtraso(p.fecha_devolucion_esperada)} días
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Buscador, filtros y exportación a Excel */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Historial de préstamos ({prestamosFiltrados.length})
              </h2>
              <button
                onClick={handleExportarExcel}
                disabled={prestamosFiltrados.length === 0}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer self-start"
              >
                <Download className="w-4 h-4" />
                Descargar Excel (.xlsx)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por serie, marca, modelo, persona o área..."
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <select
                value={filtroEstadoPrestamo}
                onChange={(e) =>
                  setFiltroEstadoPrestamo(
                    e.target.value as 'todos' | 'activos' | 'atrasados' | 'devueltos'
                  )
                }
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
              >
                <option value="todos">Todos los préstamos</option>
                <option value="activos">En préstamo (activos)</option>
                <option value="atrasados">Solo atrasados</option>
                <option value="devueltos">Devueltos</option>
              </select>

              <select
                value={filtroTipoEquipo}
                onChange={(e) => setFiltroTipoEquipo(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
              >
                <option value="todos">Todos los tipos</option>
                {tiposDisponibles.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Equipo</th>
                  <th className="px-4 py-3">Persona</th>
                  <th className="px-4 py-3">Préstamo</th>
                  <th className="px-4 py-3">Esperada</th>
                  <th className="px-4 py-3">Devuelto</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Cargando historial...
                    </td>
                  </tr>
                ) : prestamosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No hay registros que coincidan con los filtros.
                    </td>
                  </tr>
                ) : (
                  prestamosFiltrados.map((p) => {
                    const activo = !p.fecha_devolucion_real;
                    const atrasado = activo && p.fecha_devolucion_esperada < hoy;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {p.equipos?.marca} {p.equipos?.modelo}
                          </div>
                          <div className="text-xs font-mono text-slate-500">
                            {p.equipos?.numero_serie} · {p.equipos?.tipo}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{p.personas?.nombre}</div>
                          <div className="text-xs text-slate-500">{p.personas?.area}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{p.fecha_prestamo}</td>
                        <td className="px-4 py-3 text-slate-700">{p.fecha_devolucion_esperada}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {p.fecha_devolucion_real || '—'}
                        </td>
                        <td className="px-4 py-3">
                          {!activo ? (
                            <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Devuelto
                            </span>
                          ) : atrasado ? (
                            <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded-full bg-red-50 text-red-700 border border-red-200">
                              Atrasado
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                              En préstamo
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}