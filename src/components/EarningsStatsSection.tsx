import React, { useState, useMemo } from 'react';
import { Order } from '../types/database';
import {
  TrendingUp, DollarSign, Calendar, CalendarDays, BarChart3,
  X, ChevronDown, Wallet, Eye
} from 'lucide-react';

export type DateFilterType =
  | 'this_month'
  | 'last_month'
  | 'all_time'
  | 'custom_month'
  | 'custom_date'
  | 'custom_range';

interface EarningsStatsSectionProps {
  orders: Order[];
  onPeriodChange?: (range: { start: Date; end: Date } | null, description: string) => void;
  syncWithTable: boolean;
  onToggleSyncWithTable: (val: boolean) => void;
  totalFilteredInTableCount?: number;
}

export interface MonthlyBreakdownItem {
  monthKey: string; // YYYY-MM
  label: string;
  year: number;
  month: number;
  ordersCount: number;
  deliveredCount: number;
  inProgressCount: number;
  readyCount: number;
  totalSold: number;
  totalCollected: number;
  pendingCollection: number;
  collectionRate: number;
}

// Helper to safely parse local date from "YYYY-MM-DD"
const parseLocalDate = (dateStr: string, endOfDay = false): Date => {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (endOfDay) {
    return new Date(y, m - 1, d, 23, 59, 59, 999);
  }
  return new Date(y, m - 1, d, 0, 0, 0, 0);
};

