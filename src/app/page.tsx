import { createClient } from '@/lib/supabase/server';
import Navbar from '@/components/navbar';

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar userEmail={user?.email} />
      <main className="max-w-7xl mx-auto p-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h1 className="text-xl font-bold text-slate-900">
            Sesión iniciada correctamente
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Usuario autenticado: <strong>{user?.email}</strong>. Usa el menú superior para gestionar Equipos y Personas.
          </p>
        </div>
      </main>
    </div>
  );
}