"use client";

// ============================================================
// COMPONENTE: ComprasDolaresTable — Historial de compras de dólares
// components/dashboard/ComprasDolaresTable.tsx
// ============================================================

import { useState, useTransition } from "react";
import { eliminarCompraDolaresAction } from "@/app/actions/dolares";
import type { ComprasDolares } from "@/lib/types";
import {
  DollarSign,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Loader2,
  ArrowRightLeft,
  Banknote,
  TrendingUp,
  Car,
  Eye,
  X,
} from "lucide-react";

interface ComprasDolaresTableProps {
  compras: ComprasDolares[];
}

const PAGE_SIZE = 8;

function formatDate(dateStr: string) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function ComprasDolaresTable({ compras }: ComprasDolaresTableProps) {
  const [page, setPage] = useState(0);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedCompra, setSelectedCompra] = useState<ComprasDolares | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalPages = Math.max(1, Math.ceil(compras.length / PAGE_SIZE));
  const pageData = compras.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  // Totales
  const totalDolares = compras.reduce((s, c) => s + c.cantidad_dolares, 0);
  const totalBs      = compras.reduce((s, c) => s + c.costo_bolivares, 0);

  function handleDelete(id: number) {
    setDeletingId(id);
    startTransition(async () => {
      await eliminarCompraDolaresAction(id);
      setDeletingId(null);
    });
  }

  if (compras.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-500/10 ring-1 ring-yellow-500/20">
          <DollarSign className="h-6 w-6 text-yellow-500/60" strokeWidth={1.5} />
        </div>
        <p className="text-sm font-medium text-slate-400">Sin compras registradas</p>
        <p className="text-xs text-slate-600">Registra tu primera compra de dólares.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Resumen global */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/10 px-4 py-3 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-yellow-500/20">
            <DollarSign className="h-4 w-4 text-yellow-400" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Dólares</p>
            <p className="font-mono font-bold text-yellow-300">
              ${totalDolares.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-orange-500/20 bg-orange-500/10 px-4 py-3 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/20">
            <Banknote className="h-4 w-4 text-orange-400" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Gastado (Bs)</p>
            <p className="font-mono font-bold text-orange-300">
              Bs {totalBs.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {/* Tabla */}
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
              {pageData.map((compra) => (
                <tr key={compra.id} className="group hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">
                    {formatDate(compra.fecha)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-mono text-sm font-semibold text-yellow-300">
                      ${compra.cantidad_dolares.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-mono text-xs text-orange-300">
                      {compra.tasa_cambio.toFixed(2)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-mono text-sm font-bold text-emerald-300">
                      Bs {compra.costo_bolivares.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="inline-flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedCompra(compra)}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                        title="Consultar detalle"
                        aria-label="Consultar detalle"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(compra.id)}
                        disabled={isPending && deletingId === compra.id}
                        className="rounded-lg p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-50"
                        title="Eliminar"
                      >
                        {isPending && deletingId === compra.id ? (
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

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/10 px-4 py-3">
            <span className="text-xs text-slate-500">
              Página {page + 1} de {totalPages}
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Nota */}
      <p className="text-xs text-slate-600 flex items-center gap-1">
        <TrendingUp className="h-3 w-3" />
        Mostrando {compras.length} compra{compras.length !== 1 ? "s" : ""} registrada{compras.length !== 1 ? "s" : ""}.
      </p>

      {/* Modal de consulta de detalle */}
      {selectedCompra && (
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
                  <p className="text-[11px] text-slate-400">Consulta completa del registro</p>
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
                    ${selectedCompra.cantidad_dolares.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Total Invertido</p>
                  <p className="font-mono text-lg font-bold text-emerald-300 mt-0.5">
                    Bs {selectedCompra.costo_bolivares.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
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
                    Bs {selectedCompra.tasa_cambio.toLocaleString("es-VE", { minimumFractionDigits: 2 })} / $
                  </p>
                </div>
              </div>

              {selectedCompra.unidades && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Unidad Asociada</p>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg">
                    <Car className="h-3.5 w-3.5 text-slate-400" />
                    {selectedCompra.unidades.numero_unidad
                      ? (selectedCompra.unidades.numero_unidad.toLowerCase().includes("unidad")
                          ? selectedCompra.unidades.numero_unidad
                          : `Unidad ${selectedCompra.unidades.numero_unidad}`)
                      : selectedCompra.unidades.placa}{" "}
                    ({selectedCompra.unidades.placa})
                  </span>
                </div>
              )}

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
      )}
    </div>
  );
}
