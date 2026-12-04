"use client";

// ============================================================
// COMPONENTE: IncomeTable — Historial de Ingresos Diarios
// components/dashboard/IncomeTable.tsx
// ============================================================

import { useState, useTransition, useMemo, useEffect } from "react";
import { eliminarIngresoAction } from "@/app/actions/ingresos";
import type { IngresoUnidad } from "@/lib/types";
import {
  TrendingUp,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  FileText,
  Loader2,
  Eye,
  X,
  Smartphone,
  DollarSign,
  Banknote,
  MoreHorizontal,
  Zap,
  Calculator,
  PiggyBank,
  User,
  Receipt,
  Gauge,
} from "lucide-react";

interface IncomeTableProps {
  ingresos: IngresoUnidad[];
  totalBsUsadosCompras?: number;
}

const PAGE_SIZE = 8;

function formatCurrency(amount: number) {
  return (
    "Bs " +
    amount.toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function formatDate(dateStr: string) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ── Modal de detalle de pago ─────────────────────────────────
function DetalleIngresoModal({
  ingreso,
  onClose,
}: {
  ingreso: IngresoUnidad;
  onClose: () => void;
}) {
  const esFraternidad = ingreso.tipo_tabla === "fraternidad" || (ingreso.gastos !== undefined && (ingreso.movi === undefined || ingreso.movi === 0));

  const paymentRows = [
    { label: "Pago Móvil", value: ingreso.pago_movil ?? 0, icon: Smartphone,     color: "text-violet-300",  bg: "bg-violet-500/10",  border: "border-violet-500/20", isUSD: false },
    ...(!esFraternidad ? [{ label: "Movi", value: ingreso.movi ?? 0, icon: Zap, color: "text-blue-300", bg: "bg-blue-500/10", border: "border-blue-500/20", isUSD: false }] : []),
    { label: "Dólares",    value: ingreso.dolares   ?? 0, icon: DollarSign,      color: "text-emerald-300", bg: "bg-emerald-500/10", border: "border-emerald-500/20",  isUSD: true  },
    { label: "Efectivo",   value: ingreso.efectivo  ?? 0, icon: Banknote,        color: "text-teal-300",    bg: "bg-teal-500/10",    border: "border-teal-500/20",   isUSD: false },
    { label: "Otros",      value: ingreso.otros     ?? 0, icon: MoreHorizontal,  color: "text-slate-300",   bg: "bg-slate-500/10",   border: "border-slate-500/20",  isUSD: false },
  ];

  // Monto neto registrado
  const montoNeto = ingreso.monto_ingreso ?? 0;
  const esSinColector = (ingreso.nombre_colector ?? "").trim().toLowerCase() === "sin colector";

  const pagoMovil = ingreso.pago_movil ?? 0;
  const movi = ingreso.movi ?? 0;
  const efectivo = ingreso.efectivo ?? 0;
  const otros = ingreso.otros ?? 0;
  const dolares = ingreso.dolares ?? 0;
  const sumaBsDirectos = pagoMovil + movi + efectivo + otros;

  // Conversión de dólares a Bolívares (usando monto_bs_dolar o deduciéndolo del total registrado)
  let dolaresEnBs = 0;
  let tasaBsDolar = 0;

  if (dolares > 0) {
    if (ingreso.monto_bs_dolar && ingreso.monto_bs_dolar > 0) {
      tasaBsDolar = ingreso.monto_bs_dolar;
      dolaresEnBs = dolares * tasaBsDolar;
    } else {
      // Reconstruir conversión a partir del monto_ingreso registrado
      let factor = 0.7675;
      if (esFraternidad) {
        factor = 0.8125;
      } else if (esSinColector) {
        factor = ingreso.tipo === "Traslado" ? 0.8125 : 0.775;
      }
      const gastosFrat = esFraternidad ? (ingreso.gastos ?? 0) : 0;
      const totalEsperado = montoNeto > 0 ? (montoNeto / factor) + gastosFrat : 0;
      if (totalEsperado > sumaBsDirectos) {
        dolaresEnBs = Math.round((totalEsperado - sumaBsDirectos) * 100) / 100;
        tasaBsDolar = Math.round((dolaresEnBs / dolares) * 100) / 100;
      }
    }
  }

  const baseRecaudado = sumaBsDirectos + dolaresEnBs;

  let totalRecaudado = 0;
  let ahorroUnidad = 0;
  let colector = 0;
  let operador = 0;
  let gastos = 0;

  if (esFraternidad) {
    gastos = ingreso.gastos ?? 0;
    totalRecaudado = baseRecaudado > 0 ? baseRecaudado : (montoNeto > 0 ? (montoNeto / 0.8125) + gastos : 0);
    const baseCalculo = Math.max(0, totalRecaudado - gastos);
    ahorroUnidad = ingreso.ahorro_unidad ?? (baseCalculo * 0.25);
    const remanente = baseCalculo - ahorroUnidad;
    operador = remanente * 0.25;
  } else {
    // Total recaudado bruto: usar suma directa del desglose de pagos incluyendo dólares en Bs
    if (baseRecaudado > 0) {
      totalRecaudado = baseRecaudado;
    } else {
      // Reconstrucción a partir del neto si no hay desglose guardado (registros antiguos):
      const factor = esSinColector ? (ingreso.tipo === "Traslado" ? 0.8125 : 0.775) : 0.7675;
      totalRecaudado = montoNeto > 0 ? montoNeto / factor : 0;
    }

    if (esSinColector) {
      ahorroUnidad = totalRecaudado * 0.25;
      colector = 0;
      // Ruta + Sin Colector → 30%, Traslado + Sin Colector → 25%
      const pctOpSinColector = ingreso.tipo === "Traslado" ? 0.25 : 0.30;
      operador = (totalRecaudado - ahorroUnidad) * pctOpSinColector;
    } else {
      ahorroUnidad = totalRecaudado * 0.25;
      colector = (totalRecaudado - ahorroUnidad) * 0.08;
      operador = (totalRecaudado - ahorroUnidad - colector) * 0.25;
    }
  }

  const ingresoRegistrado = montoNeto || (esFraternidad ? Math.max(0, (totalRecaudado - gastos) - operador) : totalRecaudado - colector - operador);

  const maxVal = Math.max(...paymentRows.map((r) => (r.isUSD ? dolaresEnBs : r.value)), 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      <div
        className="relative z-10 w-full max-w-md max-h-[90vh] flex flex-col rounded-3xl border border-white/10 bg-[#0e0e1a] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow */}
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 h-40 w-40 rounded-full bg-emerald-600/15 blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 ring-1 ring-emerald-500/30">
              <TrendingUp className="h-4 w-4 text-emerald-400" strokeWidth={1.5} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white">{ingreso.concepto}</h2>
                {ingreso.tipo && (
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    ingreso.tipo === "Traslado"
                      ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                      : "border-indigo-500/30 bg-indigo-500/15 text-indigo-300"
                  }`}>
                    {ingreso.tipo}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <CalendarDays className="h-3 w-3" />
                {formatDate(ingreso.fecha)}
                {ingreso.comprobante && (
                  <span className="flex items-center gap-1">
                    · <FileText className="h-3 w-3" /> {ingreso.comprobante}
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Contenido */}
        <div className="px-6 py-5 space-y-3 flex-1 overflow-y-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
            Desglose por forma de pago
          </p>

          {paymentRows.map((row) => {
            const Icon = row.icon;
            const displayBsVal = row.isUSD ? dolaresEnBs : row.value;
            const pct = Math.round((displayBsVal / maxVal) * 100);
            return (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className={`flex items-center gap-2 text-xs ${row.color}`}>
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                    {row.label}
                  </div>
                  <div className="text-right">
                    <span className={`font-mono text-sm font-bold ${row.value > 0 ? row.color : "text-slate-600"}`}>
                      {row.isUSD
                        ? `$ ${row.value.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD`
                        : formatCurrency(row.value)}
                    </span>
                    {row.isUSD && row.value > 0 && dolaresEnBs > 0 && (
                      <p className="text-[11px] font-mono text-emerald-400 font-medium">
                        ≈ {formatCurrency(dolaresEnBs)}
                        {tasaBsDolar > 0 && (
                          <span className="text-slate-500 font-normal ml-1">
                            ({formatCurrency(tasaBsDolar)}/$)
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${row.value > 0 ? row.bg.replace("bg-", "bg-").replace("/10", "/60") : ""}`}
                    style={{ width: displayBsVal > 0 ? `${pct}%` : "0%" }}
                  />
                </div>
              </div>
            );
          })}

          {/* Total Recaudado */}
          <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Calculator className="h-3.5 w-3.5" />
              Total Recaudado
            </div>
            <span className="font-mono text-base font-bold text-emerald-300">
              {formatCurrency(totalRecaudado)}
            </span>
          </div>

          {/* Deducciones calculadas */}
          {esFraternidad ? (
            <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
                <p className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <Receipt className="h-3.5 w-3.5 text-rose-400" /> Gastos
                </p>
                <p className="font-mono font-semibold text-rose-300 text-sm">
                  -{formatCurrency(gastos)}
                </p>
              </div>
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
                <p className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <PiggyBank className="h-3.5 w-3.5 text-blue-400" /> Ahorro Unidad (25%)
                </p>
                <p className="font-mono font-semibold text-blue-300 text-sm">
                  {formatCurrency(ahorroUnidad)}
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                <p className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <User className="h-3.5 w-3.5 text-amber-400" /> Operador (25%)
                </p>
                <p className="font-mono font-semibold text-amber-300 text-sm">
                  {formatCurrency(operador)}
                </p>
                {ingreso.nombre_operador && (
                  <p className="text-[10px] text-slate-500 mt-1 truncate">
                    {ingreso.nombre_operador}
                  </p>
                )}
              </div>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                <p className="flex items-center gap-1.5 text-emerald-400 mb-1">
                  <Banknote className="h-3.5 w-3.5 text-emerald-400" /> Registrado
                </p>
                <p className="font-mono font-semibold text-emerald-300 text-sm">
                  {formatCurrency(ingresoRegistrado)}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
                <p className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <PiggyBank className="h-3.5 w-3.5 text-blue-400" /> Ahorro Unidad (25%)
                </p>
                <p className="font-mono font-semibold text-blue-300 text-sm">
                  {formatCurrency(ahorroUnidad)}
                </p>
              </div>
              <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-3">
                <p className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <User className="h-3.5 w-3.5 text-orange-400" /> Colector ({esSinColector ? "0%" : "8%"})
                </p>
                <p className="font-mono font-semibold text-orange-300 text-sm">
                  {formatCurrency(colector)}
                </p>
                {ingreso.nombre_colector && (
                  <p className="text-[10px] text-slate-500 mt-1 truncate">
                    {ingreso.nombre_colector}
                  </p>
                )}
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                <p className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <User className="h-3.5 w-3.5 text-amber-400" /> Operador ({esSinColector ? (ingreso.tipo === "Traslado" ? "25%" : "30%") : "25%"})
                </p>
                <p className="font-mono font-semibold text-amber-300 text-sm">
                  {formatCurrency(operador)}
                </p>
                {ingreso.nombre_operador && (
                  <p className="text-[10px] text-slate-500 mt-1 truncate">
                    {ingreso.nombre_operador}
                  </p>
                )}
              </div>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                <p className="flex items-center gap-1.5 text-emerald-400 mb-1">
                  <Banknote className="h-3.5 w-3.5 text-emerald-400" /> Ingreso Registrado
                </p>
                <p className="font-mono font-semibold text-emerald-300 text-sm">
                  {formatCurrency(ingresoRegistrado)}
                </p>
              </div>
            </div>
          )}

          {/* Kilometraje Registrado si existe */}
          {ingreso.kilometraje_actual && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Gauge className="h-3.5 w-3.5 text-violet-400" />
                Kilometraje de la Unidad:
              </span>
              <span className="font-mono font-bold text-white">
                {Number(ingreso.kilometraje_actual).toLocaleString()} km
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 px-6 py-4 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/5 px-5 py-2 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Tabla principal ──────────────────────────────────────────
export function IncomeTable({ ingresos, totalBsUsadosCompras = 0 }: IncomeTableProps) {
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedIngreso, setSelectedIngreso] = useState<IngresoUnidad | null>(null);
  const [isPending, startTransition] = useTransition();

  // Ordenar siempre: fecha descendente -> created_at descendente -> id descendente (el último pago registrado primero)
  const sortedIngresos = useMemo(() => {
    return [...ingresos].sort((a, b) => {
      const dateA = a.fecha ? new Date(a.fecha).getTime() : 0;
      const dateB = b.fecha ? new Date(b.fecha).getTime() : 0;
      if (dateB !== dateA) return dateB - dateA;

      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (timeB !== timeA) return timeB - timeA;

      return (b.id ?? 0) - (a.id ?? 0);
    });
  }, [ingresos]);

  // Si se registra o elimina un ingreso, regresar a la primera página para ver el último registrado
  useEffect(() => {
    setPage(1);
  }, [ingresos.length]);

  const totalPages = Math.max(1, Math.ceil(sortedIngresos.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = sortedIngresos.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const totalRecaudado = sortedIngresos.reduce((sum, i) => sum + (i.monto_ingreso ?? 0), 0);

  function handleDelete(id: number, tipoTabla?: string) {
    setDeletingId(id);
    startTransition(async () => {
      await eliminarIngresoAction(
        id,
        tipoTabla === "fraternidad" ? "ingresos_diarios_f" : "ingresos_unidad"
      );
      setDeletingId(null);
    });
  }

  if (ingresos.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
          <TrendingUp className="h-5 w-5 text-emerald-400/60" strokeWidth={1.5} />
        </div>
        <p className="text-sm text-slate-500">No hay ingresos registrados aún.</p>
        <p className="text-xs text-slate-600 mt-1">Usa el formulario para registrar un flete o viaje.</p>
      </div>
    );
  }

  return (
    <>
      {/* Modal */}
      {selectedIngreso && (
        <DetalleIngresoModal
          ingreso={selectedIngreso}
          onClose={() => setSelectedIngreso(null)}
        />
      )}

      <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" strokeWidth={1.5} />
            <span className="text-sm font-semibold text-white">Historial de Ingresos</span>
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-300">
              {sortedIngresos.length}
            </span>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Ingreso Registrado</p>
            <p className="font-mono text-sm font-bold text-emerald-300">{formatCurrency(totalRecaudado)}</p>
          </div>
        </div>

        {/* Tabla — desktop */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3 text-left">Concepto</th>
                <th className="px-3 py-3 text-left">Comprobante</th>
                <th className="px-3 py-3 text-left">Fecha</th>
                <th className="px-3 py-3 text-right">Total</th>
                <th className="px-3 py-3 text-center">Acc.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {paginated.map((ingreso) => (
                <tr key={ingreso.id} className="group transition-colors hover:bg-white/3">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white">{ingreso.concepto}</span>
                      {ingreso.tipo && (
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          ingreso.tipo === "Traslado"
                            ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                            : "border-indigo-500/30 bg-indigo-500/15 text-indigo-300"
                        }`}>
                          {ingreso.tipo}
                        </span>
                      )}
                    </div>
                    {ingreso.kilometraje_actual ? (
                      <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                        <Gauge className="h-3 w-3 text-slate-600" />
                        {Number(ingreso.kilometraje_actual).toLocaleString()} km
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-3">
                    {ingreso.comprobante ? (
                      <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                        <FileText className="h-3 w-3" />
                        <span className="truncate max-w-[120px]">{ingreso.comprobante}</span>
                      </div>
                    ) : (
                      <span className="text-slate-600 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                      <CalendarDays className="h-3 w-3" />
                      {formatDate(ingreso.fecha)}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className="font-mono font-semibold text-emerald-300">
                      {formatCurrency(ingreso.monto_ingreso)}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {/* Ojo — detalle */}
                      <button
                        onClick={() => setSelectedIngreso(ingreso)}
                        title="Ver desglose de pago"
                        className="inline-flex items-center justify-center h-7 w-7 rounded-lg text-slate-500 hover:text-violet-400 hover:bg-violet-500/10 transition-all"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      {/* Eliminar */}
                      <button
                        onClick={() => handleDelete(ingreso.id, ingreso.tipo_tabla)}
                        disabled={isPending && deletingId === ingreso.id}
                        title="Eliminar registro"
                        className="inline-flex items-center justify-center h-7 w-7 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-40"
                      >
                        {isPending && deletingId === ingreso.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Lista — mobile */}
        <div className="sm:hidden divide-y divide-white/5">
          {paginated.map((ingreso) => (
            <div key={ingreso.id} className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="font-medium text-white text-sm truncate">{ingreso.concepto}</p>
                  {ingreso.tipo && (
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${
                      ingreso.tipo === "Traslado"
                        ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                        : "border-indigo-500/30 bg-indigo-500/15 text-indigo-300"
                    }`}>
                      {ingreso.tipo}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formatDate(ingreso.fecha)}{ingreso.comprobante ? ` · ${ingreso.comprobante}` : ""}{ingreso.kilometraje_actual ? ` · ${Number(ingreso.kilometraje_actual).toLocaleString()} km` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono font-semibold text-sm text-emerald-300">
                  {formatCurrency(ingreso.monto_ingreso)}
                </span>
                <button
                  onClick={() => setSelectedIngreso(ingreso)}
                  className="text-slate-500 hover:text-violet-400 transition-colors"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(ingreso.id, ingreso.tipo_tabla)}
                  disabled={isPending && deletingId === ingreso.id}
                  className="text-slate-600 hover:text-red-400 transition-colors disabled:opacity-40"
                >
                  {isPending && deletingId === ingreso.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/5 px-5 py-3">
            <span className="text-xs text-slate-500">
              Mostrando {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, sortedIngresos.length)} de {sortedIngresos.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-xs text-slate-400">{currentPage} / {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
