'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Navbar from '@/components/navbar';
import type { Persona } from '@/types/database';
import { Plus, Pencil, UserX, UserCheck, AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function PersonasPage() {
    const supabase = createClient();

    const [personas, setPersonas] = useState<Persona[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [nombre, setNombre] = useState('');
    const [correo, setCorreo] = useState('');
    const [area, setArea] = useState('');

    const fetchPersonas = async () => {
        setLoading(true);
        const { data, error: fetchError } = await supabase
        .from('personas')
        .select('*')
        .order('nombre', { ascending: true });

        if (fetchError) {
        setError('Error al cargar personas: ' + fetchError.message);
        } else {
        setPersonas((data as Persona[]) || []);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchPersonas();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const resetForm = () => {
        setEditingId(null);
        setNombre('');
        setCorreo('');
        setArea('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        if (!nombre.trim() || !correo.trim() || !area.trim()) {
        setError('Nombre, correo y área son obligatorios.');
        return;
        }

        setSaving(true);

        const payload = {
        nombre: nombre.trim(),
        correo: correo.trim().toLowerCase(),
        area: area.trim(),
        };

        const { error: dbError } = editingId
        ? await supabase.from('personas').update(payload).eq('id', editingId)
        : await supabase.from('personas').insert(payload);

        setSaving(false);

        if (dbError) {
        if (dbError.code === '23505') {
            setError(`El correo "${payload.correo}" ya está registrado.`);
        } else {
            setError('No se pudo guardar la persona: ' + dbError.message);
        }
        return;
        }

        setSuccess(editingId ? 'Persona actualizada correctamente.' : 'Persona agregada correctamente.');
        resetForm();
        fetchPersonas();
    };

    const handleEdit = (p: Persona) => {
        setError(null);
        setSuccess(null);
        setEditingId(p.id);
        setNombre(p.nombre);
        setCorreo(p.correo);
        setArea(p.area);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleToggleActivo = async (p: Persona) => {
        setError(null);
        setSuccess(null);

        const nuevoEstado = !p.activo;
        const accion = nuevoEstado ? 'reactivar' : 'dar de baja';

        if (!confirm(`¿Confirmas ${accion} a ${p.nombre}?`)) return;

        const { error: dbError } = await supabase
        .from('personas')
        .update({ activo: nuevoEstado })
        .eq('id', p.id);

        if (dbError) {
        setError('Error al actualizar estado: ' + dbError.message);
        return;
        }

        setSuccess(`${p.nombre} ahora está ${nuevoEstado ? 'Activo' : 'Inactivo'}.`);
        fetchPersonas();
    };

    return (
        <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="max-w-7xl mx-auto p-6 space-y-6">
            <div>
            <h1 className="text-2xl font-bold text-slate-900">Gestión de Personas</h1>
            <p className="text-sm text-slate-500">
                Administra los colaboradores habilitados para recibir equipos en préstamo.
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

            {/* Formulario */}
            <section className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                {editingId ? 'Editar persona' : 'Agregar nueva persona'}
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

            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nombre completo *</label>
                <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej: Camila Rojas"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
                </div>

                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Correo electrónico *</label>
                <input
                    type="email"
                    required
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    placeholder="camila.rojas@ejemplo.com"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
                </div>

                <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Área *</label>
                <input
                    type="text"
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Ej: Operaciones"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
                </div>

                <div className="md:col-span-3 flex justify-end">
                <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Agregar persona'}
                </button>
                </div>
            </form>
            </section>

            {/* Tabla */}
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">
                Colaboradores ({personas.length})
                </h2>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                    <tr>
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Correo</th>
                    <th className="px-4 py-3">Área</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {loading ? (
                    <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        Cargando personas...
                        </td>
                    </tr>
                    ) : personas.length === 0 ? (
                    <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No hay personas registradas todavía.
                        </td>
                    </tr>
                    ) : (
                    personas.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">{p.nombre}</td>
                        <td className="px-4 py-3 text-slate-600">{p.correo}</td>
                        <td className="px-4 py-3 text-slate-700">{p.area}</td>
                        <td className="px-4 py-3">
                            <span
                            className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                                p.activo
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                            >
                            {p.activo ? 'Activo' : 'Inactivo'}
                            </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                            <button
                            onClick={() => handleEdit(p)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50 cursor-pointer"
                            >
                            <Pencil className="w-3.5 h-3.5" /> Editar
                            </button>
                            <button
                            onClick={() => handleToggleActivo(p)}
                            className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded cursor-pointer ${
                                p.activo
                                ? 'text-red-600 hover:text-red-800 hover:bg-red-50'
                                : 'text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50'
                            }`}
                            >
                            {p.activo ? (
                                <>
                                <UserX className="w-3.5 h-3.5" /> Dar de baja
                                </>
                            ) : (
                                <>
                                <UserCheck className="w-3.5 h-3.5" /> Reactivar
                                </>
                            )}
                            </button>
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