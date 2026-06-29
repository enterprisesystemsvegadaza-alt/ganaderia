import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Milk, Calendar, Search } from 'lucide-react';
import { supabase, Animal, MilkProduction } from '../lib/supabase';
import { Modal, Field, TextInput, Select, TextArea, Button, EmptyState, ConfirmDialog } from '../components/ui';

export function MilkProductionPage() {
  const [records, setRecords] = useState<MilkProduction[]>([]);
  const [cows, setCows] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MilkProduction | null>(null);
  const [form, setForm] = useState({
    animal_id: '',
    date: new Date().toISOString().slice(0, 10),
    morning_liters: '',
    afternoon_liters: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'all'>('week');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('milk_production')
      .select('*, animal:animals(id,name,ica_code,category)')
      .order('date', { ascending: false });
    const today = new Date().toISOString().slice(0, 10);
    if (period === 'today') q = q.eq('date', today);
    else if (period === 'week') q = q.gte('date', new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10));
    else if (period === 'month') q = q.gte('date', new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10));
    const { data } = await q;
    let rows = (data as MilkProduction[]) ?? [];
    if (search.trim()) {
      rows = rows.filter((r) => r.animal?.ica_code?.includes(search.trim()));
    }
    setRecords(rows);
    setLoading(false);
  }, [period, search]);

  const loadCows = useCallback(async () => {
    // Solo vacas (VC) se ordeñan
    const { data } = await supabase
      .from('animals')
      .select('id,ica_code,category,lactation_status')
      .eq('species', 'vaca')
      .eq('category', 'VC')
      .eq('active', true)
      .order('ica_code', { ascending: true });
    setCows((data as Animal[]) ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadCows(); }, [loadCows]);

  const openNew = () => {
    setEditing(null);
    setForm({
      animal_id: '',
      date: new Date().toISOString().slice(0, 10),
      morning_liters: '',
      afternoon_liters: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (r: MilkProduction) => {
    setEditing(r);
    setForm({
      animal_id: r.animal_id,
      date: r.date,
      morning_liters: r.morning_liters.toString(),
      afternoon_liters: r.afternoon_liters.toString(),
      notes: r.notes ?? '',
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    const payload = {
      animal_id: form.animal_id,
      date: form.date,
      morning_liters: parseFloat(form.morning_liters) || 0,
      afternoon_liters: parseFloat(form.afternoon_liters) || 0,
      notes: form.notes.trim() || null,
    };
    if (editing) {
      await supabase.from('milk_production').update(payload).eq('id', editing.id);
    } else {
      await supabase.from('milk_production').insert(payload);
    }
    setSaving(false);
    setModalOpen(false);
    load();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await supabase.from('milk_production').delete().eq('id', deleteId);
    setDeleteId(null);
    load();
  };

  const totalLiters = records.reduce((s, r) => s + (r.total_liters ?? 0), 0);
  const totalMorning = records.reduce((s, r) => s + (r.morning_liters ?? 0), 0);
  const totalAfternoon = records.reduce((s, r) => s + (r.afternoon_liters ?? 0), 0);
  const avgPerRecord = records.length > 0 ? (totalLiters / records.length).toFixed(1) : '0';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['today', 'week', 'month', 'all'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                period === p ? 'text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
              style={period === p ? { backgroundColor: 'var(--mt-accent)' } : undefined}
            >
              {p === 'today' ? 'Hoy' : p === 'week' ? 'Semana' : p === 'month' ? 'Mes' : 'Todo'}
            </button>
          ))}
        </div>
        <Button onClick={openNew}><span className="flex items-center gap-2"><Plus size={18} /> Registrar ordeño</span></Button>
      </div>

      {/* Summary */}
      <div className="mt-grid grid-cols-2 lg:grid-cols-4">
        <div className="mt-card">
          <p style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>Total producido</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{totalLiters.toFixed(1)} L</p>
        </div>
        <div className="mt-card">
          <p style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>Jornada mañana</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{totalMorning.toFixed(1)} L</p>
        </div>
        <div className="mt-card">
          <p style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>Jornada tarde</p>
          <p className="text-2xl font-bold text-sky-600 mt-1">{totalAfternoon.toFixed(1)} L</p>
        </div>
        <div className="mt-card col-span-2 lg:col-span-1">
          <p style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>Promedio por registro</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{avgPerRecord} L</p>
        </div>
      </div>

      {/* Search by chapeta */}
      <div className="relative max-w-sm">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por chapeta ICA..."
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={<Milk size={28} />}
          title="No hay registros de producción"
          description="Registra el primer ordeño del día. Solo se ordeñan vacas (VC)."
          action={<Button onClick={openNew}><span className="flex items-center gap-2"><Plus size={18} /> Registrar ordeño</span></Button>}
        />
      ) : (
        <div className="mt-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200" style={{ backgroundColor: 'var(--mt-table-header-bg)' }}>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Fecha</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Chapeta</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Mañana (L)</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Tarde (L)</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Total (L)</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id} className="mt-table-row group">
                    <td className="px-4 py-3 text-sm text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <Calendar size={14} className="text-slate-400" />
                        {new Date(r.date).toLocaleDateString('es-CO')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-800">{r.animal?.ica_code ?? '—'}</td>
                    <td className="px-4 py-3 text-sm text-right text-amber-700 font-medium">{r.morning_liters}</td>
                    <td className="px-4 py-3 text-sm text-right text-sky-700 font-medium">{r.afternoon_liters}</td>
                    <td className="px-4 py-3 text-sm text-right font-bold text-emerald-700">{r.total_liters}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"><Pencil size={15} /></button>
                        <button onClick={() => setDeleteId(r.id)} className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar ordeño' : 'Registrar ordeño'}>
        <div className="space-y-4">
          <Field label="Vaca (Chapeta ICA) *">
            <Select value={form.animal_id} onChange={(e) => setForm({ ...form, animal_id: e.target.value })}>
              <option value="">Selecciona una vaca...</option>
              {cows.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.ica_code}
                  {c.lactation_status ? ` — ${c.lactation_status === 'parida' ? 'Parida' : 'Llenando'}` : ''}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Fecha *">
            <TextInput type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Jornada mañana (L)">
              <TextInput type="number" step="0.01" value={form.morning_liters} onChange={(e) => setForm({ ...form, morning_liters: e.target.value })} placeholder="0" />
            </Field>
            <Field label="Jornada tarde (L)">
              <TextInput type="number" step="0.01" value={form.afternoon_liters} onChange={(e) => setForm({ ...form, afternoon_liters: e.target.value })} placeholder="0" />
            </Field>
          </div>
          <div className="bg-emerald-50 rounded-lg p-3 text-center">
            <span className="text-sm text-emerald-700">Total del día: </span>
            <span className="text-lg font-bold text-emerald-700">
              {((parseFloat(form.morning_liters) || 0) + (parseFloat(form.afternoon_liters) || 0)).toFixed(2)} L
            </span>
          </div>
          <Field label="Observaciones">
            <TextArea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving || !form.animal_id}>{saving ? 'Guardando...' : 'Guardar'}</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title="Eliminar registro"
        message="¿Seguro que deseas eliminar este registro de producción?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
