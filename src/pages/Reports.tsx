import { useEffect, useState } from 'react';
import { BarChart3, Milk, Beef, Syringe, Pill, FlaskConical, Sprout, Fish, Wrench, Download } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ReportData {
  milkTotal: number;
  milkRecords: number;
  animalsBySpecies: { species: string; count: number }[];
  pendingVaccines: number;
  appliedVaccines: number;
  medications: { name: string; quantity: number; unit: string; type: string }[];
  inputs: { name: string; quantity: number; unit: string; type: string }[];
  activeCrops: number;
  harvestedCrops: number;
  activePonds: number;
  equipmentByStatus: { status: string; count: number }[];
}

const SPECIES_LABELS: Record<string, string> = {
  vaca: 'Vacas', toro: 'Toros', ternero: 'Terneros', caballo: 'Caballos',
  cerdo: 'Cerdos', chivo: 'Chivos', oveja: 'Ovejas',
};

export function Reports() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const monthAgo = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);

      const [milkRes, animalsRes, vaccinesRes, medsRes, inputsRes, cropsRes, pondsRes, equipRes] = await Promise.all([
        supabase.from('milk_production').select('total_liters').gte('date', monthAgo),
        supabase.from('animals').select('species').eq('active', true),
        supabase.from('vaccines').select('status'),
        supabase.from('medications').select('name,quantity,unit,type'),
        supabase.from('inputs').select('name,quantity,unit,type'),
        supabase.from('crops').select('status'),
        supabase.from('fish_farming').select('status'),
        supabase.from('equipment').select('status'),
      ]);

      const milkTotal = (milkRes.data ?? []).reduce((s: number, r: any) => s + (r.total_liters ?? 0), 0);
      const speciesMap = new Map<string, number>();
      for (const a of (animalsRes.data as any[]) ?? []) speciesMap.set(a.species, (speciesMap.get(a.species) ?? 0) + 1);
      const animalsBySpecies = Array.from(speciesMap.entries()).map(([species, count]) => ({ species, count })).sort((a, b) => b.count - a.count);
      const vaccines = (vaccinesRes.data as any[]) ?? [];
      const crops = (cropsRes.data as any[]) ?? [];
      const equip = (equipRes.data as any[]) ?? [];
      const equipMap = new Map<string, number>();
      for (const e of equip) equipMap.set(e.status, (equipMap.get(e.status) ?? 0) + 1);

      setData({
        milkTotal,
        milkRecords: milkRes.data?.length ?? 0,
        animalsBySpecies,
        pendingVaccines: vaccines.filter((v) => v.status === 'pendiente').length,
        appliedVaccines: vaccines.filter((v) => v.status === 'aplicada').length,
        medications: (medsRes.data as any[]) ?? [],
        inputs: (inputsRes.data as any[]) ?? [],
        activeCrops: crops.filter((c) => c.status === 'activo').length,
        harvestedCrops: crops.filter((c) => c.status === 'cosechado').length,
        activePonds: ((pondsRes.data as any[]) ?? []).filter((p) => p.status === 'activo').length,
        equipmentByStatus: Array.from(equipMap.entries()).map(([status, count]) => ({ status, count })),
      });
      setLoading(false);
    })();
  }, []);

  const exportCSV = () => {
    if (!data) return;
    const lines = [
      'REPORTE GENERAL DE LA FINCA',
      `Fecha,${new Date().toLocaleDateString('es-CO')}`,
      '',
      'PRODUCCIÓN DE LECHE (Últimos 30 días)',
      `Total litros,${data.milkTotal}`,
      `Registros,${data.milkRecords}`,
      '',
      'INVENTARIO DE ANIMALES',
      ...data.animalsBySpecies.map((s) => `${SPECIES_LABELS[s.species] ?? s.species},${s.count}`),
      '',
      'VACUNAS',
      `Pendientes,${data.pendingVaccines}`,
      `Aplicadas,${data.appliedVaccines}`,
      '',
      'MEDICAMENTOS',
      'Nombre,Cantidad,Unidad,Tipo',
      ...data.medications.map((m) => `${m.name},${m.quantity},${m.unit},${m.type}`),
      '',
      'INSUMOS',
      'Nombre,Cantidad,Unidad,Tipo',
      ...data.inputs.map((i) => `${i.name},${i.quantity},${i.unit},${i.type}`),
      '',
      'CULTIVOS',
      `Activos,${data.activeCrops}`,
      `Cosechados,${data.harvestedCrops}`,
      '',
      'PISCICULTURA',
      `Estanques activos,${data.activePonds}`,
      '',
      'EQUIPOS',
      ...data.equipmentByStatus.map((e) => `${e.status},${e.count}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_finca_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const cards = [
    { icon: <Milk size={22} />, label: 'Producción de leche (30 días)', value: `${data!.milkTotal.toFixed(1)} L`, color: 'sky' },
    { icon: <Beef size={22} />, label: 'Total animales', value: data!.animalsBySpecies.reduce((s, a) => s + a.count, 0), color: 'emerald' },
    { icon: <Syringe size={22} />, label: 'Vacunas pendientes', value: data!.pendingVaccines, color: 'amber' },
    { icon: <Pill size={22} />, label: 'Medicamentos', value: data!.medications.length, color: 'red' },
    { icon: <FlaskConical size={22} />, label: 'Insumos agrícolas', value: data!.inputs.length, color: 'lime' },
    { icon: <Sprout size={22} />, label: 'Cultivos activos', value: data!.activeCrops, color: 'green' },
    { icon: <Fish size={22} />, label: 'Estanques activos', value: data!.activePonds, color: 'cyan' },
    { icon: <Wrench size={22} />, label: 'Equipos', value: data!.equipmentByStatus.reduce((s, e) => s + e.count, 0), color: 'gray' },
  ];

  const colorMap: Record<string, string> = {
    sky: 'from-sky-500 to-sky-600', emerald: 'from-emerald-500 to-emerald-600',
    amber: 'from-amber-500 to-amber-600', red: 'from-red-500 to-red-600',
    lime: 'from-lime-500 to-lime-600', green: 'from-green-500 to-green-600',
    cyan: 'from-cyan-500 to-cyan-600', gray: 'from-slate-500 to-slate-600',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>Resumen general del estado de la finca</p>
        <button onClick={exportCSV} className="mt-btn flex items-center gap-2" style={{ backgroundColor: 'var(--mt-accent)' }}>
          <Download size={18} /> Exportar CSV
        </button>
      </div>

      <div className="mt-grid">
        {cards.map((c) => (
          <div key={c.label} className="mt-card">
            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${colorMap[c.color]} flex items-center justify-center text-white shadow-lg mb-3`}>
              {c.icon}
            </div>
            <p className="text-2xl font-bold" style={{ color: 'var(--mt-heading-color)' }}>{c.value}</p>
            <p className="mt-0.5" style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>{c.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="mt-card">
          <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ fontSize: 'var(--mt-heading-size)', color: 'var(--mt-heading-color)' }}><BarChart3 size={18} style={{ color: 'var(--mt-accent)' }} /> Inventario por especie</h3>
          <div className="space-y-3">
            {data!.animalsBySpecies.map((s) => {
              const total = data!.animalsBySpecies.reduce((sum, x) => sum + x.count, 0) || 1;
              const pct = (s.count / total) * 100;
              return (
                <div key={s.species}>
                  <div className="flex justify-between mb-1" style={{ fontSize: 'var(--mt-text-size)' }}>
                    <span style={{ color: 'var(--mt-text-color)' }}>{SPECIES_LABELS[s.species] ?? s.species}</span>
                    <span className="font-semibold" style={{ color: 'var(--mt-heading-color)' }}>{s.count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-card">
          <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ fontSize: 'var(--mt-heading-size)', color: 'var(--mt-heading-color)' }}><Syringe size={18} className="text-amber-600" /> Estado de vacunas</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-amber-50 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-amber-700">{data!.pendingVaccines}</p>
              <p className="text-sm text-amber-600 mt-1">Pendientes</p>
            </div>
            <div className="bg-emerald-50 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-emerald-700">{data!.appliedVaccines}</p>
              <p className="text-sm text-emerald-600 mt-1">Aplicadas</p>
            </div>
          </div>
        </div>

        <div className="mt-card">
          <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ fontSize: 'var(--mt-heading-size)', color: 'var(--mt-heading-color)' }}><Pill size={18} className="text-red-600" /> Inventario de medicamentos</h3>
          {data!.medications.length > 0 ? (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {data!.medications.map((m, i) => (
                <div key={i} className="flex justify-between py-1.5 border-b border-slate-100 last:border-0" style={{ fontSize: 'var(--mt-text-size)' }}>
                  <span style={{ color: 'var(--mt-heading-color)' }}>{m.name}</span>
                  <span style={{ color: 'var(--mt-text-color)' }}>{m.quantity} {m.unit}</span>
                </div>
              ))}
            </div>
          ) : <p className="text-center py-4" style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>Sin medicamentos</p>}
        </div>

        <div className="mt-card">
          <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ fontSize: 'var(--mt-heading-size)', color: 'var(--mt-heading-color)' }}><FlaskConical size={18} className="text-lime-600" /> Inventario de insumos</h3>
          {data!.inputs.length > 0 ? (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {data!.inputs.map((m, i) => (
                <div key={i} className="flex justify-between py-1.5 border-b border-slate-100 last:border-0" style={{ fontSize: 'var(--mt-text-size)' }}>
                  <span style={{ color: 'var(--mt-heading-color)' }}>{m.name}</span>
                  <span style={{ color: 'var(--mt-text-color)' }}>{m.quantity} {m.unit}</span>
                </div>
              ))}
            </div>
          ) : <p className="text-center py-4" style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>Sin insumos</p>}
        </div>
      </div>
    </div>
  );
}
