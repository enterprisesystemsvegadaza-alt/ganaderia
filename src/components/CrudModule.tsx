import { useEffect, useState, useCallback, ReactNode } from 'react';
import { Plus, Search, Pencil, Trash2, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Modal, Field, TextInput, Select, TextArea, Button, Badge, EmptyState, ConfirmDialog } from './ui';

export interface Column<T> {
  key: keyof T | string;
  label: string;
  render?: (row: T) => ReactNode;
  className?: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  options?: { value: string; label: string }[];
  required?: boolean;
  step?: string;
}

export interface CrudConfig<T> {
  table: string;
  title: string;
  singular: string;
  icon: ReactNode;
  fields: FieldDef[];
  columns: Column<T>[];
  searchFields: string[];
  filterField?: { name: keyof T; label: string; options: { value: string; label: string }[] };
  badgeField?: { name: keyof T; map: Record<string, { label: string; color: 'green' | 'yellow' | 'red' | 'blue' | 'gray' | 'amber' }> };
  defaultForm: Record<string, any>;
}

export function CrudModule<T extends { id: string }>({ config }: { config: CrudConfig<T> }) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [form, setForm] = useState<Record<string, any>>(config.defaultForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase.from(config.table).select('*').order('created_at', { ascending: false });
    if (config.filterField && filter !== 'all') {
      q = q.eq(config.filterField.name as string, filter);
    }
    if (search.trim()) {
      const orExpr = config.searchFields.map((f) => `${f}.ilike.%${search}%`).join(',');
      q = q.or(orExpr);
    }
    const { data } = await q;
    setRows((data as T[]) ?? []);
    setLoading(false);
  }, [config.table, config.filterField, config.searchFields, filter, search]);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm(config.defaultForm);
    setModalOpen(true);
  };

  const openEdit = (row: T) => {
    setEditing(row);
    const f: Record<string, any> = {};
    for (const def of config.fields) {
      const val = (row as any)[def.name];
      f[def.name] = val === null || val === undefined ? '' : def.type === 'date' && val ? (val as string).slice(0, 10) : val;
    }
    setForm(f);
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    const payload: Record<string, any> = {};
    for (const def of config.fields) {
      let v = form[def.name];
      if (def.type === 'number') v = v === '' ? null : parseFloat(v);
      else if (def.type === 'date') v = v || null;
      else if (def.type === 'text' || def.type === 'textarea') v = (v ?? '').trim() || null;
      payload[def.name] = v;
    }
    if (editing) {
      await supabase.from(config.table).update(payload).eq('id', editing.id);
    } else {
      await supabase.from(config.table).insert(payload);
    }
    setSaving(false);
    setModalOpen(false);
    load();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await supabase.from(config.table).delete().eq('id', deleteId);
    setDeleteId(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Buscar ${config.singular.toLowerCase()}...`}
              className="mt-input w-full pl-10 pr-4 py-2.5"
            />
          </div>
          {config.filterField && (
            <div className="relative">
              <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="mt-input pl-9 pr-8 py-2.5"
              >
                <option value="all">{config.filterField.label}</option>
                {config.filterField.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        <Button onClick={openNew}>
          <span className="flex items-center gap-2"><Plus size={18} /> Nuevo</span>
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-3 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--mt-accent)', borderTopColor: 'transparent' }} />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={config.icon}
          title={`No hay ${config.title.toLowerCase()} registrados`}
          description={`Agrega tu primer ${config.singular.toLowerCase()} al sistema.`}
          action={<Button onClick={openNew}><span className="flex items-center gap-2"><Plus size={18} /> Registrar</span></Button>}
        />
      ) : (
        <>
          <div className="mt-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="mt-table-header border-b" style={{ borderColor: 'var(--mt-card-border)' }}>
                    {config.columns.map((c) => (
                      <th key={String(c.key)} className={`text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider ${c.className ?? ''}`} style={{ color: 'var(--mt-text-color)' }}>
                        {c.label}
                      </th>
                    ))}
                    <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--mt-text-color)' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--mt-card-border)' }}>
                  {rows.map((row) => (
                    <tr key={row.id} className="mt-table-row transition-colors group">
                      {config.columns.map((c) => (
                        <td key={String(c.key)} className={`px-4 py-3 ${c.className ?? ''}`} style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-heading-color)' }}>
                          {c.render ? c.render(row) : String((row as any)[c.key] ?? '—')}
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => openEdit(row)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => setDeleteId(row.id)} className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-center" style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>{rows.length} registro(s)</p>
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Editar ${config.singular.toLowerCase()}` : `Nuevo ${config.singular.toLowerCase()}`} size="lg">
        <div className="grid sm:grid-cols-2 gap-4">
          {config.fields.map((def) => (
            <Field key={def.name} label={`${def.label}${def.required ? ' *' : ''}`} className={def.type === 'textarea' ? 'sm:col-span-2' : ''}>
              {def.type === 'select' ? (
                <Select value={form[def.name] ?? ''} onChange={(e) => setForm({ ...form, [def.name]: e.target.value })}>
                  {def.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              ) : def.type === 'textarea' ? (
                <TextArea rows={3} value={form[def.name] ?? ''} onChange={(e) => setForm({ ...form, [def.name]: e.target.value })} />
              ) : (
                <TextInput
                  type={def.type}
                  step={def.step}
                  value={form[def.name] ?? ''}
                  onChange={(e) => setForm({ ...form, [def.name]: e.target.value })}
                />
              )}
            </Field>
          ))}
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title={`Eliminar ${config.singular.toLowerCase()}`}
        message="¿Seguro que deseas eliminar este registro? Esta acción no se puede deshacer."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

export { Badge };
