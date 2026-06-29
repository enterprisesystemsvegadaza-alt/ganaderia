import { useEffect, useState, useCallback } from 'react';
import { Pencil, Trash2, Users, UserPlus, Shield, Loader2 } from 'lucide-react';
import { supabase, Profile } from '../lib/supabase';
import { Modal, Field, TextInput, Select, Button, Badge, EmptyState, ConfirmDialog } from '../components/ui';
import { useAuth } from '../lib/auth';

export function UsersPage() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [form, setForm] = useState({ email: '', full_name: '', role: 'trabajador', password: '', active: true });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setProfiles((data as Profile[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm({ email: '', full_name: '', role: 'trabajador', password: '', active: true });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (p: Profile) => {
    setEditing(p);
    setForm({ email: p.email, full_name: p.full_name, role: p.role, password: '', active: p.active });
    setError(null);
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        const { error: e } = await supabase
          .from('profiles')
          .update({ full_name: form.full_name.trim(), role: form.role, active: form.active })
          .eq('id', editing.id);
        if (e) throw e;

        if (form.password) {
          if (editing.id === user?.id) {
            const { error: pe } = await supabase.auth.updateUser({ password: form.password });
            if (pe) throw pe;
          } else {
            const { error: pe } = await supabase.auth.resetPasswordForEmail({ email: editing.email });
            if (pe) throw pe;
          }
        }
      } else {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            data: { full_name: form.full_name.trim(), role: form.role },
          },
        });

        if (signupError) {
          throw signupError;
        }

        const createdUserId = data.user?.id ?? data.session?.user?.id ?? null;
        if (!createdUserId) {
          throw new Error('No se pudo crear el usuario. Revisa la configuración de Auth en Supabase.');
        }

        const { error: pe } = await supabase
          .from('profiles')
          .upsert({
            id: createdUserId,
            email: form.email.trim(),
            full_name: form.full_name.trim(),
            role: form.role,
            active: form.active,
          }, { onConflict: 'id' });
        if (pe) throw pe;
      }

      setSaving(false);
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message ?? 'Error al guardar');
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await supabase.auth.admin.deleteUser(deleteId);
    } catch {
      setError('No se pudo eliminar el usuario desde esta sesión.');
      return;
    }
    setDeleteId(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>Administra los usuarios del sistema</p>
        <Button onClick={openNew}><span className="flex items-center gap-2"><UserPlus size={18} /> Nuevo usuario</span></Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : profiles.length === 0 ? (
        <EmptyState icon={<Users size={28} />} title="No hay usuarios" />
      ) : (
        <div className="mt-grid">
          {profiles.map((p) => (
            <div key={p.id} className="mt-card group hover:shadow-md transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-100 to-emerald-50 flex items-center justify-center text-emerald-700 font-semibold text-lg">
                  {p.full_name?.charAt(0).toUpperCase() ?? p.email.charAt(0).toUpperCase()}
                </div>
                <div className="flex gap-1.5">
                  <Badge color={p.role === 'admin' ? 'green' : 'blue'}>
                    <span className="flex items-center gap-1">
                      {p.role === 'admin' && <Shield size={11} />}
                      {p.role}
                    </span>
                  </Badge>
                </div>
              </div>
              <h3 className="font-semibold truncate" style={{ fontSize: 'var(--mt-heading-size)', color: 'var(--mt-heading-color)' }}>{p.full_name || 'Sin nombre'}</h3>
              <p className="truncate" style={{ fontSize: 'var(--mt-text-size)', color: 'var(--mt-text-color)' }}>{p.email}</p>
              <div className="mt-2 flex items-center gap-2">
                <Badge color={p.active ? 'green' : 'gray'}>{p.active ? 'Activo' : 'Inactivo'}</Badge>
                {p.id === user?.id && <Badge color="amber">Tú</Badge>}
              </div>
              <div className="mt-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => openEdit(p)} className="flex-1 py-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 text-xs font-medium flex items-center justify-center gap-1">
                  <Pencil size={13} /> Editar
                </button>
                {p.id !== user?.id && (
                  <button onClick={() => setDeleteId(p.id)} className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs">
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar usuario' : 'Nuevo usuario'}>
        <div className="space-y-4">
          <Field label="Nombre completo *">
            <TextInput value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Oscar Vega" />
          </Field>
          <Field label="Correo electrónico *">
            <TextInput type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="correo@finca.com" disabled={!!editing} />
          </Field>
          <Field label={editing ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña *'}>
            <TextInput type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Rol *">
              <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'trabajador' })}>
                <option value="trabajador">Trabajador</option>
                <option value="admin">Administrador</option>
              </Select>
            </Field>
            <Field label="Estado">
              <Select value={form.active ? 'true' : 'false'} onChange={(e) => setForm({ ...form, active: e.target.value === 'true' })}>
                <option value="true">Activo</option>
                <option value="false">Inactivo</option>
              </Select>
            </Field>
          </div>
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving || (!editing && (!form.email.trim() || !form.password))}>
            {saving ? <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Guardando</span> : 'Guardar'}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title="Eliminar usuario"
        message="¿Seguro que deseas eliminar este usuario? Esta acción no se puede deshacer."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
