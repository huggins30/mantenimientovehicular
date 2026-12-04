"use server";

// ============================================================
// SERVER ACTION — Registro unificado Repuesto + Mano de Obra
// app/actions/mantenimiento.ts
// ============================================================

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase";
import type { ActionResult, RegistroMantenimiento } from "@/lib/types";

export async function registrarMantenimientoAction(
  _prevState: ActionResult<RegistroMantenimiento>,
  formData: FormData
): Promise<ActionResult<RegistroMantenimiento>> {
  const supabase = await createSupabaseServerClient();

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    return { success: false, error: "No estás autenticado." };
  }

  const unidadId       = Number(formData.get("unidad_id"));
  const fecha          = String(formData.get("fecha") ?? "");
  const proveedor      = String(formData.get("proveedor") ?? "").trim();
  let notas            = String(formData.get("notas") ?? "").trim();

  // ── Repuestos (Múltiples piezas o individual) ────────────
  const piezasJson     = formData.get("piezas_json") as string | null;
  let repConcepto      = String(formData.get("rep_concepto") ?? "").trim();
  let repCantidad      = Number(formData.get("rep_cantidad") || 1);
  let repCostoUnitUSD  = Number(formData.get("rep_costo_unitario") || 0);
  let repCostoUnitBs   = Number(formData.get("rep_costo_unitario_bs") || 0);

  // ── Mano de Obra ────────────────────────────────────────
  const moConcepto     = String(formData.get("mo_concepto") ?? "").trim();
  const moCostoUSD     = Number(formData.get("mo_costo") || 0);
  const moCostoBs      = Number(formData.get("mo_costo_bs") || 0);

  // ── Tasa de Cambio (ahora solo informativa, no afecta el cálculo) ────────
  const tasaCambioRaw  = formData.get("tasa_cambio");
  const tasaCambio     = tasaCambioRaw ? Number(tasaCambioRaw) : null;

  // ── Precio en Bs DIRECTO (no se convierte a USD) ──────────────────────
  let precioBsRepuestos = Number(formData.get("precio_bs_repuestos") || 0);
  let precioBsManoObra  = Number(formData.get("precio_bs_mano_obra") || formData.get("mo_precio_bs") || 0);

  // ── Abono (adelanto pagado, en USD) ─────────────────────────────────────
  const abono = Math.max(0, Number(formData.get("abono") || 0));

  // ── Financiado ───────────────────────────────────────────────────────────
  const financiado = formData.get("financiado") === "true";

  // ── Validaciones Generales ──────────────────────────────
  if (!fecha)
    return { success: false, error: "La fecha es requerida." };
  let finalMoConcepto = moConcepto;
  if (!finalMoConcepto) {
    if (financiado) {
      finalMoConcepto = "Instalación / Mantenimiento";
    } else {
      return { success: false, error: "El concepto de mano de obra es requerido." };
    }
  }
  if (isNaN(moCostoUSD) || moCostoUSD < 0)
    return { success: false, error: "El costo de mano de obra en dólares no puede ser negativo." };
  if (isNaN(moCostoBs) || moCostoBs < 0)
    return { success: false, error: "El costo de mano de obra en bolívares no puede ser negativo." };

  let repSubtotalUSD = 0;

  if (piezasJson) {
    try {
      const piezasList = JSON.parse(piezasJson) as Array<{
        concepto: string;
        cantidad: number | string;
        costoUSD: string;
        costoBs: string;
        precioBsDirecto?: string;
      }>;

      if (piezasList.length > 0) {
        const itemsValidos = piezasList
          .filter((p) => p.concepto.trim() !== "")
          .map((p) => {
            const cant = Math.max(1, parseInt(String(p.cantidad)) || 1);
            const cUSD = Math.max(0, parseFloat(String(p.costoUSD)) || 0);
            const cBsDir = Math.max(0, parseFloat(String(p.precioBsDirecto || "")) || 0);
            return {
              concepto: p.concepto.trim(),
              cantidad: cant,
              costo_unitario: Number(cUSD.toFixed(2)),
              subtotal: Number((cant * cUSD).toFixed(2)),
              precio_bs_directo: Number((cant * cBsDir).toFixed(2)),
            };
          });

        if (itemsValidos.length === 0) {
          return { success: false, error: "Debe ingresar el nombre de al menos una pieza." };
        }

        repConcepto = itemsValidos
          .map((p) => (p.cantidad > 1 ? `${p.concepto} (x${p.cantidad})` : p.concepto))
          .join(", ");

        let totalCount = 0;
        let totalUSD = 0;
        let totalBsDirectoFromItems = 0;

        for (const it of itemsValidos) {
          totalUSD += it.subtotal;
          totalCount += it.cantidad;
          totalBsDirectoFromItems += it.precio_bs_directo;
        }

        repCantidad = totalCount > 0 ? totalCount : 1;
        repSubtotalUSD = totalUSD;

        // Si no vino por formData o si vino en 0 pero los items tienen valor
        if (precioBsRepuestos <= 0 && totalBsDirectoFromItems > 0) {
          precioBsRepuestos = totalBsDirectoFromItems;
        }

        // Serializar lista estructurada de gastos de repuestos
        const jsonTag = `<!--ITEMS_JSON:${JSON.stringify(itemsValidos)}-->`;
        notas = notas ? `${notas}\n\n${jsonTag}` : jsonTag;
      }
    } catch {
      // Si falla el parse, continuará con los campos individuales
    }
  }

  // Si no se procesó por piezasJson, usar campos individuales
  if (repSubtotalUSD === 0 && !piezasJson) {
    if (!repConcepto)
      return { success: false, error: "El nombre de la pieza/repuesto es requerido." };
    if (isNaN(repCantidad) || repCantidad <= 0)
      return { success: false, error: "La cantidad debe ser mayor a 0." };
    if (isNaN(repCostoUnitUSD) || repCostoUnitUSD < 0)
      return { success: false, error: "El costo del repuesto en dólares no puede ser negativo." };
    if (isNaN(repCostoUnitBs) || repCostoUnitBs < 0)
      return { success: false, error: "El costo del repuesto en bolívares no puede ser negativo." };

    const repUnitUSD = repCostoUnitUSD; // Solo USD, sin conversión de Bs
    repSubtotalUSD = repCantidad * repUnitUSD;
  }

  // Mano de Obra en USD: solo el monto USD directo
  const moUSD = moCostoUSD;

  if (repSubtotalUSD <= 0 && moUSD <= 0 && precioBsRepuestos <= 0 && precioBsManoObra <= 0) {
    return { success: false, error: "Debe ingresar un monto en dólares o bolívares para las piezas o la mano de obra." };
  }

  const repUnitUSD = repCantidad > 0 ? repSubtotalUSD / repCantidad : 0;

  // ── Insertar registro unificado ─────────────────────────
  const totalCostoUSD  = repSubtotalUSD + moUSD;
  const totalBsDirecto = precioBsRepuestos + precioBsManoObra;
  const costoBolivares = tasaCambio && tasaCambio > 0 ? Number((totalCostoUSD * tasaCambio).toFixed(2)) : null;

  // Si es financiado, guardamos el monto total comprometido en notas para mostrarlo en Financiamiento
  // sin sumarlo aún como gasto pagado en el dashboard hasta que se registren abonos.
  if (financiado) {
    const financiadoTag = `<!--FINANCIADO_MONTO:${JSON.stringify({
      usd: Number(totalCostoUSD.toFixed(2)),
      bs: Number(totalBsDirecto.toFixed(2)),
    })}-->`;
    notas = notas ? `${notas}\n\n${financiadoTag}` : financiadoTag;
  }

  const { data, error } = await supabase
    .from("registros_mantenimiento")
    .insert({
      user_id:           user.id,
      unidad_id:         unidadId,
      fecha,
      rep_concepto:      repConcepto,
      rep_cantidad:      repCantidad,
      rep_costo_unitario: financiado ? 0 : Number(repUnitUSD.toFixed(2)),
      mo_concepto:       finalMoConcepto,
      mo_costo:          financiado ? 0 : Number(moUSD.toFixed(2)),
      tasa_cambio:       tasaCambio ?? null,
      costo_bolivares:   financiado ? null : costoBolivares,
      proveedor:         proveedor || null,
      notas:             notas || null,
      precio_bs_repuestos: financiado ? 0 : (precioBsRepuestos > 0 ? Number(precioBsRepuestos.toFixed(2)) : 0),
      precio_bs_mano_obra: financiado ? 0 : (precioBsManoObra > 0 ? Number(precioBsManoObra.toFixed(2)) : 0),
      abono:               abono > 0 ? Number(abono.toFixed(2)) : 0,
      financiado,
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: `Error al guardar: ${error.message}` };
  }

  revalidatePath("/");
  return { success: true, data: data as RegistroMantenimiento };
}

export async function eliminarRegistroMantenimientoAction(
  id: number
): Promise<ActionResult> {
  const supabase = await createSupabaseServerClient();

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    return { success: false, error: "No estás autenticado." };
  }

  const { error } = await supabase
    .from("registros_mantenimiento")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: `Error al eliminar: ${error.message}` };
  }

  revalidatePath("/");
  return { success: true };
}
