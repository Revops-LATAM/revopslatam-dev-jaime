'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { LogOut, Laptop, Users, ArrowLeftRight, LayoutDashboard } from 'lucide-react';

export default function Navbar({ userEmail }: { userEmail?: string }) {
    const pathname = usePathname();
    const router = useRouter();
    const supabase = createClient();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/login');
        router.refresh();
    };

    const links = [
        { href: '/', label: 'Panel', icon: LayoutDashboard },
        { href: '/equipos', label: 'Equipos', icon: Laptop },
        { href: '/personas', label: 'Personas', icon: Users },
        { href: '/prestamos', label: 'Préstamos', icon: ArrowLeftRight },
    ];

    return (
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6">
            <Link href="/" className="font-bold text-slate-900 text-base">
                Inventario TI
            </Link>
            <nav className="flex items-center gap-1">
                {links.map(({ href, label, icon: Icon }) => {
                const active = pathname === href;
                return (
                    <Link
                    key={href}
                    href={href}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                    >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{label}</span>
                    </Link>
                );
                })}
            </nav>
            </div>

            <div className="flex items-center gap-3">
            {userEmail && (
                <span className="text-xs text-slate-500 hidden md:inline">
                {userEmail}
                </span>
            )}
            <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
            >
                <LogOut className="w-4 h-4" />
                <span>Salir</span>
            </button>
            </div>
        </div>
        </header>
    );
}