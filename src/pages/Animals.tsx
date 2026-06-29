import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Beef, Filter, Tag, X } from 'lucide-react';
import { supabase, Animal } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { Modal, Field, TextInput, Select, TextArea, Button, Badge, EmptyState, ConfirmDialog } from '../components/ui';

const SPECIES_LABELS: Record<string, string> = {
  vaca: 'Bovinos', toro: 'Toros', ternero: 'Terneros', caballo: 'Caballos',
  cerdo: 'Cerdos', chivo: 'Chivos', oveja: 'Ovejas',
  equino: 'Equinos', porcino: 'Porcinos', caprino: 'Caprinos', ovino: 'Ovinos', otro: 'Otros',
};
const SPECIES_ICONS: Record<string, string> = {
  vaca: '🐄', toro: '🐂', ternero: '🐮', caballo: '🐎',
  cerdo: '🐖', chivo: '🐐', oveja: '🐑',
  equino: '🐴', porcino: '🐷', caprino: '🐐', ovino: '🐑', otro: '🐾',
};
const ALL_SPECIES = Object.keys(SPECIES_LABELS);
const HEALTH_LABELS: Record<string, string> = {
  sano: 'Sano', enfermo: 'Enfermo', en_tratamiento: 'En tratamiento', fallecido: 'Fallecido',
};
const HEALTH_COLORS: Record<string, 'green' | 'red' | 'yellow' | 'gray'> = {
  sano: 'green', enfermo: 'red', en_tratamiento: 'yellow', fallecido: 'gray',
};
const LACTATION_LABELS: Record<string, string> = { llenando: 'Llenando', parida: 'Parida' };
const LACTATION_COLORS: Record<string, 'amber' | 'green'> = { llenando: 'amber', parida: 'green' };

interface AnimalCategory {
  id: string;
  code: string;
  label: string;
  species: string;
  color: string;
  is_default: boolean;
}

interface FormState {
  ica_code: string;
  name: string;
  species: string;
  category: string;
  breed: string;
  sex: 'macho' | 'hembra';
  birth_date: string;
  weight_kg: string;
  health_status: Animal['health_status'];
  lactation_status: string;
  notes: string;
}

const EMPTY: FormState = {
  ica_code: '', name: '', species: 'vaca', category: '', breed: '',
  sex: 'hembra', birth_date: '', weight_kg: '', health_status: 'sano', lactation_status: '', notes: '',
};