// Helper to capitalize first letter
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const EarningsStatsSection: React.FC<EarningsStatsSectionProps> = ({
  orders,
  onPeriodChange,
  syncWithTable,
  onToggleSyncWithTable,
  totalFilteredInTableCount
}) => {
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Filter State
  const [filterType, setFilterType] = useState<DateFilterType>('this_month');
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [rangeStart, setRangeStart] = useState<string>(`${currentMonthKey}-01`);
  const [rangeEnd, setRangeEnd] = useState<string>(todayStr);

  // Custom picker expander & Monthly Breakdown Modal state
  const [showCustomPicker, setShowCustomPicker] = useState<boolean>(false);
  const [isMonthlyModalOpen, setIsMonthlyModalOpen] = useState<boolean>(false);

  // Calculate Active Date Range & Label
  const { dateRange, periodDescription } = useMemo(() => {
    const current = new Date();

    if (filterType === 'this_month') {
      const start = new Date(current.getFullYear(), current.getMonth(), 1, 0, 0, 0, 0);
      const end = new Date(current.getFullYear(), current.getMonth() + 1, 0, 23, 59, 59, 999);
      const monthName = capitalize(current.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }));
      return {
        dateRange: { start, end },
        periodDescription: `Este mes (${monthName})`
      };
    }

    if (filterType === 'last_month') {
      const start = new Date(current.getFullYear(), current.getMonth() - 1, 1, 0, 0, 0, 0);
      const end = new Date(current.getFullYear(), current.getMonth(), 0, 23, 59, 59, 999);
      const monthName = capitalize(start.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }));
      return {
        dateRange: { start, end },
        periodDescription: `Mes pasado (${monthName})`
      };
    }

    if (filterType === 'all_time') {
      return {
        dateRange: null,
        periodDescription: 'Todos los tiempos'
      };
    }

    if (filterType === 'custom_month') {
      if (!selectedMonth) {
        return { dateRange: null, periodDescription: 'Mes no seleccionado' };
      }
      const [year, month] = selectedMonth.split('-').map(Number);
      const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
      const end = new Date(year, month, 0, 23, 59, 59, 999);
      const monthName = capitalize(start.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }));
      return {
        dateRange: { start, end },
        periodDescription: `Mes: ${monthName}`
      };
    }

    if (filterType === 'custom_date') {
      if (!selectedDate) {
        return { dateRange: null, periodDescription: 'Fecha no seleccionada' };
      }
      const start = parseLocalDate(selectedDate, false);
      const end = parseLocalDate(selectedDate, true);
      const formattedDate = start.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
      return {
        dateRange: { start, end },
        periodDescription: `Día: ${formattedDate}`
      };
    }

    if (filterType === 'custom_range') {
      if (!rangeStart || !rangeEnd) {
        return { dateRange: null, periodDescription: 'Rango no seleccionado' };
      }
      const start = parseLocalDate(rangeStart, false);
      const end = parseLocalDate(rangeEnd, true);
      const startFmt = start.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
      const endFmt = end.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
      return {
        dateRange: { start, end },
        periodDescription: `${startFmt} — ${endFmt}`
      };
    }

    return { dateRange: null, periodDescription: 'Todos los tiempos' };
  }, [filterType, selectedMonth, selectedDate, rangeStart, rangeEnd]);

  // Notify parent of active date range so table can be synced if desired
  React.useEffect(() => {
    if (onPeriodChange) {
      onPeriodChange(dateRange, periodDescription);
    }
  }, [dateRange, periodDescription, onPeriodChange]);

  // Compute Orders in Active Period
  const periodOrders = useMemo(() => {
    if (!dateRange) return orders;
    return orders.filter(o => {
      const dateStr = o.reception_date || o.created_at;
      if (!dateStr) return false;
      const orderTime = new Date(dateStr).getTime();
      return orderTime >= dateRange.start.getTime() && orderTime <= dateRange.end.getTime();
    });
  }, [orders, dateRange]);

  // KPIs for Active Period
  const kpiStats = useMemo(() => {
    let totalSold = 0;
    let totalCollected = 0;
    let pendingCollection = 0;
    let inProgressCount = 0;
    let readyCount = 0;
    let deliveredCount = 0;

    periodOrders.forEach(o => {
      if (o.status === 'cancelled') return;

      totalSold += o.total_amount;

      if (o.payment_status === 'paid') {
        totalCollected += o.total_amount;
      } else {
        const paid = o.paid_amount || 0;
        totalCollected += paid;
        pendingCollection += Math.max(0, o.total_amount - paid);
      }

      if (o.status === 'in_progress') inProgressCount++;
      if (o.status === 'ready') readyCount++;
      if (o.status === 'delivered') deliveredCount++;
    });

    const collectionRate = totalSold > 0 ? Math.round((totalCollected / totalSold) * 100) : 0;
    const ordersCount = periodOrders.length;

    // Count today's orders
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const ordersToday = orders.filter(o => o.reception_date && o.reception_date.slice(0, 10) === todayPrefix).length;

    return {
      totalSold,
      totalCollected,
      pendingCollection,
      ordersCount,
      ordersToday,
      inProgressCount,
      readyCount,
      deliveredCount,
      collectionRate
    };
  }, [periodOrders, orders]);

  // Monthly Breakdown Aggregator (All recorded months)
  const monthlyBreakdown = useMemo<MonthlyBreakdownItem[]>(() => {
    const map = new Map<string, Order[]>();

    // Ensure current month and last month always exist in list even if 0 orders
    const curMonthKey = currentMonthKey;
    map.set(curMonthKey, []);

    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthKey = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;
    map.set(prevMonthKey, []);

    orders.forEach(o => {
      const dateStr = o.reception_date || o.created_at;
      if (!dateStr) return;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(o);
    });

    const result: MonthlyBreakdownItem[] = [];

    map.forEach((orderList, key) => {
      const [year, month] = key.split('-').map(Number);
      const d = new Date(year, month - 1, 1);
      const label = capitalize(d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }));

      let totalSold = 0;
      let totalCollected = 0;
      let pendingCollection = 0;
      let inProgressCount = 0;
      let readyCount = 0;
      let deliveredCount = 0;

      orderList.forEach(o => {
        if (o.status === 'cancelled') return;
        totalSold += o.total_amount;
        if (o.payment_status === 'paid') {
          totalCollected += o.total_amount;
        } else {
          const paid = o.paid_amount || 0;
          totalCollected += paid;
          pendingCollection += Math.max(0, o.total_amount - paid);
        }

        if (o.status === 'in_progress') inProgressCount++;
        if (o.status === 'ready') readyCount++;
        if (o.status === 'delivered') deliveredCount++;
      });

      const collectionRate = totalSold > 0 ? Math.round((totalCollected / totalSold) * 100) : 0;

      result.push({
        monthKey: key,
        label,
        year,
        month,
        ordersCount: orderList.length,
        deliveredCount,
        inProgressCount,
        readyCount,
        totalSold,
        totalCollected,
        pendingCollection,
        collectionRate
      });
    });

    // Sort descending (most recent month first)
    result.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
    return result;
  }, [orders, currentMonthKey, now]);

  // Handler for quickly selecting a month from the monthly breakdown modal
  const handleSelectMonthFromModal = (monthKey: string) => {
    setSelectedMonth(monthKey);
    setFilterType('custom_month');
    setShowCustomPicker(false);
    setIsMonthlyModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Filter & Period Control Bar */}
      <div className="bg-dark-900 border border-dark-700/80 rounded-2xl p-3.5 sm:p-4 shadow-lg transition-all">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          
          {/* Section Title & Dynamic Active Description */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-2 bg-gold-500/10 border border-gold-500/20 rounded-xl text-gold-400 shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  Estadísticas y Ganancias
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-dark-950 text-gold-400 border border-gold-500/30">
                  <Calendar className="w-3 h-3 text-gold-400" />
                  {periodDescription}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {periodOrders.length} pedido{periodOrders.length === 1 ? '' : 's'} en el período seleccionado
              </p>
            </div>
          </div>

          {/* Minimalist Controls Group */}
          <div className="flex items-center flex-wrap gap-2">
            
            {/* Quick Segmented Control */}
            <div className="inline-flex bg-dark-950 p-1 rounded-xl border border-dark-700/80">
              <button
                type="button"
                onClick={() => {
                  setFilterType('this_month');
                  setShowCustomPicker(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterType === 'this_month'
                    ? 'bg-gold-500/20 text-gold-300 border border-gold-500/40 shadow-gold-glow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Este Mes
              </button>

              <button
                type="button"
                onClick={() => {
                  setFilterType('last_month');
                  setShowCustomPicker(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterType === 'last_month'
                    ? 'bg-gold-500/20 text-gold-300 border border-gold-500/40 shadow-gold-glow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Mes Pasado
              </button>

              <button
                type="button"
                onClick={() => {
                  setFilterType('all_time');
                  setShowCustomPicker(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterType === 'all_time'
                    ? 'bg-gold-500/20 text-gold-300 border border-gold-500/40 shadow-gold-glow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Todos
              </button>

              <button
                type="button"
                onClick={() => setShowCustomPicker(prev => !prev)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  ['custom_month', 'custom_date', 'custom_range'].includes(filterType) || showCustomPicker
                    ? 'bg-gold-500/20 text-gold-300 border border-gold-500/40 shadow-gold-glow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Seleccionar mes, fecha o rango en calendario"
              >
                <CalendarDays className="w-3.5 h-3.5 text-gold-400" />
                <span>Calendario</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${showCustomPicker ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Monthly History Modal Trigger */}
            <button
              type="button"
              onClick={() => setIsMonthlyModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-dark-950 hover:bg-dark-800 border border-gold-500/30 text-gold-400 hover:text-gold-300 rounded-xl text-xs font-semibold transition-all"
              title="Ver desglose y comparación de ganancias por mes"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Ganancias por Mes</span>
            </button>

          </div>

        </div>

        {/* Expandable Custom Calendar Sub-bar */}
        {showCustomPicker && (
          <div className="mt-3.5 pt-3 border-t border-dark-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 animate-fadeIn">
            
            {/* Custom Mode Tabs */}
            <div className="flex items-center gap-1.5 bg-dark-950 p-1 rounded-xl border border-dark-700">
              <button
                type="button"
                onClick={() => setFilterType('custom_month')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  filterType === 'custom_month'
                    ? 'bg-gold-500/20 text-gold-300 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Mes específico
              </button>
              <button
                type="button"
                onClick={() => setFilterType('custom_date')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  filterType === 'custom_date'
                    ? 'bg-gold-500/20 text-gold-300 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Fecha exacta
              </button>
              <button
                type="button"
                onClick={() => setFilterType('custom_range')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  filterType === 'custom_range'
                    ? 'bg-gold-500/20 text-gold-300 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Rango de fechas
              </button>
            </div>

            {/* Inputs Container */}
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              {filterType === 'custom_month' && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400 font-medium">Seleccionar mes:</span>
                  <div className="relative">
                    <input
                      type="month"
                      value={selectedMonth}
                      onChange={e => setSelectedMonth(e.target.value)}
                      className="bg-dark-950 border border-dark-700 focus:border-gold-400 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-medium outline-none transition-all [color-scheme:dark]"
                    />
                  </div>
                </div>
              )}

              {filterType === 'custom_date' && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400 font-medium">Seleccionar día:</span>
                  <div className="relative">
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={e => setSelectedDate(e.target.value)}
                      className="bg-dark-950 border border-dark-700 focus:border-gold-400 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-medium outline-none transition-all [color-scheme:dark]"
                    />
                  </div>
                </div>
              )}

              {filterType === 'custom_range' && (
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Desde:</span>
                    <input
                      type="date"
                      value={rangeStart}
                      onChange={e => setRangeStart(e.target.value)}
                      className="bg-dark-950 border border-dark-700 focus:border-gold-400 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 font-medium outline-none [color-scheme:dark]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Hasta:</span>
                    <input
                      type="date"
                      value={rangeEnd}
                      onChange={e => setRangeEnd(e.target.value)}
                      className="bg-dark-950 border border-dark-700 focus:border-gold-400 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 font-medium outline-none [color-scheme:dark]"
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowCustomPicker(false)}
                className="p-1.5 text-slate-500 hover:text-slate-300 rounded-lg hover:bg-dark-800 transition-colors ml-auto md:ml-0"
                title="Cerrar selector"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

          </div>
        )}

        {/* Sync with Orders Table Toggle Checkbox */}
        <div className="mt-3 pt-2.5 border-t border-dark-800/80 flex items-center justify-between text-xs text-slate-400">
          <label className="flex items-center gap-2 cursor-pointer select-none hover:text-slate-200 transition-colors">
            <input
              type="checkbox"
              checked={syncWithTable}
              onChange={e => onToggleSyncWithTable(e.target.checked)}
              className="w-3.5 h-3.5 accent-gold-500 rounded cursor-pointer"
            />
            <span>Filtrar también la lista de pedidos con este período</span>
          </label>

          {syncWithTable && totalFilteredInTableCount !== undefined && (
            <span className="text-[11px] text-slate-500">
              Mostrando <span className="text-gold-400 font-semibold">{totalFilteredInTableCount}</span> pedido{totalFilteredInTableCount === 1 ? '' : 's'} en la tabla
            </span>
          )}
        </div>

      </div>

      {/* Dynamic Financial KPI Cards Grid (Spacious 3-Column Minimalist Layout) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5">
        
        {/* Card 1: Ganancia Real Cobrada (Hero Card) */}
        <div className="bg-gradient-to-b from-dark-900 to-dark-950 border border-gold-500/40 hover:border-gold-500/60 rounded-2xl p-4 sm:p-5 space-y-1.5 shadow-gold-glow-sm relative transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold-400 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-gold-400" /> Ganancia Cobrada
            </span>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Recibido</span>
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-gold-400 font-mono tracking-tight">
            ${kpiStats.totalCollected.toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-400">
            Ingreso real en caja o transferencias bancarias
          </p>
        </div>

        {/* Card 2: Total Vendido / Facturación */}
        <div className="bg-dark-900 border border-dark-700/80 hover:border-slate-600 rounded-2xl p-4 sm:p-5 space-y-1.5 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-slate-400" /> Total Vendido
            </span>
            <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 font-mono">
              {kpiStats.collectionRate}% cobrado
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">
            ${kpiStats.totalSold.toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-400">
            Facturación global en el período seleccionado
          </p>
        </div>

        {/* Card 3: Por Cobrar */}
        <div className="bg-dark-900 border border-amber-500/30 hover:border-amber-500/50 rounded-2xl p-4 sm:p-5 space-y-1.5 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-amber-400" /> Por Cobrar
            </span>
            {kpiStats.pendingCollection > 0 ? (
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                Pendiente
              </span>
            ) : (
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                Al día
              </span>
            )}
          </div>
          <p className="text-2xl sm:text-3xl font-black text-amber-400 font-mono tracking-tight">
            ${kpiStats.pendingCollection.toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-400">
            Saldo por liquidar al entregar pedidos
          </p>
        </div>

      </div>

      {/* Modal: Desglose de Ganancias por Mes */}
      {isMonthlyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-dark-900 border border-gold-500/30 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-dark-800 flex items-center justify-between bg-dark-950/70">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gold-500/10 border border-gold-500/30 rounded-xl text-gold-400">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    Ganancias por Mes
                  </h3>
                  <p className="text-xs text-slate-400">
                    Historial de ingresos reales, pedidos y saldos pendientes mes a mes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMonthlyModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-dark-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content / Month List */}
            <div className="p-5 overflow-y-auto space-y-3.5 flex-1 divide-y divide-dark-800">
              {monthlyBreakdown.map(item => {
                const isCurrentMonth = item.monthKey === currentMonthKey;
                const isSelectedInView = filterType === 'custom_month' && selectedMonth === item.monthKey;

                return (
                  <div
                    key={item.monthKey}
                    className="pt-3.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                  >
                    {/* Month Name & Badge */}
                    <div className="space-y-1 sm:w-1/3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-100 group-hover:text-gold-400 transition-colors">
                          {item.label}
                        </span>
                        {isCurrentMonth && (
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-gold-500/20 text-gold-400 border border-gold-500/30">
                            Mes actual
                          </span>
                        )}
                        {isSelectedInView && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                            Activo
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {item.ordersCount} pedido{item.ordersCount === 1 ? '' : 's'} · {item.deliveredCount} entregados
                      </p>
                    </div>

                    {/* Financial Figures */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-4 text-left sm:text-right flex-1">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase block font-semibold">Cobrado</span>
                        <span className="text-xs sm:text-sm font-black text-gold-400 font-mono">
                          ${item.totalCollected.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase block font-semibold">Total Vendido</span>
                        <span className="text-xs sm:text-sm font-bold text-slate-200 font-mono">
                          ${item.totalSold.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase block font-semibold">Por Cobrar</span>
                        <span className="text-xs sm:text-sm font-bold text-amber-400 font-mono">
                          ${item.pendingCollection.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Action button */}
                    <div className="sm:w-auto shrink-0 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSelectMonthFromModal(item.monthKey)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-dark-950 hover:bg-gold-500/20 text-slate-300 hover:text-gold-300 border border-dark-700 hover:border-gold-500/40 transition-all"
                      >
                        <Eye className="w-3.5 h-3.5 text-gold-400" />
                        <span>Ver este mes</span>
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-dark-800 bg-dark-950/70 flex items-center justify-between text-xs text-slate-400">
              <span>{monthlyBreakdown.length} meses registrados en el historial</span>
              <button
                type="button"
                onClick={() => setIsMonthlyModalOpen(false)}
                className="px-4 py-2 bg-dark-800 hover:bg-dark-700 text-slate-200 rounded-xl font-medium transition-colors"
              >
                Cerrar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
