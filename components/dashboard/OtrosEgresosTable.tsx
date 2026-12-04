"use client";

// ============================================================
// COMPONENTE: OtrosEgresosTable
// components/dashboard/OtrosEgresosTable.tsx
// Tabla de historial de Otros Egresos con opción de eliminar
// ============================================================

import { useState, useTransition } from "react";
import { eliminarOtroEgresoAction } from "@/app/actions/otros_egresos";
import {
  parseFinanciadoMonto,
  stripFinanciadoMontoTag,
  type OtroEgreso,
  type Unidad,
} from "@/lib/types";
import { DollarSign, Banknote, Trash2, CalendarDays, FileText, ChevronDown, ChevronUp, Car, CreditCard, Eye, X } from "lucide-react";

function formatUSD(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

function formatBs(amount: number): string {
  return (
    "Bs. " +
    Math.abs(amount).toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("es-VE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface OtrosEgresosTableProps {
  registros: OtroEgreso[];
  unidades?: Unidad[];
}

export function OtrosEgresosTable({ registros, unidades = [] }: OtrosEgresosTableProps) {
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [selectedReg, setSelectedReg] = useState<OtroEgreso | null>(null);

  const unidadesMap = new Map<number, Unidad>(unidades.map((u) => [u.id, u]));

  function getUnitLabel(uid?: number) {
    if (!uid) return null;
    const u = unidadesMap.get(uid);
    if (!u) return `Unidad #${uid}`;
    return u.numero_unidad
      ? (u.numero_unidad.toLowerCase().includes("unidad") ? u.numero_unidad : `Unidad ${u.numero_unidad}`)
      : u.placa;
  }

  const visible = showAll ? registros : registros.slice(0, 8);

  function handleDelete(id: number) {
    if (!confirm("¿Eliminar este registro?")) return;
    setDeletingId(id);
    startTransition(async () => {
      await eliminarOtroEgresoAction(id);
      setDeletingId(null);
    });
  }

  if (registros.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-white/5 p-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 ring-1 ring-rose-500/20">
          <FileText className="h-6 w-6 text-rose-400" strokeWidth={1.5} />
        </div>
        <p className="text-sm font-medium text-slate-400">Sin registros aún</p>
        <p className="text-xs text-slate-600">Los egresos adicionales aparecerán aquí</p>
      </div>
    );
  }

  // Totales
  const totalUSD = registros
    .filter((r) => r.tipo_moneda === "USD")
    .reduce((s, r) => s + (r.monto_usd ?? 0), 0);
  const totalBS = registros
    .filter((r) => r.tipo_moneda === "BS")
    .reduce((s, r) => s + (r.monto_bs ?? 0), 0);

  return (
    <div className="space-y-3">
      {/* Tarjetas de totales */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3">
          <DollarSign className="h-5 w-5 text-rose-400 shrink-0" />
          <div>
            <p className="text-[10px] text-rose-400/70 font-medium uppercase tracking-wider">Total USD</p>
            <p className="font-mono text-base font-bold text-rose-300">{formatUSD(totalUSD)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-orange-500/20 bg-orange-500/10 px-4 py-3">
          <Banknote className="h-5 w-5 text-orange-400 shrink-0" />
          <div>
            <p className="text-[10px] text-orange-400/70 font-medium uppercase tracking-wider">Total Bs</p>
            <p className="font-mono text-base font-bold text-orange-300">{formatBs(totalBS)}</p>
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="overflow-hidden rounded-2xl border border-white/10">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500">Fecha</th>
                <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500">Concepto</th>
                <th className="px-4 py-3 text-right text-[10px] font-semibold uppercase tracking-wider text-slate-500">Moneda</th>
                <th className="px-4 py-3 text-right text-[10px] font-semibold uppercase tracking-wider text-slate-500">Monto</th>
                <th className="px-4 py-3 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {visible.map((reg) => (
                <tr
                  key={reg.id}
                  className="group transition-colors hover:bg-white/5"
                >
                  {/* Fecha */}
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-600" strokeWidth={1.5} />
                      <span className="text-xs">{formatDate(reg.fecha)}</span>
                    </div>
                  </td>

                  {/* Concepto */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-white truncate max-w-[180px]" title={reg.concepto}>
                        {reg.concepto}
                      </p>
                      {reg.unidad_id && getUnitLabel(reg.unidad_id) && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                          <Car className="h-2.5 w-2.5 text-slate-500" />
                          {getUnitLabel(reg.unidad_id)}
                        </span>
                      )}
                    </div>
                    {stripFinanciadoMontoTag(reg.notas) && (
                      <p className="text-[11px] text-slate-500 truncate max-w-[180px]">{stripFinanciadoMontoTag(reg.notas)}</p>
                    )}
                  </td>

                  {/* Tipo moneda badge */}
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                        reg.tipo_moneda === "USD"
                          ? "bg-rose-500/15 text-rose-300 border border-rose-500/20"
                          : "bg-orange-500/15 text-orange-300 border border-orange-500/20"
                      }`}
                    >
                      {reg.tipo_moneda === "USD" ? (
                        <DollarSign className="h-3 w-3" />
                      ) : (
                        <Banknote className="h-3 w-3" />
                      )}
                      {reg.tipo_moneda}
                    </span>
                  </td>

                  {/* Monto */}
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-col items-end gap-1">
                      {reg.financiado && (Number(reg.monto_usd) || 0) === 0 && (Number(reg.monto_bs) || 0) === 0 ? (() => {
                        const mf = parseFinanciadoMonto(reg.notas);
                        const mfAmount = reg.tipo_moneda === "USD" ? (mf?.usd ?? 0) : (mf?.bs ?? 0);
                        return (
                          <>
                            {mfAmount > 0 && (
                              <span
                                className={`font-mono font-semibold ${
                                  reg.tipo_moneda === "USD" ? "text-blue-300" : "text-cyan-300"
                                }`}
                              >
                                {reg.tipo_moneda === "USD"
                                  ? formatUSD(mfAmount)
                                  : formatBs(mfAmount)}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/15 px-2.5 py-1 text-xs font-bold text-blue-300 shadow-sm" title="Financiamiento activo (Sin abonos aún)">
                              <CreditCard className="h-3.5 w-3.5" />
                              Financiado
                            </span>
                          </>
                        );
                      })() : (
                        <>
                          <span
                            className={`font-mono font-semibold ${
                              reg.tipo_moneda === "USD" ? "text-rose-300" : "text-orange-300"
                            }`}
                          >
                            {reg.tipo_moneda === "USD"
                              ? formatUSD(reg.monto_usd)
                              : formatBs(reg.monto_bs)}
                          </span>
                          {reg.financiado && (() => {
                            const mf = parseFinanciadoMonto(reg.notas);
                            const mfAmount = reg.tipo_moneda === "USD" ? (mf?.usd ?? 0) : (mf?.bs ?? 0);
                            const pagado = reg.tipo_moneda === "USD" ? (Number(reg.monto_usd) || 0) : (Number(reg.monto_bs) || 0);
                            const restante = Math.max(0, mfAmount - pagado);
                            return (
                              <>
                                {mfAmount > 0 && (
                                  <span className={`font-mono text-[10px] font-bold ${restante <= 0 ? "text-emerald-400" : "text-amber-400"}`}>
                                    Debe: {reg.tipo_moneda === "USD" ? formatUSD(restante) : formatBs(restante)}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 rounded-md border border-blue-500/30 bg-blue-500/10 px-1.5 py-0.5 text-[9px] font-bold text-blue-300">
                                  <CreditCard className="h-2.5 w-2.5" />
                                  Financiado
                                </span>
                              </>
                            );
                          })()}
                        </>
                      )}
                    </div>
                  </td>

                  {/* Acciones: Consultar y Eliminar */}
                  <td className="px-4 py-3 text-center">
                    <div className="inline-flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedReg(reg)}
                        title="Consultar detalle"
                        aria-label="Consultar detalle"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-all duration-200 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                      <button
                        onClick={() => handleDelete(reg.id)}
                        disabled={isPending && deletingId === reg.id}
                        title="Eliminar registro"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-red-500/15 hover:text-red-400 transition-all duration-200 disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ver más / menos */}
      {registros.length > 8 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-2 text-xs text-slate-400 hover:bg-white/10 hover:text-white transition-all duration-200"
        >
          {showAll ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" /> Mostrar menos
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" /> Ver todos ({registros.length} registros)
            </>
          )}
        </button>
      )}

      {/* Modal de consulta de detalle */}
      {selectedReg && (() => {
        const cleanNotas = stripFinanciadoMontoTag(selectedReg.notas);
        const mf = parseFinanciadoMonto(selectedReg.notas);
        const mfAmount = selectedReg.tipo_moneda === "USD" ? (mf?.usd ?? 0) : (mf?.bs ?? 0);
        const pagado = selectedReg.tipo_moneda === "USD" ? (Number(selectedReg.monto_usd) || 0) : (Number(selectedReg.monto_bs) || 0);
        const restante = Math.max(0, mfAmount - pagado);
        const displayAmount = pagado > 0 ? pagado : mfAmount;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setSelectedReg(null)}
          >
            <div
              className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-white/15 bg-[#121223] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 bg-white/[0.03] shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/20 ring-1 ring-rose-500/30">
                    <Eye className="h-4 w-4 text-rose-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Detalle del Egreso</h4>
                    <p className="text-[11px] text-slate-400">Consulta completa del registro</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReg(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 flex-1 overflow-y-auto">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {selectedReg.financiado && pagado === 0 ? "Monto Financiado" : "Monto"}
                    </p>
                    <p className={`font-mono text-xl font-bold mt-0.5 ${selectedReg.tipo_moneda === "USD" ? "text-rose-300" : "text-orange-300"}`}>
                      {selectedReg.tipo_moneda === "USD" ? formatUSD(displayAmount) : formatBs(displayAmount)}
                    </p>
                    {selectedReg.financiado && mfAmount > 0 && pagado > 0 && (
                      <p className={`text-xs font-mono font-semibold mt-0.5 ${restante <= 0 ? "text-emerald-400" : "text-amber-300"}`}>
                        Debe: {selectedReg.tipo_moneda === "USD" ? formatUSD(restante) : formatBs(restante)}
                      </p>
                    )}
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Fecha</p>
                    <p className="text-xs font-medium text-slate-200 inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(selectedReg.fecha)}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Concepto</p>
                    <p className="text-white font-semibold break-words">{selectedReg.concepto}</p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {selectedReg.unidad_id && getUnitLabel(selectedReg.unidad_id) && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Unidad</p>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg">
                          <Car className="h-3.5 w-3.5 text-slate-400" />
                          {getUnitLabel(selectedReg.unidad_id)}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Moneda</p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                          selectedReg.tipo_moneda === "USD"
                            ? "bg-rose-500/15 text-rose-300 border border-rose-500/20"
                            : "bg-orange-500/15 text-orange-300 border border-orange-500/20"
                        }`}
                      >
                        {selectedReg.tipo_moneda === "USD" ? <DollarSign className="h-3 w-3" /> : <Banknote className="h-3 w-3" />}
                        {selectedReg.tipo_moneda}
                      </span>
                    </div>
                    {selectedReg.financiado && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Estado</p>
                        <span className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/15 px-2.5 py-1 text-xs font-bold text-blue-300">
                          <CreditCard className="h-3 w-3" />
                          Financiado
                        </span>
                      </div>
                    )}
                  </div>

                  {cleanNotas && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Notas / Descripción</p>
                      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                        {cleanNotas}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-white/10 px-5 py-3 bg-white/[0.02] flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedReg(null)}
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