export function Animals() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [categories, setCategories] = useState<AnimalCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Animal | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState({ code: '', label: '', species: 'all', color: '#64748b' });
  const [catDeleteId, setCatDeleteId] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    const { data } = await supabase.from('animal_categories').select('*').order('label');
    setCategories((data as AnimalCategory[]) ?? []);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('animals').select('*').order('ica_code', { ascending: true });
    if (speciesFilter !== 'all') q = q.eq('species', speciesFilter);
    if (search.trim()) {
      q = q.or(`ica_code.ilike.%${search}%,breed.ilike.%${search}%`);
    }
    const { data } = await q;
    setAnimals((data as Animal[]) ?? []);
    setLoading(false);
  }, [search, speciesFilter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadCategories(); }, [loadCategories]);

  const catLabel = (code: string) => categories.find((c) => c.code === code)?.label ?? code;
  const catColor = (code: string) => categories.find((c) => c.code === code)?.color ?? '#64748b';

  const grouped = new Map<string, Animal[]>();
  for (const a of animals) {
    if (!grouped.has(a.species)) grouped.set(a.species, []);
    grouped.get(a.species)!.push(a);
  }

  const getAutoCategory = (sex: 'macho' | 'hembra', weightKg: number | null): string | null => {
    if (!weightKg) return null;
    if (sex === 'macho') {
      if (weightKg <= 190) return 'TE';
      if (weightKg <= 290) return 'NX';
      if (weightKg <= 390) return 'TT';
      return 'TO';
    } else {
      if (weightKg <= 190) return 'TN';
      if (weightKg <= 290) return 'NV';
      return 'VC';
    }
  };

  const categoryStats = new Map<string, number>();
  for (const a of animals) {
    if (a.category) {
      categoryStats.set(a.category, (categoryStats.get(a.category) ?? 0) + 1);
    }
  }

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (a: Animal) => {
    setEditing(a);
    setForm({
      ica_code: a.ica_code, name: a.name, species: a.species, category: a.category,
      breed: a.breed, sex: a.sex, birth_date: a.birth_date ?? '',
      weight_kg: a.weight_kg?.toString() ?? '', health_status: a.health_status,
      lactation_status: a.lactation_status ?? '', notes: a.notes ?? '',
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    const weightNum = form.weight_kg ? parseFloat(form.weight_kg) : null;
    let finalCategory = form.category;
    if (form.species === 'vaca' && !form.category && weightNum) {
      finalCategory = getAutoCategory(form.sex, weightNum) ?? '';
    }
    const payload = {
      ica_code: form.ica_code.trim(),
      name: '',
      species: form.species,
      category: finalCategory,
      breed: form.breed.trim(),
      sex: form.sex,
      birth_date: form.birth_date || null,
      weight_kg: weightNum,
      health_status: form.health_status,
      lactation_status: (form.species === 'vaca' && form.lactation_status) ? form.lactation_status : null,
      notes: form.notes.trim() || null,
    };
    if (editing) {
      await supabase.from('animals').update(payload).eq('id', editing.id);
    } else {
      await supabase.from('animals').insert(payload);
    }
    setSaving(false);
    setModalOpen(false);
    load();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await supabase.from('animals').delete().eq('id', deleteId);
    setDeleteId(null);
    load();
  };

  const saveCategory = async () => {
    if (!catForm.code.trim() || !catForm.label.trim()) return;
    await supabase.from('animal_categories').insert({
      code: catForm.code.trim().toUpperCase(),
      label: catForm.label.trim(),
      species: catForm.species,
      color: catForm.color,
      is_default: false,
    });
    setCatForm({ code: '', label: '', species: 'all', color: '#64748b' });
    setCatModalOpen(false);
    loadCategories();
  };

  const deleteCategory = async () => {
    if (!catDeleteId) return;
    await supabase.from('animal_categories').delete().eq('id', catDeleteId);
    setCatDeleteId(null);
    loadCategories();
  };

  const categoriesForSpecies = (species: string) =>
    categories.filter((c) => c.species === species || c.species === 'all');

  return (
    <div className="space-y-5">
      {/* Stats: total general + subtotales por especie + categorias */}
      {animals.length > 0 && (
        <div className="space-y-3">
          {/* Total general + subtotales por especie */}
          <div className="mt-grid">
            <div className="mt-card" style={{ backgroundColor: 'var(--mt-accent)', borderColor: 'var(--mt-accent)' }}>
              <p className="text-white/80 text-xs font-medium uppercase tracking-wide" style={{ fontSize: 'var(--mt-text-size)' }}>Total animales</p>
              <p className="text-3xl font-bold text-white">{animals.length}</p>
            </div>
            {Array.from(grouped.entries()).map(([species, list]) => (
              <div key={species} className="mt-card">
                <p style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>
                  {SPECIES_ICONS[species] ?? '🐾'} {SPECIES_LABELS[species] ?? species}
                </p>
                <p className="text-2xl font-bold" style={{ color: 'var(--mt-heading-color)' }}>{list.length}</p>
              </div>
            ))}
          </div>

          {/* Desglose por categoria */}
          {categoryStats.size > 0 && (
            <div className="mt-card">
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--mt-text-color)' }}>Desglose por categoria</h3>
              <div className="flex flex-wrap gap-2">
                {Array.from(categoryStats.entries()).map(([code, count]) => (
                  <div
                    key={code}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
                    style={{ backgroundColor: `${catColor(code)}15`, border: `1px solid ${catColor(code)}40` }}
                  >
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: catColor(code) }} />
                    <span className="text-sm font-medium" style={{ color: catColor(code) }}>{catLabel(code)}</span>
                    <span className="text-sm font-bold" style={{ color: 'var(--mt-heading-color)' }}>{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por chapeta o raza..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
          </div>
          <div className="relative">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={speciesFilter}
              onChange={(e) => setSpeciesFilter(e.target.value)}
              className="pl-9 pr-8 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            >
              <option value="all">Todas las especies</option>
              {ALL_SPECIES.map((s) => (
                <option key={s} value={s}>{SPECIES_LABELS[s]}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          {isAdmin && (
            <Button variant="secondary" onClick={() => setCatModalOpen(true)}>
              <span className="flex items-center gap-2"><Tag size={18} /> Categorias</span>
            </Button>
          )}
          <Button onClick={openNew} style={{ backgroundColor: 'var(--mt-accent)' }}>
            <span className="flex items-center gap-2"><Plus size={18} /> Nuevo animal</span>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : animals.length === 0 ? (
        <EmptyState
          icon={<Beef size={28} />}
          title="No hay animales registrados"
          description="Agrega tu primer animal al inventario de la finca."
          action={<Button onClick={openNew}><span className="flex items-center gap-2"><Plus size={18} /> Registrar animal</span></Button>}
        />
      ) : (
        <div className="space-y-6">
          {Array.from(grouped.entries()).map(([species, list]) => (
            <div key={species} className="mt-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between" style={{ backgroundColor: 'var(--mt-table-header-bg)' }}>
                <h3 className="font-semibold flex items-center gap-2" style={{ fontSize: 'var(--mt-heading-size)', color: 'var(--mt-heading-color)' }}>
                  <span className="text-xl">{SPECIES_ICONS[species] ?? '🐾'}</span>
                  {SPECIES_LABELS[species] ?? species}
                </h3>
                <Badge color="gray">{list.length} animal(es)</Badge>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-100" style={{ backgroundColor: 'var(--mt-table-header-bg)' }}>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase" style={{ color: 'var(--mt-text-color)' }}>Chapeta ICA</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase" style={{ color: 'var(--mt-text-color)' }}>Categoria</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase" style={{ color: 'var(--mt-text-color)' }}>Sexo</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase" style={{ color: 'var(--mt-text-color)' }}>Raza</th>
                      <th className="text-right px-4 py-2.5 text-xs font-semibold uppercase" style={{ color: 'var(--mt-text-color)' }}>Peso (kg)</th>
                      {species === 'vaca' && <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase" style={{ color: 'var(--mt-text-color)' }}>Estado</th>}
                      <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase" style={{ color: 'var(--mt-text-color)' }}>Salud</th>
                      <th className="text-right px-4 py-2.5 text-xs font-semibold uppercase" style={{ color: 'var(--mt-text-color)' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {list.map((a) => (
                      <tr key={a.id} className="group" style={{ transition: 'background-color 0.15s' }} onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--mt-table-hover-bg)')} onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '')}>
                        <td className="px-4 py-2.5 text-sm font-medium" style={{ color: 'var(--mt-text-color)' }}>{a.ica_code}</td>
                        <td className="px-4 py-2.5 text-sm" style={{ color: 'var(--mt-text-color)' }}>
                          {a.category ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium" style={{ backgroundColor: `${catColor(a.category)}20`, color: catColor(a.category) }}>
                              {catLabel(a.category)}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-sm" style={{ color: 'var(--mt-text-color)' }}>{a.sex === 'macho' ? 'Macho' : 'Hembra'}</td>
                        <td className="px-4 py-2.5 text-sm" style={{ color: 'var(--mt-text-color)' }}>{a.breed || '—'}</td>
                        <td className="px-4 py-2.5 text-sm text-right" style={{ color: 'var(--mt-text-color)' }}>{a.weight_kg ?? '—'}</td>
                        {species === 'vaca' && (
                          <td className="px-4 py-2.5">
                            {a.lactation_status ? (
                              <Badge color={LACTATION_COLORS[a.lactation_status]}>{LACTATION_LABELS[a.lactation_status]}</Badge>
                            ) : <span className="text-slate-300 text-sm">—</span>}
                          </td>
                        )}
                        <td className="px-4 py-2.5">
                          <Badge color={HEALTH_COLORS[a.health_status]}>{HEALTH_LABELS[a.health_status]}</Badge>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => openEdit(a)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"><Pencil size={14} /></button>
                            <button onClick={() => setDeleteId(a.id)} className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Animal modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar animal' : 'Nuevo animal'} size="lg">
        {(() => {
          const weightNum = form.weight_kg ? parseFloat(form.weight_kg) : null;
          const autoCategory = form.species === 'vaca' ? getAutoCategory(form.sex, weightNum) : null;
          const availableCats = categoriesForSpecies(form.species);
          return (
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Chapeta ICA *">
                <TextInput value={form.ica_code} onChange={(e) => setForm({ ...form, ica_code: e.target.value })} placeholder="001" />
              </Field>
              <Field label="Especie *">
                <Select value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })}>
                  {ALL_SPECIES.map((s) => <option key={s} value={s}>{SPECIES_LABELS[s]}</option>)}
                </Select>
              </Field>
              <Field label="Sexo *">
                <Select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value as 'macho' | 'hembra' })}>
                  <option value="hembra">Hembra</option>
                  <option value="macho">Macho</option>
                </Select>
              </Field>
              <Field label="Peso (kg)">
                <TextInput type="number" step="0.01" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} placeholder="420" />
              </Field>
              <Field label="Categoria" className="sm:col-span-2">
                <div className="flex gap-2 items-center">
                  <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="">Sin categoria</option>
                    {availableCats.map((c) => (
                      <option key={c.code} value={c.code}>{c.label} ({c.code})</option>
                    ))}
                  </Select>
                  {autoCategory && (
                    <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg whitespace-nowrap">
                      Sugerida: {catLabel(autoCategory)}
                    </span>
                  )}
                </div>
              </Field>
              <Field label="Raza">
                <TextInput value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} placeholder="Holstein" />
              </Field>
              <Field label="Fecha de nacimiento">
                <TextInput type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
              </Field>
              <Field label="Estado de salud">
                <Select value={form.health_status} onChange={(e) => setForm({ ...form, health_status: e.target.value as Animal['health_status'] })}>
                  {Object.entries(HEALTH_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Field>
              {form.species === 'vaca' && (
                <Field label="Estado de lactacion">
                  <Select value={form.lactation_status} onChange={(e) => setForm({ ...form, lactation_status: e.target.value })}>
                    <option value="">Sin estado</option>
                    <option value="llenando">Llenando</option>
                    <option value="parida">Parida</option>
                  </Select>
                </Field>
              )}
              <Field label="Observaciones" className="sm:col-span-2">
                <TextArea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notas adicionales..." />
              </Field>
            </div>
          );
        })()}
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving || !form.ica_code.trim()}>
            {saving ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </Modal>

      {/* Category management modal */}
      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title="Gestionar categorias" size="md">
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            Crea categorias personalizadas para cualquier especie (equinos, bovinos, caprinos, porcinos, etc.).
            Las categorias por defecto no se pueden eliminar.
          </p>

          {/* Existing categories */}
          <div className="max-h-60 overflow-y-auto space-y-2">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded" style={{ backgroundColor: c.color }} />
                  <span className="text-sm font-medium text-slate-700">{c.label}</span>
                  <span className="text-xs text-slate-400">({c.code})</span>
                  <span className="text-xs text-slate-400">- {SPECIES_LABELS[c.species] ?? c.species}</span>
                  {c.is_default && <Badge color="gray">por defecto</Badge>}
                </div>
                {!c.is_default && (
                  <button onClick={() => setCatDeleteId(c.id)} className="p-1 rounded-lg text-red-500 hover:bg-red-50">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* New category form */}
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <h4 className="text-sm font-semibold text-slate-700">Crear nueva categoria</h4>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Codigo">
                <TextInput value={catForm.code} onChange={(e) => setCatForm({ ...catForm, code: e.target.value.toUpperCase() })} placeholder="EQ" maxLength={4} />
              </Field>
              <Field label="Nombre">
                <TextInput value={catForm.label} onChange={(e) => setCatForm({ ...catForm, label: e.target.value })} placeholder="Equino" />
              </Field>
              <Field label="Especie">
                <Select value={catForm.species} onChange={(e) => setCatForm({ ...catForm, species: e.target.value })}>
                  <option value="all">Todas</option>
                  {ALL_SPECIES.map((s) => <option key={s} value={s}>{SPECIES_LABELS[s]}</option>)}
                </Select>
              </Field>
              <Field label="Color">
                <div className="flex gap-2 items-center">
                  <input type="color" value={catForm.color} onChange={(e) => setCatForm({ ...catForm, color: e.target.value })} className="w-10 h-10 rounded cursor-pointer" />
                  <TextInput value={catForm.color} onChange={(e) => setCatForm({ ...catForm, color: e.target.value })} />
                </div>
              </Field>
            </div>
            <Button onClick={saveCategory} disabled={!catForm.code.trim() || !catForm.label.trim()} className="w-full">
              <span className="flex items-center justify-center gap-2"><Plus size={18} /> Agregar categoria</span>
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title="Eliminar animal"
        message="Seguro que deseas eliminar este animal? Esta accion no se puede deshacer."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <ConfirmDialog
        open={!!catDeleteId}
        title="Eliminar categoria"
        message="Seguro que deseas eliminar esta categoria? Los animales existentes no se eliminaran pero perderan su categoria."
        onConfirm={deleteCategory}
        onCancel={() => setCatDeleteId(null)}
      />
    </div>
  );
}
