import { useState, useEffect, useRef } from 'react';
import { Palette, Upload, Check, RotateCcw, Link, Image as ImageIcon, Loader2, Lock, Sliders, Shield, ToggleLeft, ToggleRight, Loader2 as Spinner } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { supabase, FarmSettings } from '../lib/supabase';
import { Modal, Field, TextInput, Button, Badge } from '../components/ui';
import { ModuleThemeEditor } from '../components/ModuleThemeEditor';
import { useModuleAccess } from '../lib/moduleAccess';

const PRESET_COLORS = [
  { name: 'Esmeralda', primary: '#059669', accent: '#10b981' },
  { name: 'Azul', primary: '#2563eb', accent: '#3b82f6' },
  { name: 'Indigo', primary: '#4f46e5', accent: '#6366f1' },
  { name: 'Ambar', primary: '#d97706', accent: '#f59e0b' },
  { name: 'Rojo', primary: '#dc2626', accent: '#ef4444' },
  { name: 'Rosa', primary: '#db2777', accent: '#ec4899' },
  { name: 'Violeta', primary: '#7c3aed', accent: '#8b5cf6' },
  { name: 'Cyan', primary: '#0891b2', accent: '#06b6d4' },
];

const RESERVED_RIGHTS = 'Derechos reservados © Oscar David Vega Daza';

interface Props {
  onSettingsChange: (settings: FarmSettings) => void;
}

