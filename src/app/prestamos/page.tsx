'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Navbar from '@/components/navbar';
import type { Equipo, Persona, Prestamo, EstadoEquipo } from '@/types/database';
import {
    ArrowLeftRight,
    RotateCcw,
    AlertCircle,
    CheckCircle2,
    Clock,
    X,
} from 'lucide-react';

const hoyISO = () => new Date().toISOString().split('T')[0];

const sumarDiasISO = (dias: number) => {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    return d.toISOString().split('T')[0];
};

export default function PrestamosPage() {
    const supabase = createClient();

    const [prestamos, setPrestamos] = useState<Prestamo[]>([]);
    const [equiposDisponibles, setEquiposDisponibles] = useState<Equipo[]>([]);
    const [personasActivas, setPersonasActivas] = useState<Persona[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Formulario nuevo préstamo
    const [equipoId, setEquipoId] = useState('');
    const [personaId, setPersonaId] = useState('');
    const [fechaPrestamo, setFechaPrestamo] = useState(hoyISO());
    const [fechaEsperada, setFechaEsperada] = useState(sumarDiasISO(7));
    const [observaciones, setObservaciones] = useState('');

    // Modal de devolución
    const [devolviendo, setDevolviendo] = useState<Prestamo | null>(null);
    const [fechaDevolucionReal, setFechaDevolucionReal] = useState(hoyISO());
    const [estadoPostDevolucion, setEstadoPostDevolucion] =
        useState<EstadoEquipo>('Disponible');
    const [obsDevolucion, setObsDevolucion] = useState('');

    const cargarDatos = async () => {
        setLoading(true);
        setError(null);

        const [resPrestamos, resEquipos, resPersonas] = await Promise.all([
        supabase
            .from('prestamos')
            .select('*, equipos(*), personas(*)')
            .order('fecha_prestamo', { ascending: false }),
        supabase
            .from('equipos')
            .select('*')
            .eq('estado', 'Disponible')
            .order('tipo', { ascending: true }),
        supabase
            .from('personas')
            .select('*')
            .eq('activo', true)
            .order('nombre', { ascending: true }),
        ]);

        if (resPrestamos.error) {
        setError('Error al cargar préstamos: ' + resPrestamos.error.message);
        } else {
        setPrestamos((resPrestamos.data as Prestamo[]) || []);
        }

        if (!resEquipos.error) {
        setEquiposDisponibles((resEquipos.data as Equipo[]) || []);
        }

        if (!resPersonas.error) {
        setPersonasActivas((resPersonas.data as Persona[]) || []);
        }

        setLoading(false);
    };

    useEffect(() => {
        cargarDatos();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleCrearPrestamo = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        if (!equipoId || !personaId || !fechaPrestamo || !fechaEsperada) {
        setError('Debes seleccionar equipo, persona y fechas obligatorias.');
        return;
        }

        if (fechaEsperada < fechaPrestamo) {
        setError('La fecha de devolución esperada no puede ser anterior a la fecha de préstamo.');
        return;
        }

        setSaving(true);

        const { error: dbError } = await supabase.from('prestamos').insert({
        equipo_id: equipoId,
        persona_id: personaId,
        fecha_prestamo: fechaPrestamo,
        fecha_devolucion_esperada: fechaEsperada,
        observaciones: observaciones.trim() || null,
        });

        setSaving(false);

        if (dbError) {
        setError('No se pudo registrar el préstamo: ' + dbError.message);
        return;
        }

        setSuccess('Préstamo registrado. El estado del equipo pasó automáticamente a "Prestado".');
        setEquipoId('');
        setPersonaId('');
        setFechaPrestamo(hoyISO());
        setFechaEsperada(sumarDiasISO(7));
        setObservaciones('');
        cargarDatos();
    };

    const abrirModalDevolucion = (p: Prestamo) => {
        setError(null);
        setSuccess(null);
        setDevolviendo(p);
        setFechaDevolucionReal(hoyISO());
        setEstadoPostDevolucion('Disponible');
        setObsDevolucion(p.observaciones || '');
    };

    const handleConfirmarDevolucion = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!devolviendo) return;

        setError(null);
        setSuccess(null);

        if (fechaDevolucionReal < devolviendo.fecha_prestamo) {
        setError('La fecha de devolución real no puede ser anterior a la fecha de préstamo.');
        return;
        }

        setSaving(true);

        // 1. Registrar la devolución (el trigger cambia el equipo a 'Disponible')
        const { error: errPrestamo } = await supabase
        .from('prestamos')
        .update({
            fecha_devolucion_real: fechaDevolucionReal,
            observaciones: obsDevolucion.trim() || null,
        })
        .eq('id', devolviendo.id);

        if (errPrestamo) {
        setSaving(false);
        setError('Error al registrar devolución: ' + errPrestamo.message);
        return;
        }

        // 2. Si el equipo vuelve dañado ('En reparación') o 'De baja', actualizar su estado
        if (estadoPostDevolucion !== 'Disponible') {
        const { error: errEquipo } = await supabase
            .from('equipos')
            .update({ estado: estadoPostDevolucion })
            .eq('id', devolviendo.equipo_id);

        if (errEquipo) {
            setSaving(false);
            setError('Devolución registrada, pero falló actualizar estado del equipo: ' + errEquipo.message);
            return;
        }
        }

        setSaving(false);
        setSuccess(`Devolución registrada. Estado del equipo actualizado a "${estadoPostDevolucion}".`);
        setDevolviendo(null);
        cargarDatos();
    };

    const hoy = hoyISO();

    return (
        <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="max-w-7xl mx-auto p-6 space-y-6">
            <div>
            <h1 className="text-2xl font-bold text-slate-900">Préstamos y Devoluciones</h1>
            <p className="text-sm text-slate-500">
                Asigna equipos disponibles a colaboradores activos y registra sus devoluciones.
            </p>
            </div>

            {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
            </div>
            )}

            {success && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{success}</span>
            </div>
            )}

            {/* Formulario Nuevo Préstamo */}
            <section className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
                Registrar nuevo préstamo
            </h2>

            <form onSubmit={handleCrearPrestamo} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                    Equipo disponible * ({equiposDisponibles.length} disponibles)
                </label>
                <select
                    required
                    value={equipoId}
                    onChange={(e) => setEquipoId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
                >
                    <option value="">Selecciona un equipo...</option>
                    {equiposDisponibles.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                        [{eq.numero_serie}] {eq.tipo} - {eq.marca} {eq.modelo}
                    </option>
                    ))}
                </select>
                </div>

                <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                    Persona (activas) *
                </label>
                <select
                    required
                    value={personaId}
                    onChange={(e) => setPersonaId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
                >
                    <option value="">Selecciona una persona...</option>
                    {personasActivas.map((p) => (
                    <option key={p.id} value={p.id}>
                        {p.nombre} ({p.area})
                    </option>
                    ))}
                </select>
                </div>

                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                    Fecha de préstamo *
                </label>
                <input
                    type="date"
                    required
                    value={fechaPrestamo}
                    onChange={(e) => setFechaPrestamo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
                </div>

                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                    Devolución esperada *
                </label>
                <input
                    type="date"
                    required
                    min={fechaPrestamo}
                    value={fechaEsperada}
                    onChange={(e) => setFechaEsperada(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
                </div>

                <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                    Observaciones (opcional)
                </label>
                <input
                    type="text"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Ej: Incluye cargador y mochila"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
                </div>

                <div className="md:col-span-2 lg:col-span-4 flex justify-end">
                <button
                    type="submit"
                    disabled={saving || equiposDisponibles.length === 0}
                    className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                    <ArrowLeftRight className="w-4 h-4" />
                    {saving ? 'Registrando...' : 'Registrar préstamo'}
                </button>
                </div>
            </form>
            </section>

            {/* Tabla de Préstamos */}
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">
                Historial de préstamos ({prestamos.length})
                </h2>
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
                    <th className="px-4 py-3 text-right">Acción</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {loading ? (
                    <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        Cargando préstamos...
                        </td>
                    </tr>
                    ) : prestamos.length === 0 ? (
                    <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        No hay préstamos registrados todavía.
                        </td>
                    </tr>
                    ) : (
                    prestamos.map((p) => {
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
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full bg-red-50 text-red-700 border border-red-200">
                                <Clock className="w-3 h-3" /> Atrasado
                                </span>
                            ) : (
                                <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                En préstamo
                                </span>
                            )}
                            </td>
                            <td className="px-4 py-3 text-right">
                            {activo && (
                                <button
                                onClick={() => abrirModalDevolucion(p)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1.5 rounded-lg cursor-pointer"
                                >
                                <RotateCcw className="w-3.5 h-3.5" /> Devolver
                                </button>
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

            {/* Modal de Devolución */}
            {devolviendo && (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-slate-900">Registrar devolución</h3>
                    <button
                    onClick={() => setDevolviendo(null)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                    <X className="w-5 h-5" />
                    </button>
                </div>

                <p className="text-sm text-slate-600 mb-4">
                    Equipo:{' '}
                    <strong>
                    {devolviendo.equipos?.marca} {devolviendo.equipos?.modelo} (
                    {devolviendo.equipos?.numero_serie})
                    </strong>
                    <br />
                    Devuelve: <strong>{devolviendo.personas?.nombre}</strong>
                </p>

                <form onSubmit={handleConfirmarDevolucion} className="space-y-4">
                    <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Fecha de devolución real *
                    </label>
                    <input
                        type="date"
                        required
                        min={devolviendo.fecha_prestamo}
                        value={fechaDevolucionReal}
                        onChange={(e) => setFechaDevolucionReal(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                    />
                    </div>

                    <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Estado final del equipo *
                    </label>
                    <select
                        value={estadoPostDevolucion}
                        onChange={(e) =>
                        setEstadoPostDevolucion(e.target.value as EstadoEquipo)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
                    >
                        <option value="Disponible">Disponible (en buen estado)</option>
                        <option value="En reparación">En reparación (presenta falla)</option>
                        <option value="De baja">De baja (daño irreparable / obsoleto)</option>
                    </select>
                    </div>

                    <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Observaciones
                    </label>
                    <textarea
                        rows={2}
                        value={obsDevolucion}
                        onChange={(e) => setObsDevolucion(e.target.value)}
                        placeholder="Ej: Devuelto sin daños, con cargador"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                    />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={() => setDevolviendo(null)}
                        className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-lg cursor-pointer"
                    >
                        {saving ? 'Guardando...' : 'Confirmar devolución'}
                    </button>
                    </div>
                </form>
                </div>
            </div>
            )}
        </main>
        </div>
    );
}