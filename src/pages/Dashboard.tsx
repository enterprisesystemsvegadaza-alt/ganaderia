import { Beef, Milk, Syringe, Sprout, Fish, TrendingUp, AlertCircle } from 'lucide-react';
import { useDashboardStats } from '../lib/hooks';
import { Profile } from '../lib/supabase';
import { PageKey } from '../components/Layout';
import { useModuleAccess } from '../lib/moduleAccess';

const SPECIES_LABELS: Record<string, string> = {
  vaca: 'Vacas', toro: 'Toros', ternero: 'Terneros', caballo: 'Caballos',
  cerdo: 'Cerdos', chivo: 'Chivos', oveja: 'Ovejas',
  equino: 'Equinos', porcino: 'Porcinos', caprino: 'Caprinos', ovino: 'Ovinos', otro: 'Otros',
};

const SPECIES_ICONS: Record<string, string> = {
  vaca: '🐄', toro: '🐂', ternero: '🐮', caballo: '🐎',
  cerdo: '🐖', chivo: '🐐', oveja: '🐑',
  equino: '🐴', porcino: '🐷', caprino: '🐐', ovino: '🐑', otro: '🐾',
};

const CATEGORY_LABELS: Record<string, string> = {
  VC: 'Vacas', NV: 'Novillas', NX: 'Novillos', TN: 'Terneras', TE: 'Terneros',
  TT: 'Toretes', TO: 'Toros', M: 'Machos',
  EQ: 'Equinos', PO: 'Potros', YE: 'Yeguas',
  CH: 'Chivos', CA: 'Cabras', CE: 'Cerdos', OV: 'Ovejas', CO: 'Corderos',
};
const CATEGORY_COLORS: Record<string, string> = {
  VC: 'bg-emerald-500', NV: 'bg-sky-500', NX: 'bg-indigo-500', TN: 'bg-amber-500',
  TE: 'bg-orange-500', TT: 'bg-red-500', TO: 'bg-rose-600', M: 'bg-slate-500',
  EQ: 'bg-violet-500', PO: 'bg-purple-500', YE: 'bg-fuchsia-500',
  CH: 'bg-lime-500', CA: 'bg-green-500', CE: 'bg-orange-600', OV: 'bg-teal-500', CO: 'bg-cyan-500',
};

interface DashboardProps {
  profile: Profile;
  onNavigate: (page: PageKey) => void;
}

