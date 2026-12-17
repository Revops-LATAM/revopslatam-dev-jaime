'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Navbar from '@/components/navbar';
import type { Equipo, EstadoEquipo } from '@/types/database';
import { Plus, Pencil, Ban, AlertCircle, CheckCircle2, X } from 'lucide-react';

const ESTADOS: EstadoEquipo[] = ['Disponible', 'Prestado', 'En reparación', 'De baja'];
const TIPOS_SUGERIDOS = ['Notebook', 'Monitor', 'Mouse', 'Teclado', 'Dock', 'Audífonos', 'Otro'];

const badgeEstado = (estado: EstadoEquipo) => {
    switch (estado) {
        case 'Disponible':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        case 'Prestado':
        return 'bg-blue-50 text-blue-700 border-blue-200';
        case 'En reparación':
        return 'bg-amber-50 text-amber-700 border-amber-200';
        case 'De baja':
        return 'bg-slate-100 text-slate-600 border-slate-300';
    }
};

export default function EquiposPage() {
    const supabase = createClient();

    const [equipos, setEquipos] = useState<Equipo[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Estado del formulario (crear o editar)
    const [editingId, setEditingId] = useState<string | null>(null);
    const [tipo, setTipo] = useState('Notebook');
    const [marca, setMarca] = useState('');
    const [modelo, setModelo] = useState('');
    const [numeroSerie, setNumeroSerie] = useState('');
    const [estado, setEstado] = useState<EstadoEquipo>('Disponible');

    const fetchEquipos = async () => {
        setLoading(true);
        const { data, error: fetchError } = await supabase
        .from('equipos')
        .select('*')
        .order('fecha_creacion', { ascending: false });

        if (fetchError) {
        setError('Error al cargar equipos: ' + fetchError.message);
        } else {
        setEquipos((data as Equipo[]) || []);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchEquipos();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const resetForm = () => {
        setEditingId(null);
        setTipo('Notebook');
        setMarca('');
        setModelo('');
        setNumeroSerie('');
        setEstado('Disponible');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        // Validación de campos obligatorios sin espacios vacíos
        if (!tipo.trim() || !marca.trim() || !modelo.trim() || !numeroSerie.trim()) {
        setError('Todos los campos obligatorios deben estar completos.');
        return;
        }

        setSaving(true);

        const payload = {
        tipo: tipo.trim(),
        marca: marca.trim(),
        modelo: modelo.trim(),
        numero_serie: numeroSerie.trim().toUpperCase(),
        estado,
        };

        const { error: dbError } = editingId
        ? await supabase.from('equipos').update(payload).eq('id', editingId)
        : await supabase.from('equipos').insert(payload);

        setSaving(false);

        if (dbError) {
        if (dbError.code === '23505') {
            setError(`El número de serie "${payload.numero_serie}" ya está registrado.`);
        } else {
            setError('No se pudo guardar el equipo: ' + dbError.message);
        }
        return;
        }

        setSuccess(editingId ? 'Equipo actualizado correctamente.' : 'Equipo agregado correctamente.');
        resetForm();
        fetchEquipos();
    };

    const handleEdit = (eq: Equipo) => {
        setError(null);
        setSuccess(null);
        setEditingId(eq.id);
        setTipo(eq.tipo);
        setMarca(eq.marca);
        setModelo(eq.modelo);
        setNumeroSerie(eq.numero_serie);
        setEstado(eq.estado);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDarDeBaja = async (eq: Equipo) => {
        setError(null);
        setSuccess(null);

        if (eq.estado === 'Prestado') {
        setError('No puedes dar de baja un equipo que está Prestado. Registra su devolución primero.');
        return;
        }

        if (!confirm(`¿Confirmas dar de baja el equipo ${eq.marca} ${eq.modelo} (${eq.numero_serie})?`)) {
        return;
        }

        const { error: dbError } = await supabase
        .from('equipos')
        .update({ estado: 'De baja' })
        .eq('id', eq.id);

        if (dbError) {
        setError('Error al dar de baja: ' + dbError.message);
        return;
        }

        setSuccess(`Equipo ${eq.numero_serie} marcado como "De baja".`);
        fetchEquipos();
    };

    return (
        <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="max-w-7xl mx-auto p-6 space-y-6">
            <div>
            <h1 className="text-2xl font-bold text-slate-900">Gestión de Equipos</h1>
            <p className="text-sm text-slate-500">
                Registra, edita y da de baja activos informáticos del inventario.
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

            {/* Formulario Agregar / Editar */}
            <section className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                {editingId ? 'Editar equipo' : 'Agregar nuevo equipo'}
                </h2>
                {editingId && (
                <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                >
                    <X className="w-4 h-4" /> Cancelar edición
                </button>
                )}
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tipo *</label>
                <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
                >
                    {TIPOS_SUGERIDOS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                    ))}
                </select>
                </div>

                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Marca *</label>
                <input
                    type="text"
                    required
                    value={marca}
                    onChange={(e) => setMarca(e.target.value)}
                    placeholder="Ej: Lenovo"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
                </div>

                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Modelo *</label>
                <input
                    type="text"
                    required
                    value={modelo}
                    onChange={(e) => setModelo(e.target.value)}
                    placeholder="Ej: ThinkPad T14"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
                </div>

                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">N° de Serie *</label>
                <input
                    type="text"
                    required
                    value={numeroSerie}
                    onChange={(e) => setNumeroSerie(e.target.value)}
                    placeholder="Ej: SN-NB-001"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 uppercase"
                />
                </div>

                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Estado *</label>
                <select
                    value={estado}
                    onChange={(e) => setEstado(e.target.value as EstadoEquipo)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
                >
                    {ESTADOS.map((est) => (
                    <option key={est} value={est}>{est}</option>
                    ))}
                </select>
                </div>

                <div className="md:col-span-5 flex justify-end">
                <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Agregar equipo'}
                </button>
                </div>
            </form>
            </section>

            {/* Tabla de Equipos */}
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                Inventario ({equipos.length})
                </h2>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                    <tr>
                    <th className="px-4 py-3">N° Serie</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Marca / Modelo</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {loading ? (
                    <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        Cargando equipos...
                        </td>
                    </tr>
                    ) : equipos.length === 0 ? (
                    <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No hay equipos registrados todavía.
                        </td>
                    </tr>
                    ) : (
                    equipos.map((eq) => (
                        <tr key={eq.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                            {eq.numero_serie}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{eq.tipo}</td>
                        <td className="px-4 py-3 text-slate-900 font-medium">
                            {eq.marca} <span className="font-normal text-slate-600">{eq.modelo}</span>
                        </td>
                        <td className="px-4 py-3">
                            <span
                            className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${badgeEstado(eq.estado)}`}
                            >
                            {eq.estado}
                            </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                            <button
                            onClick={() => handleEdit(eq)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50 cursor-pointer"
                            >
                            <Pencil className="w-3.5 h-3.5" /> Editar
                            </button>
                            {eq.estado !== 'De baja' && (
                            <button
                                onClick={() => handleDarDeBaja(eq)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-800 px-2 py-1 rounded hover:bg-red-50 cursor-pointer"
                            >
                                <Ban className="w-3.5 h-3.5" /> Dar de baja
                            </button>
                            )}
                        </td>
                        </tr>
                    ))
                    )}
                </tbody>
                </table>
            </div>
            </section>
        </main>
        </div>
    );
}