export function Settings({ onSettingsChange }: Props) {
  const [settings, setSettings] = useState<FarmSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'modules' | 'access'>('general');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const { data } = await supabase.from('farm_settings').select('*').single();
    if (data) {
      setSettings(data as FarmSettings);
      setLogoUrlInput(data.logo_url || '');
    }
    setLoading(false);
  };

  const updateField = <K extends keyof FarmSettings>(key: K, value: FarmSettings[K]) => {
    if (!settings) return;
    setSettings({ ...settings, [key]: value });
    setSaved(false);
  };

  const uploadLogo = async (file: File) => {
    if (!file) return;
    setUploadError(null);

    if (!file.type.startsWith('image/')) {
      setUploadError('Selecciona un archivo de imagen valido');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('La imagen no debe superar 2MB');
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'png';
      const fileName = `logo-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('logos')
        .upload(fileName, file, { cacheControl: '3600', upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('logos').getPublicUrl(fileName);
      const publicUrl = urlData.publicUrl;

      setLogoUrlInput(publicUrl);
      updateField('logo_url', publicUrl);
    } catch (err) {
      setUploadError('Error al subir la imagen. Intenta de nuevo.');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadLogo(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeLogo = () => {
    setLogoUrlInput('');
    updateField('logo_url', null);
  };

  const save = async () => {
    if (!settings || !user?.id) return;
    setSaving(true);

    const payload = {
      farm_name: settings.farm_name,
      logo_url: settings.logo_url,
      primary_color: settings.primary_color,
      secondary_color: settings.secondary_color,
      accent_color: settings.accent_color,
      sidebar_style: settings.sidebar_style,
      header_style: settings.header_style,
      show_footer: true,
      footer_text: RESERVED_RIGHTS,
      updated_by: user.id,
    };

    try {
      const { data: existingRow } = await supabase
        .from('farm_settings')
        .select('id')
        .eq('updated_by', user.id)
        .maybeSingle();

      if (existingRow?.id) {
        await supabase.from('farm_settings').update(payload).eq('id', existingRow.id);
      } else {
        const { error: insertError } = await supabase.from('farm_settings').insert(payload);
        if (insertError) {
          await supabase.from('farm_settings').update(payload).eq('id', settings.id);
        }
      }
    } catch (error) {
      console.error('Error saving farm settings:', error);
    } finally {
      setSaving(false);
      setSaved(true);
      onSettingsChange({ ...settings, show_footer: true, footer_text: RESERVED_RIGHTS });
    }
  };

  const resetToDefault = async () => {
    const defaults = {
      farm_name: 'Mi Finca',
      logo_url: null,
      primary_color: '#059669',
      secondary_color: '#0f172a',
      accent_color: '#10b981',
      sidebar_style: 'dark' as const,
      header_style: 'light' as const,
      show_footer: true,
      footer_text: RESERVED_RIGHTS,
    };
    if (settings) {
      setSettings({ ...settings, ...defaults });
      setLogoUrlInput('');
      setSaved(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!settings) return null;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
            activeTab === 'general'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Palette size={18} /> Diseno general
        </button>
        <button
          onClick={() => setActiveTab('modules')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
            activeTab === 'modules'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Sliders size={18} /> Diseno por modulo
        </button>
        <button
          onClick={() => setActiveTab('access')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
            activeTab === 'access'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Shield size={18} /> Acceso a modulos
        </button>
      </div>

      {activeTab === 'modules' ? (
        <ModuleThemeEditor />
      ) : activeTab === 'access' ? (
        <ModuleAccessPanel />
      ) : (
        <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Configuracion de Diseno</h2>
          <p className="text-slate-500 text-sm mt-1">Personaliza la apariencia de tu aplicacion</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={resetToDefault}>
            <RotateCcw size={18} className="mr-2" /> Restablecer
          </Button>
          <Button onClick={save} disabled={saving}>
            {saved ? <Check size={18} className="mr-2" /> : null}
            {saving ? 'Guardando...' : saved ? 'Guardado' : 'Guardar cambios'}
          </Button>
        </div>
      </div>

      {/* Preview Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h3 className="text-sm font-semibold text-slate-500 uppercase mb-4">Vista previa</h3>
        <div className="rounded-xl overflow-hidden border border-slate-200">
          {/* Mini Sidebar Preview */}
          <div className="flex">
            <div
              className="w-24 p-2 flex flex-col items-center gap-1"
              style={{ backgroundColor: settings.sidebar_style === 'dark' ? settings.secondary_color : '#fff' }}
            >
              {settings.logo_url ? (
                <img src={settings.logo_url} alt="Logo" className="w-8 h-8 rounded object-cover" />
              ) : (
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                  style={{ backgroundColor: settings.primary_color }}
                >
                  {settings.farm_name.charAt(0)}
                </div>
              )}
              <p
                className="text-[8px] font-bold text-center leading-tight"
                style={{ color: settings.sidebar_style === 'dark' ? '#fff' : settings.secondary_color }}
              >
                {settings.farm_name.toUpperCase().slice(0, 12)}
              </p>
              <div
                className="w-full h-4 rounded flex items-center justify-center text-[6px]"
                style={{ backgroundColor: settings.primary_color, color: '#fff' }}
              >
                Menu
              </div>
            </div>
            {/* Mini Header + Content */}
            <div className="flex-1">
              <div
                className="px-3 py-2 flex items-center justify-between"
                style={{
                  backgroundColor: settings.header_style === 'transparent' ? 'transparent' :
                    settings.header_style === 'dark' ? settings.secondary_color : '#fff',
                }}
              >
                <h4
                  className="text-xs font-semibold"
                  style={{ color: settings.header_style === 'dark' ? '#fff' : settings.secondary_color }}
                >
                  Pagina
                </h4>
                <Badge color="green">Admin</Badge>
              </div>
              <div className="p-3 bg-slate-50">
                <div className="h-3 w-3/4 bg-slate-200 rounded mb-2" />
                <div className="h-3 w-1/2 bg-slate-200 rounded mb-2" />
                <div
                  className="h-6 w-24 rounded text-[8px] flex items-center justify-center text-white font-medium"
                  style={{ backgroundColor: settings.primary_color }}
                >
                  Boton
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Farm Info */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Palette size={20} /> Informacion de la Finca
          </h3>
          <div className="space-y-4">
            <Field label="Nombre de la finca">
              <TextInput
                value={settings.farm_name}
                onChange={(e) => updateField('farm_name', e.target.value)}
                placeholder="Mi Finca"
              />
            </Field>

            {/* Logo upload section */}
            <Field label="Logo de la finca">
              <div className="space-y-3">
                {/* Current logo preview */}
                {settings.logo_url && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <img
                      src={settings.logo_url}
                      alt="Logo actual"
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200"
                      onError={removeLogo}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-500">Logo actual</p>
                      <button
                        onClick={removeLogo}
                        className="text-xs text-red-600 hover:underline mt-1"
                      >
                        Quitar logo
                      </button>
                    </div>
                  </div>
                )}

                {/* Upload buttons */}
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex-1"
                  >
                    {uploading ? (
                      <Loader2 size={18} className="mr-2 animate-spin" />
                    ) : (
                      <Upload size={18} className="mr-2" />
                    )}
                    {uploading ? 'Subiendo...' : 'Subir desde equipo'}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setShowUrlModal(true)}
                    className="flex-1"
                  >
                    <Link size={18} className="mr-2" /> Usar URL
                  </Button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {uploadError && (
                  <p className="text-xs text-red-600">{uploadError}</p>
                )}

                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <ImageIcon size={12} />
                  Formatos: PNG, JPG, SVG. Maximo 2MB.
                </p>
              </div>
            </Field>
          </div>
        </div>

        {/* Colors */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Colores del tema</h3>
          <div className="space-y-4">
            <Field label="Color primario (botones, menu activo)">
              <div className="flex gap-2 flex-wrap mb-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => {
                      updateField('primary_color', c.primary);
                      updateField('accent_color', c.accent);
                    }}
                    className={`w-8 h-8 rounded-lg border-2 transition-all ${settings.primary_color === c.primary ? 'border-slate-800 scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c.primary }}
                    title={c.name}
                  />
                ))}
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={settings.primary_color}
                  onChange={(e) => updateField('primary_color', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer"
                />
                <TextInput
                  value={settings.primary_color}
                  onChange={(e) => updateField('primary_color', e.target.value)}
                  className="flex-1"
                />
              </div>
            </Field>
            <Field label="Color secundario (sidebar)">
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={settings.secondary_color}
                  onChange={(e) => updateField('secondary_color', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer"
                />
                <TextInput
                  value={settings.secondary_color}
                  onChange={(e) => updateField('secondary_color', e.target.value)}
                  className="flex-1"
                />
              </div>
            </Field>
          </div>
        </div>

        {/* Sidebar Style */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Estilo del menu lateral</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => updateField('sidebar_style', 'dark')}
              className={`p-4 rounded-xl border-2 text-left transition-all ${settings.sidebar_style === 'dark' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}
            >
              <div className="w-full h-12 rounded bg-slate-900 mb-2" />
              <p className="font-medium text-slate-800">Oscuro</p>
            </button>
            <button
              onClick={() => updateField('sidebar_style', 'light')}
              className={`p-4 rounded-xl border-2 text-left transition-all ${settings.sidebar_style === 'light' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}
            >
              <div className="w-full h-12 rounded bg-white border border-slate-200 mb-2" />
              <p className="font-medium text-slate-800">Claro</p>
            </button>
          </div>
        </div>

        {/* Header Style */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Estilo de la barra superior</h3>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => updateField('header_style', 'light')}
              className={`p-3 rounded-xl border-2 text-center transition-all ${settings.header_style === 'light' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}
            >
              <div className="w-full h-6 rounded bg-white border border-slate-200 mb-2" />
              <p className="text-xs font-medium text-slate-700">Claro</p>
            </button>
            <button
              onClick={() => updateField('header_style', 'dark')}
              className={`p-3 rounded-xl border-2 text-center transition-all ${settings.header_style === 'dark' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}
            >
              <div className="w-full h-6 rounded bg-slate-900 mb-2" />
              <p className="text-xs font-medium text-slate-700">Oscuro</p>
            </button>
            <button
              onClick={() => updateField('header_style', 'transparent')}
              className={`p-3 rounded-xl border-2 text-center transition-all ${settings.header_style === 'transparent' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}
            >
              <div className="w-full h-6 rounded bg-gradient-to-r from-slate-100 to-slate-50 border border-dashed border-slate-300 mb-2" />
              <p className="text-xs font-medium text-slate-700">Transparente</p>
            </button>
          </div>
        </div>

        {/* Footer - Reserved Rights (not editable) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 lg:col-span-2">
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Lock size={18} /> Derechos reservados
          </h3>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700 font-medium">{RESERVED_RIGHTS}</p>
            <p className="text-xs text-slate-400 mt-1">Este texto no se puede modificar.</p>
          </div>
        </div>
      </div>

      {/* URL Modal */}
      <Modal open={showUrlModal} onClose={() => setShowUrlModal(false)} title="Logo desde URL" size="sm">
        <div className="space-y-4">
          <Field label="URL de la imagen">
            <TextInput
              value={logoUrlInput}
              onChange={(e) => setLogoUrlInput(e.target.value)}
              placeholder="https://ejemplo.com/logo.png"
              autoFocus
            />
          </Field>
          {logoUrlInput && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <img
                src={logoUrlInput}
                alt="Vista previa"
                className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                onError={() => setLogoUrlInput('')}
              />
              <span className="text-xs text-slate-500">Vista previa</span>
            </div>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowUrlModal(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                updateField('logo_url', logoUrlInput || null);
                setShowUrlModal(false);
              }}
            >
              <Check size={18} className="mr-2" /> Confirmar
            </Button>
          </div>
        </div>
      </Modal>
      </div>
      )}
    </div>
  );
}

function ModuleAccessPanel() {
  const { access, refresh } = useModuleAccess();
  const { user } = useAuth();
  const [toggling, setToggling] = useState<string | null>(null);

  const toggle = async (moduleKey: string, current: boolean) => {
    if (!user?.id) return;

    setToggling(moduleKey);
    const entry = access[moduleKey];

    try {
      if (entry) {
        await supabase
          .from('module_access')
          .update({ enabled_for_workers: !current, updated_by: user.id })
          .eq('id', entry.id);
      } else {
        const { data: existingGlobal } = await supabase
          .from('module_access')
          .select('id')
          .eq('module_key', moduleKey)
          .maybeSingle();

        if (existingGlobal?.id) {
          await supabase
            .from('module_access')
            .update({ enabled_for_workers: !current, updated_by: user.id })
            .eq('id', existingGlobal.id);
        } else {
          await supabase.from('module_access').insert({
            module_key: moduleKey,
            enabled_for_workers: !current,
            label: moduleKey,
            updated_by: user.id,
          });
        }
      }
    } finally {
      setToggling(null);
      refresh();
    }
  };

  const moduleOrder = [
    'dashboard', 'animals', 'milk', 'vaccines', 'medications',
    'inputs', 'equipment', 'crops', 'fish', 'activities',
    'diseases', 'reports', 'users', 'settings',
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Shield size={24} /> Acceso a Modulos
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Controla que modulos pueden ver y usar los trabajadores. El administrador siempre tiene acceso a todos los modulos.
        </p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <Lock size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-amber-800">Importante</p>
          <p className="text-xs text-amber-700 mt-1">
            Los modulos deshabilitados no seran visibles para los trabajadores. Si en tu finca no hay
            piscicultura, por ejemplo, puedes deshabilitar ese modulo y los trabajadores no lo veran.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Modulo</th>
              <th className="text-center px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Trabajadores</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {moduleOrder.map((key) => {
              const entry = access[key];
              const enabled = entry ? entry.enabled_for_workers : true;
              const label = entry?.label ?? key;
              return (
                <tr key={key} className="hover:bg-slate-50/50">
                  <td className="px-5 py-3.5 text-sm font-medium text-slate-700">{label}</td>
                  <td className="px-5 py-3.5 text-center">
                    <button
                      onClick={() => toggle(key, enabled)}
                      disabled={toggling === key}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        enabled
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {toggling === key ? (
                        <Spinner size={16} className="animate-spin" />
                      ) : enabled ? (
                        <ToggleRight size={20} />
                      ) : (
                        <ToggleLeft size={20} />
                      )}
                      {enabled ? 'Habilitado' : 'Deshabilitado'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