export function Dashboard({ profile, onNavigate }: DashboardProps) {
  const { stats, loading } = useDashboardStats();
  const { isModuleEnabled } = useModuleAccess();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const allCards = [
    { label: 'Animales', value: stats?.totalAnimals ?? 0, icon: <Beef size={22} />, color: 'emerald', page: 'animals' as PageKey, suffix: '' },
    { label: 'Producción hoy', value: stats?.milkToday ?? 0, icon: <Milk size={22} />, color: 'sky', page: 'milk' as PageKey, suffix: ' L' },
    { label: 'Vacunas pendientes', value: stats?.pendingVaccines ?? 0, icon: <Syringe size={22} />, color: 'amber', page: 'vaccines' as PageKey, suffix: '' },
    { label: 'Cultivos activos', value: stats?.activeCrops ?? 0, icon: <Sprout size={22} />, color: 'lime', page: 'crops' as PageKey, suffix: '' },
    { label: 'Piscicultura', value: stats?.activePonds ?? 0, icon: <Fish size={22} />, color: 'cyan', page: 'fish' as PageKey, suffix: ' estanques' },
  ];
  const cards = allCards.filter((c) => isModuleEnabled(c.page));

  const colorMap: Record<string, string> = {
    emerald: 'from-emerald-500 to-emerald-600 shadow-emerald-500/30',
    sky: 'from-sky-500 to-sky-600 shadow-sky-500/30',
    amber: 'from-amber-500 to-amber-600 shadow-amber-500/30',
    lime: 'from-lime-500 to-lime-600 shadow-lime-500/30',
    cyan: 'from-cyan-500 to-cyan-600 shadow-cyan-500/30',
  };

  const maxMilk = Math.max(...(stats?.recentMilk.map((d) => d.total) ?? [1]), 1);

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-emerald-800 p-6 lg:p-8 shadow-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/4 blur-2xl" />
        <div className="relative">
          <p className="text-emerald-100 text-sm font-medium">Bienvenido de nuevo,</p>
          <h2 className="text-2xl lg:text-3xl font-bold text-white mt-1">{profile.full_name || 'Usuario'}</h2>
          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-white text-xs font-medium capitalize">
            Rol: {profile.role}
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="mt-grid">
        {cards.map((c) => (
          <button
            key={c.label}
            onClick={() => onNavigate(c.page)}
            className="group mt-card mt-card-hover text-left"
          >
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-lg mb-3 group-hover:scale-110 transition-transform"
              style={{ backgroundColor: 'var(--mt-accent)' }}
            >
              {c.icon}
            </div>
            <p className="text-2xl font-bold" style={{ color: 'var(--mt-heading-color)' }}>
              {c.value}
              <span className="text-sm font-normal" style={{ color: 'var(--mt-text-color)' }}>{c.suffix}</span>
            </p>
            <p className="text-sm mt-0.5" style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>{c.label}</p>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Weekly milk chart */}
        <div className="mt-card lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold flex items-center gap-2" style={{ fontSize: 'var(--mt-heading-size)', color: 'var(--mt-heading-color)' }}>
              <TrendingUp size={18} style={{ color: 'var(--mt-accent)' }} />
              Producción de leche (7 días)
            </h3>
          </div>
          {stats && stats.recentMilk.length > 0 ? (
            <div className="flex items-end justify-between gap-2 h-48">
              {stats.recentMilk.map((d) => {
                const h = Math.max((d.total / maxMilk) * 100, 4);
                return (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-lg transition-all group relative"
                        style={{ height: `${h}%`, backgroundColor: 'var(--mt-accent)' }}
                      >
                        <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap" style={{ color: 'var(--mt-heading-color)' }}>
                          {d.total} L
                        </span>
                      </div>
                    </div>
                    <span className="text-xs" style={{ color: 'var(--mt-text-color)' }}>
                      {new Date(d.date).toLocaleDateString('es-CO', { weekday: 'short' })}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-sm" style={{ color: 'var(--mt-text-color)' }}>
              No hay registros de producción esta semana
            </div>
          )}
        </div>

        {/* Cattle breakdown by category */}
        <div className="mt-card">
          <h3 className="font-semibold mb-5" style={{ fontSize: 'var(--mt-heading-size)', color: 'var(--mt-heading-color)' }}>Ganado por categoría</h3>
          <div className="space-y-3">
            {stats && stats.cattleBreakdown.length > 0 ? (
              stats.cattleBreakdown.map((c) => {
                const total = stats.cattleBreakdown.reduce((s, x) => s + x.count, 0) || 1;
                const pct = (c.count / total) * 100;
                return (
                  <div key={c.category}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium" style={{ color: 'var(--mt-text-color)' }}>{CATEGORY_LABELS[c.category] ?? c.category}</span>
                      <span className="text-sm font-semibold" style={{ color: 'var(--mt-heading-color)' }}>{c.count}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--mt-card-border)' }}>
                      <div
                        className={`h-full ${CATEGORY_COLORS[c.category] ?? 'bg-slate-400'} rounded-full transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-center py-8" style={{ color: 'var(--mt-text-color)' }}>Sin ganado registrado</p>
            )}
          </div>
        </div>
      </div>

      {/* Species breakdown */}
      <div className="mt-card">
        <h3 className="font-semibold mb-5" style={{ fontSize: 'var(--mt-heading-size)', color: 'var(--mt-heading-color)' }}>Inventario por especie</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
          {stats && stats.speciesBreakdown.length > 0 ? (
            stats.speciesBreakdown.map((s) => (
              <div key={s.species} className="text-center p-3 rounded-xl" style={{ backgroundColor: 'var(--mt-card-bg)' }}>
                <div className="text-3xl mb-1">{SPECIES_ICONS[s.species] ?? '🐾'}</div>
                <p className="text-2xl font-bold" style={{ color: 'var(--mt-heading-color)' }}>{s.count}</p>
                <p className="text-xs" style={{ color: 'var(--mt-text-color)' }}>{SPECIES_LABELS[s.species] ?? s.species}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-center py-8 col-span-full" style={{ color: 'var(--mt-text-color)' }}>Sin animales registrados</p>
          )}
        </div>
      </div>

      {/* Vaccine alert */}
      {stats && stats.pendingVaccines > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 flex-shrink-0">
            <AlertCircle size={24} />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-amber-800">Vacunas próximas a vencer</p>
            <p className="text-sm text-amber-700">
              Tienes {stats.pendingVaccines} vacuna(s) pendiente(s). Revisa el calendario de vacunación.
            </p>
          </div>
          <button
            onClick={() => onNavigate('vaccines')}
            className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 transition-colors"
          >
            Ver vacunas
          </button>
        </div>
      )}
    </div>
  );
}
