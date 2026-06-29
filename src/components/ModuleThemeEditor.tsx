import { useState, useEffect } from 'react';
import {
  LayoutDashboard, PawPrint, Droplets, Syringe, Pill, Package,
  Wrench, Sprout, Fish, Activity, Stethoscope, FileText, Users,
  Settings as SettingsIcon, Sliders, Check, Loader2, RotateCcw,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { supabase, ModuleTheme } from '../lib/supabase';
import { useModuleThemes, ModuleKey, DEFAULT_THEME } from '../lib/moduleThemes';
import { Button, Field, TextInput } from './ui';

const MODULE_LIST: { key: ModuleKey; label: string; icon: React.ReactNode }[] = [
  { key: 'dashboard', label: 'Inicio', icon: <LayoutDashboard size={18} /> },
  { key: 'animals', label: 'Animales', icon: <PawPrint size={18} /> },
  { key: 'milk', label: 'Produccion de Leche', icon: <Droplets size={18} /> },
  { key: 'vaccines', label: 'Vacunas', icon: <Syringe size={18} /> },
  { key: 'medications', label: 'Medicamentos', icon: <Pill size={18} /> },
  { key: 'inputs', label: 'Insumos', icon: <Package size={18} /> },
  { key: 'equipment', label: 'Equipos', icon: <Wrench size={18} /> },
  { key: 'crops', label: 'Cultivos', icon: <Sprout size={18} /> },
  { key: 'fish', label: 'Piscicultura', icon: <Fish size={18} /> },
  { key: 'activities', label: 'Actividades', icon: <Activity size={18} /> },
  { key: 'diseases', label: 'Enfermedades', icon: <Stethoscope size={18} /> },
  { key: 'reports', label: 'Reportes', icon: <FileText size={18} /> },
  { key: 'users', label: 'Usuarios', icon: <Users size={18} /> },
  { key: 'settings', label: 'Configuracion', icon: <SettingsIcon size={18} /> },
];

const RADIUS_PRESETS = [
  { label: 'Cuadrado', value: '0rem' },
  { label: 'Suave', value: '0.5rem' },
  { label: 'Redondo', value: '1rem' },
  { label: 'Muy redondo', value: '1.5rem' },
];

const SHADOW_PRESETS = [
  { label: 'Sin sombra', value: 'none' },
  { label: 'Ligera', value: 'sm' },
  { label: 'Media', value: 'md' },
  { label: 'Fuerte', value: 'lg' },
];

const DENSITY_PRESETS = [
  { label: 'Compacto', value: 'compact' },
  { label: 'Normal', value: 'normal' },
  { label: 'Amplio', value: 'comfortable' },
];

const GRID_PRESETS = [
  { label: '2 columnas', value: '2' },
  { label: '3 columnas', value: '3' },
  { label: '4 columnas', value: '4' },
  { label: '5 columnas', value: '5' },
  { label: '6 columnas', value: '6' },
];

const COLOR_PRESETS = [
  '#059669', '#2563eb', '#4f46e5', '#d97706',
  '#dc2626', '#db2777', '#7c3aed', '#0891b2',
  '#65a30d', '#ea580c', '#0d9488', '#475569',
];

export function ModuleThemeEditor() {
  const { themes, getTheme, updateTheme, refresh } = useModuleThemes();
  const { user } = useAuth();
  const [selectedModule, setSelectedModule] = useState<ModuleKey>('dashboard');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const theme = getTheme(selectedModule);

  const updateField = <K extends keyof ModuleTheme>(key: K, value: ModuleTheme[K]) => {
    updateTheme(selectedModule, { [key]: value });
    setSaved(false);
  };

  const save = async () => {
    if (!user?.id) return;

    setSaving(true);
    const t = getTheme(selectedModule);
    const payload = {
      module_key: selectedModule,
      card_radius: t.card_radius,
      card_padding: t.card_padding,
      card_border_color: t.card_border_color,
      card_bg_color: t.card_bg_color,
      card_shadow: t.card_shadow,
      grid_columns: t.grid_columns,
      grid_gap: t.grid_gap,
      heading_size: t.heading_size,
      heading_color: t.heading_color,
      body_text_size: t.body_text_size,
      body_text_color: t.body_text_color,
      accent_color: t.accent_color,
      table_header_bg: t.table_header_bg,
      table_row_hover_bg: t.table_row_hover_bg,
      density: t.density,
      updated_by: user.id,
    };

    try {
      if (t.id) {
        const { error } = await supabase.from('module_themes').update(payload).eq('id', t.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('module_themes').insert(payload);
        if (error) throw error;
      }
      setSaved(true);
      refresh();
    } catch (error) {
      console.error('Error saving module theme:', error);
      setSaved(false);
    } finally {
      setSaving(false);
    }
  };

  const resetModule = async () => {
    updateTheme(selectedModule, {
      ...DEFAULT_THEME,
      module_key: selectedModule,
      id: theme.id,
      updated_at: theme.updated_at,
      updated_by: theme.updated_by,
    });
    setSaved(false);
  };

  const applyToAll = async () => {
    if (!user?.id) return;

    setSaving(true);
    const t = getTheme(selectedModule);
    const allThemes = MODULE_LIST.map((m) => ({
      module_key: m.key,
      card_radius: t.card_radius,
      card_padding: t.card_padding,
      card_border_color: t.card_border_color,
      card_bg_color: t.card_bg_color,
      card_shadow: t.card_shadow,
      grid_columns: t.grid_columns,
      grid_gap: t.grid_gap,
      heading_size: t.heading_size,
      heading_color: t.heading_color,
      body_text_size: t.body_text_size,
      body_text_color: t.body_text_color,
      accent_color: t.accent_color,
      table_header_bg: t.table_header_bg,
      table_row_hover_bg: t.table_row_hover_bg,
      density: t.density,
      updated_by: user.id,
    }));

    try {
      for (const payload of allThemes) {
        const existing = themes[payload.module_key];
        if (existing?.id) {
          const { error } = await supabase.from('module_themes').update(payload).eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('module_themes').insert(payload);
          if (error) throw error;
        }
      }
      setSaved(true);
      refresh();
    } catch (error) {
      console.error('Error applying module theme to all modules:', error);
      setSaved(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Sliders size={24} /> Diseno por Modulo
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Personaliza el diseno de cada modulo individualmente: colores, formas, tamaños, ubicaciones
        </p>
      </div>

      {/* Module selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-600 mb-3">Selecciona un modulo para personalizar:</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
          {MODULE_LIST.map((m) => (
            <button
              key={m.key}
              onClick={() => { setSelectedModule(m.key); setSaved(false); }}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                selectedModule === m.key
                  ? 'border-emerald-500 bg-emerald-50'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <span className={selectedModule === m.key ? 'text-emerald-600' : 'text-slate-500'}>
                {m.icon}
              </span>
              <span className={`text-xs font-medium text-center ${selectedModule === m.key ? 'text-emerald-700' : 'text-slate-600'}`}>
                {m.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Live preview */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h3 className="text-sm font-semibold text-slate-500 uppercase mb-4">Vista previa del modulo: {MODULE_LIST.find(m => m.key === selectedModule)?.label}</h3>
        <div
          style={{
            borderRadius: theme.card_radius,
            backgroundColor: theme.card_bg_color,
            border: `1px solid ${theme.card_border_color}`,
            padding: theme.density === 'compact' ? '0.75rem' : theme.density === 'comfortable' ? '2rem' : theme.card_padding,
            boxShadow: theme.card_shadow === 'none' ? 'none' : theme.card_shadow === 'sm' ? '0 1px 2px rgb(0 0 0 / 0.05)' : theme.card_shadow === 'md' ? '0 4px 6px rgb(0 0 0 / 0.1)' : '0 10px 15px rgb(0 0 0 / 0.1)',
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h4 style={{ fontSize: theme.heading_size, color: theme.heading_color, fontWeight: 700 }}>
              {MODULE_LIST.find(m => m.key === selectedModule)?.label}
            </h4>
            <button
              style={{
                backgroundColor: theme.accent_color,
                borderRadius: theme.card_radius,
                fontSize: theme.body_text_size,
              }}
              className="px-4 py-2 text-white font-medium"
            >
              Nuevo
            </button>
          </div>
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${theme.grid_columns}, minmax(0, 1fr))`,
              gap: theme.density === 'compact' ? '0.5rem' : theme.density === 'comfortable' ? '1.5rem' : theme.grid_gap,
            }}
          >
            {[1, 2, 3, 4].slice(0, parseInt(theme.grid_columns)).map((i) => (
              <div
                key={i}
                style={{
                  borderRadius: theme.card_radius,
                  border: `1px solid ${theme.card_border_color}`,
                  padding: '1rem',
                  backgroundColor: '#fff',
                }}
              >
                <div
                  style={{
                    borderRadius: theme.card_radius,
                    backgroundColor: theme.accent_color,
                    width: '2.5rem',
                    height: '2.5rem',
                  }}
                  className="mb-2"
                />
                <p style={{ fontSize: theme.body_text_size, color: theme.body_text_color }}>
                  Elemento {i}
                </p>
                <p style={{ fontSize: theme.heading_size, color: theme.heading_color, fontWeight: 700 }} className="mt-1">
                  1,2{i}0
                </p>
              </div>
            ))}
          </div>
          {/* Table preview */}
          <div className="mt-4 overflow-hidden" style={{ borderRadius: theme.card_radius, border: `1px solid ${theme.card_border_color}` }}>
            <table className="w-full">
              <thead>
                <tr style={{ backgroundColor: theme.table_header_bg }}>
                  <th className="text-left px-4 py-2 text-xs font-semibold uppercase" style={{ color: theme.body_text_color }}>Columna</th>
                  <th className="text-left px-4 py-2 text-xs font-semibold uppercase" style={{ color: theme.body_text_color }}>Valor</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ backgroundColor: '#fff' }}>
                  <td className="px-4 py-2 text-sm" style={{ color: theme.heading_color }}>Dato A</td>
                  <td className="px-4 py-2 text-sm" style={{ color: theme.body_text_color }}>100</td>
                </tr>
                <tr style={{ backgroundColor: theme.table_row_hover_bg }}>
                  <td className="px-4 py-2 text-sm" style={{ color: theme.heading_color }}>Dato B</td>
                  <td className="px-4 py-2 text-sm" style={{ color: theme.body_text_color }}>200</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Card styling */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Cajones / Tarjetas</h3>
          <div className="space-y-4">
            <Field label="Forma (bordes redondeados)">
              <div className="grid grid-cols-4 gap-2">
                {RADIUS_PRESETS.map((r) => (
                  <button
                    key={r.value}
                    onClick={() => updateField('card_radius', r.value)}
                    className={`p-2 text-center border-2 transition-all ${theme.card_radius === r.value ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200'}`}
                    style={{ borderRadius: r.value }}
                  >
                    <span className="text-xs font-medium text-slate-600">{r.label}</span>
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Color de borde">
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={theme.card_border_color}
                  onChange={(e) => updateField('card_border_color', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer"
                />
                <TextInput
                  value={theme.card_border_color}
                  onChange={(e) => updateField('card_border_color', e.target.value)}
                  className="flex-1"
                />
              </div>
            </Field>

            <Field label="Color de fondo">
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={theme.card_bg_color}
                  onChange={(e) => updateField('card_bg_color', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer"
                />
                <TextInput
                  value={theme.card_bg_color}
                  onChange={(e) => updateField('card_bg_color', e.target.value)}
                  className="flex-1"
                />
              </div>
            </Field>

            <Field label="Sombra">
              <div className="grid grid-cols-4 gap-2">
                {SHADOW_PRESETS.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => updateField('card_shadow', s.value)}
                    className={`p-2 text-xs font-medium border-2 rounded-lg transition-all ${theme.card_shadow === s.value ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600'}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Densidad (tamaño de cajones)">
              <div className="grid grid-cols-3 gap-2">
                {DENSITY_PRESETS.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => updateField('density', d.value as ModuleTheme['density'])}
                    className={`p-2.5 text-xs font-medium border-2 rounded-lg transition-all ${theme.density === d.value ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600'}`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        </div>

        {/* Layout & Typography */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Ubicacion y Texto</h3>
          <div className="space-y-4">
            <Field label="Columnas del grid">
              <div className="grid grid-cols-5 gap-2">
                {GRID_PRESETS.map((g) => (
                  <button
                    key={g.value}
                    onClick={() => updateField('grid_columns', g.value)}
                    className={`p-2 text-xs font-medium border-2 rounded-lg transition-all ${theme.grid_columns === g.value ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600'}`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Espacio entre cajones">
              <div className="flex gap-2 items-center">
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.25"
                  value={theme.grid_gap.replace('rem', '')}
                  onChange={(e) => updateField('grid_gap', `${e.target.value}rem`)}
                  className="flex-1"
                />
                <span className="text-sm text-slate-600 w-12">{theme.grid_gap}</span>
              </div>
            </Field>

            <Field label="Color de acento (botones, iconos)">
              <div className="flex gap-2 flex-wrap mb-2">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    onClick={() => updateField('accent_color', c)}
                    className={`w-8 h-8 rounded-lg border-2 transition-all ${theme.accent_color === c ? 'border-slate-800 scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={theme.accent_color}
                  onChange={(e) => updateField('accent_color', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer"
                />
                <TextInput
                  value={theme.accent_color}
                  onChange={(e) => updateField('accent_color', e.target.value)}
                  className="flex-1"
                />
              </div>
            </Field>

            <Field label="Tamaño de titulos">
              <div className="flex gap-2 items-center">
                <input
                  type="range"
                  min="1"
                  max="2.5"
                  step="0.125"
                  value={theme.heading_size.replace('rem', '')}
                  onChange={(e) => updateField('heading_size', `${e.target.value}rem`)}
                  className="flex-1"
                />
                <span className="text-sm text-slate-600 w-12">{theme.heading_size}</span>
              </div>
            </Field>

            <Field label="Color de titulos">
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={theme.heading_color}
                  onChange={(e) => updateField('heading_color', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer"
                />
                <TextInput
                  value={theme.heading_color}
                  onChange={(e) => updateField('heading_color', e.target.value)}
                  className="flex-1"
                />
              </div>
            </Field>

            <Field label="Color de texto del cuerpo">
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={theme.body_text_color}
                  onChange={(e) => updateField('body_text_color', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer"
                />
                <TextInput
                  value={theme.body_text_color}
                  onChange={(e) => updateField('body_text_color', e.target.value)}
                  className="flex-1"
                />
              </div>
            </Field>

            <Field label="Color de encabezado de tabla">
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={theme.table_header_bg}
                  onChange={(e) => updateField('table_header_bg', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer"
                />
                <TextInput
                  value={theme.table_header_bg}
                  onChange={(e) => updateField('table_header_bg', e.target.value)}
                  className="flex-1"
                />
              </div>
            </Field>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3 justify-end">
        <Button variant="secondary" onClick={resetModule}>
          <RotateCcw size={18} className="mr-2" /> Restablecer este modulo
        </Button>
        <Button variant="secondary" onClick={applyToAll} disabled={saving}>
          Aplicar a todos los modulos
        </Button>
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 size={18} className="mr-2 animate-spin" /> : saved ? <Check size={18} className="mr-2" /> : null}
          {saving ? 'Guardando...' : saved ? 'Guardado' : 'Guardar este modulo'}
        </Button>
      </div>
    </div>
  );
}
