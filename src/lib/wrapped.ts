import "server-only";
import { cache } from "react";
import type { MonthCount, Period } from "./periods";
import { signImages } from "./reviews";
import { createClient } from "./supabase/server";
import type { WrappedData } from "./supabase/types";

/** Meses con reseñas propias, del más reciente al más viejo. */
export async function getWrappedMonths(
  categoryId?: string,
): Promise<MonthCount[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("wrapped_months", {
    target: categoryId ?? null,
  });
  if (error) throw new Error(`No se pudieron leer los meses: ${error.message}`);
  return data;
}

export const getWrapped = cache(
  async (period: Period, categoryId?: string): Promise<WrappedData> => {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("wrapped", {
      prev_on: period.prev,
      start_on: period.start,
      end_on: period.end,
      target: categoryId ?? null,
    });
    if (error)
      throw new Error(`No se pudo calcular el Wrapped: ${error.message}`);
    const favorite = data.top[0];
    if (!favorite?.photo) return data;
    const signed = await signImages([favorite.photo]);
    return {
      ...data,
      top: [
        { ...favorite, photo: signed[favorite.photo] ?? null },
        ...data.top.slice(1),
      ],
    };
  },
);
