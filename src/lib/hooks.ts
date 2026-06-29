import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Animal, MilkProduction, Vaccine, Crop, FishPond } from './supabase';

export interface DashboardStats {
  totalAnimals: number;
  milkToday: number;
  pendingVaccines: number;
  activeCrops: number;
  activePonds: number;
  speciesBreakdown: { species: string; count: number }[];
  cattleBreakdown: { category: string; count: number }[];
  recentMilk: { date: string; total: number }[];
}

export function useDashboardStats(): { stats: DashboardStats | null; loading: boolean } {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const today = new Date().toISOString().slice(0, 10);

      const [
        animalsRes,
        milkTodayRes,
        vaccinesRes,
        cropsRes,
        pondsRes,
        speciesRes,
        weekMilkRes,
      ] = await Promise.all([
        supabase.from('animals').select('id', { count: 'exact', head: true }).eq('active', true),
        supabase.from('milk_production').select('total_liters').eq('date', today),
        supabase.from('vaccines').select('id', { count: 'exact', head: true }).eq('status', 'pendiente'),
        supabase.from('crops').select('id', { count: 'exact', head: true }).eq('status', 'activo'),
        supabase.from('fish_farming').select('id', { count: 'exact', head: true }).eq('status', 'activo'),
        supabase.from('animals').select('species,category'),
        supabase
          .from('milk_production')
          .select('date,total_liters')
          .order('date', { ascending: true })
          .gte('date', new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)),
      ]);

      if (cancelled) return;

      const milkToday = (milkTodayRes.data ?? []).reduce((s, r) => s + (r.total_liters ?? 0), 0);
      const speciesMap = new Map<string, number>();
      const cattleMap = new Map<string, number>();
      for (const a of (speciesRes.data as Animal[] | null) ?? []) {
        speciesMap.set(a.species, (speciesMap.get(a.species) ?? 0) + 1);
        if (a.category) {
          cattleMap.set(a.category, (cattleMap.get(a.category) ?? 0) + 1);
        }
      }
      const speciesBreakdown = Array.from(speciesMap.entries())
        .map(([species, count]) => ({ species, count }))
        .sort((a, b) => b.count - a.count);
      const cattleBreakdown = Array.from(cattleMap.entries())
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => a.category.localeCompare(b.category));

      const dayMap = new Map<string, number>();
      for (const r of (weekMilkRes.data as MilkProduction[] | null) ?? []) {
        dayMap.set(r.date, (dayMap.get(r.date) ?? 0) + (r.total_liters ?? 0));
      }
      const recentMilk = Array.from(dayMap.entries())
        .map(([date, total]) => ({ date, total }))
        .sort((a, b) => a.date.localeCompare(b.date));

      setStats({
        totalAnimals: animalsRes.count ?? 0,
        milkToday,
        pendingVaccines: vaccinesRes.count ?? 0,
        activeCrops: cropsRes.count ?? 0,
        activePonds: pondsRes.count ?? 0,
        speciesBreakdown,
        cattleBreakdown,
        recentMilk,
      });
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { stats, loading };
}

export type { Animal, MilkProduction, Vaccine, Crop, FishPond };
