"use server";

// getComprasDolaresByUnidadConIngresos:
// Devuelve las compras de dólares de una unidad específica
// junto con los ingresos de esa unidad (ingresos_unidad + otros_ingresos)
// para calcular los bolívares disponibles.

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase";
import { isUnidadOtra } from "@/lib/types";
import type { ActionResult, ComprasDolares, OtroIngreso } from "@/lib/types";

export async function registrarCompraDolaresAction(
  _prevState: ActionResult<ComprasDolares>,
  formData: FormData
): Promise<ActionResult<ComprasDolares>> {
  const supabase = await createSupabaseServerClient();

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    return { success: false, error: "No estás autenticado." };
  }

  let unidadId         = Number(formData.get("unidad_id"));
  const fecha          = String(formData.get("fecha") ?? "");
  const cantidadDolares = Number(formData.get("cantidad_dolares"));
  const tasaCambio     = Number(formData.get("tasa_cambio"));
  const notas          = String(formData.get("notas") ?? "").trim();

  // Validaciones
  if (!fecha) return { success: false, error: "La fecha es requerida." };
  if (isNaN(cantidadDolares) || cantidadDolares <= 0)
    return { success: false, error: "La cantidad de dólares debe ser mayor a 0." };
  if (isNaN(tasaCambio) || tasaCambio <= 0)
    return { success: false, error: "La tasa de cambio debe ser mayor a 0." };

  // Si no se proporcionó unidad_id, asociar a la primera unidad del usuario
  if (!unidadId || isNaN(unidadId)) {
    const { data: firstUnit } = await supabase
      .from("unidades")
      .select("id")
      .eq("user_id", user.id)
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (firstUnit) {
      unidadId = firstUnit.id;
    }
  }


  const { data, error } = await supabase
    .from("compras_dolares")
    .insert({
      user_id:          user.id,
      unidad_id:        unidadId,
      fecha,
      cantidad_dolares: cantidadDolares,
      tasa_cambio:      tasaCambio,
      notas:            notas || null,
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: `Error al guardar: ${error.message}` };
  }

  revalidatePath("/", "layout");
  return { success: true, data: data as ComprasDolares };
}

// -------------------------------------------------------
// Eliminar una compra de dólares
// -------------------------------------------------------
export async function eliminarCompraDolaresAction(
  id: number
): Promise<ActionResult> {
  const supabase = await createSupabaseServerClient();

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    return { success: false, error: "No estás autenticado." };
  }

  const { error } = await supabase
    .from("compras_dolares")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: `Error al eliminar: ${error.message}` };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

// -------------------------------------------------------
// Obtener compras de dólares por unidad
// -------------------------------------------------------
export async function getComprasDolaresByUnidad(
  unidadId: number
): Promise<ComprasDolares[]> {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("compras_dolares")
    .select("*")
    .eq("unidad_id", unidadId)
    .order("fecha", { ascending: false })
    .limit(50);

  if (error) return [];
  return (data ?? []) as ComprasDolares[];
}

// -------------------------------------------------------
// Obtener todas las compras de dólares (global para unidades de la flota principal)
// Excluye las compras pertenecientes a unidades tipo "Otra".
// -------------------------------------------------------
export async function getAllComprasDolares(): Promise<ComprasDolares[]> {
  const supabase = await createSupabaseServerClient();

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return [];

  // Consultar unidades para identificar cuáles son tipo "Otra"
  const { data: unidades } = await supabase
    .from("unidades")
    .select("id, tipo_unidad")
    .eq("user_id", user.id);

  const idsOtra = new Set(
    (unidades ?? []).filter((u) => isUnidadOtra((u as any).tipo_unidad)).map((u) => u.id)
  );

  const { data, error } = await supabase
    .from("compras_dolares")
    .select("*, unidades(placa, numero_unidad, marca, modelo, tipo_unidad)")
    .eq("user_id", user.id)
    .order("fecha", { ascending: false })
    .limit(100);

  let list = data ?? [];

  if (error) {
    const { data: fallbackData } = await supabase
      .from("compras_dolares")
      .select("*")
      .eq("user_id", user.id)
      .order("fecha", { ascending: false })
      .limit(100);
    list = fallbackData ?? [];
  }

  // Filtrar para excluir compras de unidades tipo "Otra"
  const comprasFiltradas = list.filter((c: any) => !c.unidad_id || !idsOtra.has(c.unidad_id));

  return comprasFiltradas as ComprasDolares[];
}

// -------------------------------------------------------
// Obtener ingresos de una unidad (ingresos_unidad e ingresos_diarios_f) para
// calcular el saldo disponible en la vista de Compra de
// Dólares por Unidad tipo "Otra".
// -------------------------------------------------------
export async function getIngresosByUnidad(
  unidadId: number
): Promise<{ monto_ingreso: number; dolares: number; fecha: string }[]> {
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const [comunRes, fRes] = await Promise.all([
    supabase
      .from("ingresos_unidad")
      .select("monto_ingreso, dolares, fecha")
      .eq("unidad_id", unidadId)
      .eq("user_id", user.id)
      .order("fecha", { ascending: false }),
    supabase
      .from("ingresos_diarios_f")
      .select("monto_ingreso, dolares, fecha")
      .eq("unidad_id", unidadId)
      .eq("user_id", user.id)
      .order("fecha", { ascending: false }),
  ]);

  const list = [
    ...(comunRes.data ?? []),
    ...(fRes.data ?? []),
  ].sort((a, b) => {
    const dateA = a.fecha ? new Date(a.fecha).getTime() : 0;
    const dateB = b.fecha ? new Date(b.fecha).getTime() : 0;
    return dateB - dateA;
  });

  return list as { monto_ingreso: number; dolares: number; fecha: string }[];
}

// -------------------------------------------------------
// Obtener Otros Ingresos de una unidad (vinculados por user)
// Se devuelven todos porque otros_ingresos no tiene unidad_id.
// Solo se usa para visualización del saldo.
// -------------------------------------------------------
export async function getOtrosIngresosByUsuario(): Promise<OtroIngreso[]> {
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("otros_ingresos")
    .select("*")
    .eq("user_id", user.id)
    .order("fecha", { ascending: false });

  return (data ?? []) as OtroIngreso[];
}
