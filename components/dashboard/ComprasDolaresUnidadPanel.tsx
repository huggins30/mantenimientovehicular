"use client";

// ============================================================
// COMPONENTE: ComprasDolaresUnidadPanel
// Panel de Compra de Dólares exclusivo para unidades tipo "Otra".
// Muestra los ingresos de la unidad, el formulario de compra
// y el historial de compras filtrado solo para esa unidad.
// ============================================================

import { useState, useTransition, useEffect } from "react";
import { useActionState } from "react";
import { registrarCompraDolaresAction, eliminarCompraDolaresAction } from "@/app/actions/dolares";
import type { ActionResult, ComprasDolares, Unidad, OtroIngreso } from "@/lib/types";
import {
  DollarSign,
  Banknote,
  ArrowRightLeft,
  CalendarDays,
  TrendingUp,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Calculator,
  FileText,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
} from "lucide-react";

interface Props {
  unidad: Unidad;
  compras: ComprasDolares[];
  ingresos: { monto_ingreso: number; dolares: number; fecha: string }[];
  otrosIngresos: OtroIngreso[];
}

const PAGE_SIZE = 8;

function formatDate(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("es-VE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatUSD(n: number) {
  return "$" + (n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatBs(n: number) {
  return "Bs. " + (n || 0).toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const initialState: ActionResult<ComprasDolares> = { success: false };

export function ComprasDolaresUnidadPanel({ unidad, compras, ingresos, otrosIngresos }: Props) {
  const [state, action, isPending] = useActionState(registrarCompraDolaresAction, initialState);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedCompra, setSelectedCompra] = useState<ComprasDolares | null>(null);
  const [isDelPending, startDel] = useTransition();
  const [page, setPage] = useState(0);
  const [cantidadDolares, setCantidadDolares] = useState(0);
  const [tasaCambio, setTasaCambio] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);

  const costoBolivares = cantidadDolares * tasaCambio;

  useEffect(() => {
    if (state.success) {
      setShowSuccess(true);
      setCantidadDolares(0);
      setTasaCambio(0);
      const t = setTimeout(() => setShowSuccess(false), 4000);
      return () => clearTimeout(t);
    }
  }, [state.success]);

  // ---- Métricas de ingresos de la unidad ----
  const totalIngresosBs = ingresos.reduce((s, i) => s + (Number(i.monto_ingreso) || 0), 0);
  const totalIngresosUSD = ingresos.reduce((s, i) => s + (Number(i.dolares) || 0), 0);
  const totalOtrosIngUSD = otrosIngresos
    .filter((o) => o.tipo_moneda === "USD")
    .reduce((s, o) => s + (Number(o.monto_usd) || 0), 0);
  const totalOtrosIngBs = otrosIngresos
    .filter((o) => o.tipo_moneda === "BS")
    .reduce((s, o) => s + (Number(o.monto_bs) || 0), 0);
  const totalBsGeneral = totalIngresosBs + totalOtrosIngBs;

  // ---- Compras: totales ----
  const totalDolaresComprados = compras.reduce((s, c) => s + (Number(c.cantidad_dolares) || 0), 0);
  const totalBsGastado = compras.reduce(
    (s, c) =>
      s +
      (Number(c.costo_bolivares) ||
        ((Number(c.cantidad_dolares) || 0) * (Number(c.tasa_cambio) || 0)) ||
        0),
    0
  );
  const bolivaresDisponibles = totalBsGeneral - totalBsGastado;
  const totalDolaresNeto = totalIngresosUSD + totalOtrosIngUSD + totalDolaresComprados;

  const totalPages = Math.max(1, Math.ceil(compras.length / PAGE_SIZE));
  const pageData = compras.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const today = new Date().toISOString().split("T")[0];

  function handleDelete(id: number) {
    setDeletingId(id);
    startDel(async () => {
      await eliminarCompraDolaresAction(id);
      setDeletingId(null);
    });
  }

  return (
    <div className="space-y-6">
      {/* ── Resumen de Ingresos de la Unidad ── */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Ingresos Bs (Neto tras compras) */}
        <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-5 flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/20 ring-1 ring-cyan-500/30 shrink-0">
            <Banknote className="h-5 w-5 text-cyan-400" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ingresos en Bs (Neto)</p>
            <p className={`font-mono text-lg font-bold ${bolivaresDisponibles >= 0 ? "text-cyan-300" : "text-red-300"}`}>
              {formatBs(bolivaresDisponibles)}
            </p>
            <p className="text-xs text-cyan-400/70 mt-0.5">
              Bruto {formatBs(totalBsGeneral)} − Usado {formatBs(totalBsGastado)}
            </p>
          </div>
        </div>

        {/* Ingresos USD (Total con compras) */}
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 ring-1 ring-emerald-500/30 shrink-0">
            <DollarSign className="h-5 w-5 text-emerald-400" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total en Dólares</p>
            <p className="font-mono text-lg font-bold text-emerald-300">{formatUSD(totalDolaresNeto)}</p>
            <p className="text-xs text-emerald-400/70 mt-0.5">
              Fletes ({formatUSD(totalIngresosUSD)}) + Comprados ({formatUSD(totalDolaresComprados)})
            </p>
          </div>
        </div>

        {/* Total comprado */}
        <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-5 flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-yellow-500/20 ring-1 ring-yellow-500/30 shrink-0">
            <ArrowRightLeft className="h-5 w-5 text-yellow-400" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Dólares Comprados</p>
            <p className="font-mono text-lg font-bold text-yellow-300">{formatUSD(totalDolaresComprados)}</p>
            <p className="text-xs text-slate-500 mt-0.5">Gastado: {formatBs(totalBsGastado)}</p>
          </div>
        </div>

        {/* Bs disponibles */}
        <div className={`rounded-2xl border p-5 flex items-center gap-4 ${
          bolivaresDisponibles >= 0
            ? "border-violet-500/30 bg-violet-500/10"
            : "border-red-500/30 bg-red-500/10"
        }`}>
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 shrink-0 ${
            bolivaresDisponibles >= 0
              ? "bg-violet-500/20 ring-violet-500/30"
              : "bg-red-500/20 ring-red-500/30"
          }`}>
            <TrendingUp className={`h-5 w-5 ${bolivaresDisponibles >= 0 ? "text-violet-400" : "text-red-400"}`} strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Bs Disponibles</p>
            <p className={`font-mono text-lg font-bold ${bolivaresDisponibles >= 0 ? "text-violet-300" : "text-red-300"}`}>
              {formatBs(bolivaresDisponibles)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Saldo restante para compras</p>
          </div>
        </div>
      </section>

      {/* ── Formulario + Historial ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr]">
        {/* Formulario */}
        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Nueva Compra
          </h3>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-500/20 ring-1 ring-yellow-500/30">
                <DollarSign className="h-4 w-4 text-yellow-400" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Registrar Compra de Dólares</p>
                <p className="text-xs text-slate-500">{unidad.numero_unidad || unidad.placa} · {unidad.marca} {unidad.modelo}</p>
              </div>
            </div>

            {/* Bs disponibles inline */}
            <div className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs ${
              bolivaresDisponibles >= 0
                ? "bg-cyan-500/10 border border-cyan-500/20 text-cyan-300"
                : "bg-red-500/10 border border-red-500/20 text-red-300"
            }`}>
              <Banknote className="h-3.5 w-3.5 shrink-0" />
              <span>Bs disponibles: <strong>{formatBs(bolivaresDisponibles)}</strong></span>
            </div>

            <form action={action} className="space-y-3">
              <input type="hidden" name="unidad_id" value={unidad.id} />

              {/* Fecha */}
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-400">
                  <CalendarDays className="inline h-3.5 w-3.5 mr-1" />Fecha <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  name="fecha"
                  defaultValue={today}
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#16162a] px-3 py-2.5 text-sm text-white outline-none focus:border-yellow-500/50 focus:ring-1 focus:ring-yellow-500/30"
                />
              </div>

              {/* Cantidad de Dólares */}
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-400">
                  <DollarSign className="inline h-3.5 w-3.5 mr-1" />Cantidad de Dólares (USD) <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  name="cantidad_dolares"
                  min="0.01"
                  step="0.01"
                  value={cantidadDolares || ""}
                  onChange={(e) => setCantidadDolares(Number(e.target.value))}
                  placeholder="0.00"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#16162a] px-3 py-2.5 text-sm text-white outline-none focus:border-yellow-500/50 focus:ring-1 focus:ring-yellow-500/30"
                />
              </div>

              {/* Tasa de Cambio */}
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-400">
                  <ArrowRightLeft className="inline h-3.5 w-3.5 mr-1" />Tasa de Cambio (Bs/$) <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  name="tasa_cambio"
                  min="0.01"
                  step="0.01"
                  value={tasaCambio || ""}
                  onChange={(e) => setTasaCambio(Number(e.target.value))}
                  placeholder="0.00"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#16162a] px-3 py-2.5 text-sm text-white outline-none focus:border-yellow-500/50 focus:ring-1 focus:ring-yellow-500/30"
                />
              </div>

              {/* Costo calculado */}
              {cantidadDolares > 0 && tasaCambio > 0 && (
                <div className="flex items-center gap-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 px-3 py-2 text-xs text-yellow-300">
                  <Calculator className="h-3.5 w-3.5 shrink-0" />
                  Costo total: <strong>{formatBs(costoBolivares)}</strong>
                </div>
              )}

              {/* Notas */}
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-400">
                  <FileText className="inline h-3.5 w-3.5 mr-1" />Notas (opcional)
                </label>
                <input
                  type="text"
                  name="notas"
                  placeholder="Ej: Compra en banco, efectivo..."
                  className="w-full rounded-xl border border-white/10 bg-[#16162a] px-3 py-2.5 text-sm text-white outline-none focus:border-yellow-500/50 focus:ring-1 focus:ring-yellow-500/30"
                />
              </div>

              {/* Feedback */}
              {showSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Compra registrada correctamente.
                </div>
              )}
              {state.error && !showSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {state.error}
                </div>
              )}

              <button
                type="submit"
                disabled={isPending}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-yellow-500 py-3 text-sm font-semibold text-slate-900 hover:bg-yellow-400 disabled:opacity-60 transition-colors"
              >
                {isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin" />Registrando...</>
                ) : (
                  <><DollarSign className="h-4 w-4" />Registrar Compra</>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Historial */}
        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Historial de Compras — {unidad.numero_unidad || unidad.placa}
          </h3>

          {compras.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-500/10 ring-1 ring-yellow-500/20">
                <DollarSign className="h-6 w-6 text-yellow-500/60" strokeWidth={1.5} />
              </div>
              <p className="text-sm font-medium text-slate-400">Sin compras registradas</p>
              <p className="text-xs text-slate-600">Registra la primera compra de dólares para esta unidad.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/5">
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                          <CalendarDays className="inline h-3.5 w-3.5 mr-1" />Fecha
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                          <DollarSign className="inline h-3.5 w-3.5 mr-1" />USD
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                          <ArrowRightLeft className="inline h-3.5 w-3.5 mr-1" />Tasa
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                          <Banknote className="inline h-3.5 w-3.5 mr-1" />Total Bs
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Acción
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {pageData.map((c) => (
                        <tr key={c.id} className="hover:bg-white/[0.03] transition-colors">
                          <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                            {formatDate(c.fecha)}
                            {c.notas && (
                              <p className="text-xs text-slate-500 truncate max-w-[140px]">{c.notas}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-yellow-300 font-semibold whitespace-nowrap">
                            {formatUSD(c.cantidad_dolares)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-slate-400 whitespace-nowrap">
                            {(c.tasa_cambio || 0).toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-cyan-300 whitespace-nowrap">
                            {formatBs(Number(c.costo_bolivares) || ((Number(c.cantidad_dolares) || 0) * (Number(c.tasa_cambio) || 0)))}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="inline-flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedCompra(c)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                                title="Consultar detalle"
                                aria-label="Consultar detalle"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDelete(c.id)}
                                disabled={isDelPending && deletingId === c.id}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-50"
                                title="Eliminar compra"
                              >
                                {isDelPending && deletingId === c.id ? (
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
              </div>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="flex items-center gap-1 hover:text-white disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" /> Anterior
                  </button>
                  <span>Página {page + 1} / {totalPages}</span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    className="flex items-center gap-1 hover:text-white disabled:opacity-30 transition-colors"
                  >
                    Siguiente <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal de consulta de detalle */}
      {selectedCompra && (() => {
        const costoBs =
          Number(selectedCompra.costo_bolivares) ||
          ((Number(selectedCompra.cantidad_dolares) || 0) * (Number(selectedCompra.tasa_cambio) || 0));
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setSelectedCompra(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-white/15 bg-[#121223] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 bg-white/[0.03] shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-500/20 ring-1 ring-yellow-500/30">
                    <Eye className="h-4 w-4 text-yellow-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Detalle de Compra de Dólares</h4>
                    <p className="text-[11px] text-slate-400">
                      {unidad.numero_unidad || unidad.placa} · {unidad.marca} {unidad.modelo}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCompra(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 flex-1 overflow-y-auto">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Dólares Comprados</p>
                    <p className="font-mono text-xl font-bold text-yellow-300 mt-0.5">
                      {formatUSD(selectedCompra.cantidad_dolares)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Total Invertido</p>
                    <p className="font-mono text-lg font-bold text-cyan-300 mt-0.5">
                      {formatBs(costoBs)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Fecha</p>
                    <p className="text-xs font-medium text-slate-200 inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(selectedCompra.fecha)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Tasa de Cambio</p>
                    <p className="font-mono text-xs font-semibold text-orange-300 inline-flex items-center gap-1.5">
                      <ArrowRightLeft className="h-3.5 w-3.5 text-orange-400" />
                      Bs {(selectedCompra.tasa_cambio || 0).toLocaleString("es-VE", { minimumFractionDigits: 2 })} / $
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Notas</p>
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                    {selectedCompra.notas || <span className="text-slate-500 italic">Sin notas registradas</span>}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 px-5 py-3 bg-white/[0.02] flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCompra(null)}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
