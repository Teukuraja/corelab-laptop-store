import type { CatalogFilters } from "@/lib/format";
import { SORT_OPTIONS, type SortKey } from "@/lib/store-config";

function strings(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return typeof value === "string" && value ? [value] : undefined;
  const list = value.filter((v): v is string => typeof v === "string" && v.length > 0);
  return list.length > 0 ? list : undefined;
}
function numbers(value: unknown): number[] | undefined {
  const raw = Array.isArray(value) ? value : value === undefined ? [] : [value];
  const list = raw.map(Number).filter((n) => Number.isFinite(n) && n > 0);
  return list.length > 0 ? list : undefined;
}
function positive(value: unknown): number | undefined {
  const n = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Parse query string katalog dari Next.js searchParams atau URLSearchParams. */
export function parseCatalogSearch(
  search: Record<string, unknown> | URLSearchParams,
): CatalogFilters {
  const record: Record<string, unknown> =
    search instanceof URLSearchParams
      ? Object.fromEntries(
          [...new Set(search.keys())].map((k) => {
            const all = search.getAll(k);
            return [k, all.length > 1 ? all : all[0]];
          }),
        )
      : search;

  const out: CatalogFilters = {};
  const q = record["q"];
  if (typeof q === "string" && q.trim()) out.q = q;
  const kategori = strings(record["kategori"]);
  if (kategori) out.kategori = kategori;
  const merek = strings(record["merek"]);
  if (merek) out.merek = merek;
  const cpu = strings(record["cpu"]);
  if (cpu) out.cpu = cpu;
  const gpu = strings(record["gpu"]);
  if (gpu) out.gpu = gpu;
  const layar = strings(record["layar"]);
  if (layar) out.layar = layar;
  const ram = numbers(record["ram"]);
  if (ram) out.ram = ram;
  const storage = numbers(record["storage"]);
  if (storage) out.storage = storage;
  const minHarga = positive(record["minHarga"]);
  if (minHarga !== undefined) out.minHarga = minHarga;
  const maxHarga = positive(record["maxHarga"]);
  if (maxHarga !== undefined) out.maxHarga = maxHarga;
  if (record["stok"] === true || record["stok"] === "true") out.stok = true;
  const sort = record["sort"];
  if (typeof sort === "string" && SORT_OPTIONS.some((o) => o.id === sort) && sort !== "terbaru")
    out.sort = sort as SortKey;
  return out;
}

/** Serialisasi filter katalog ke query string Next.js (/katalog?...). */
export function serializeCatalogSearch(filters: CatalogFilters): string {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q);
  filters.kategori?.forEach((v) => params.append("kategori", v));
  filters.merek?.forEach((v) => params.append("merek", v));
  filters.cpu?.forEach((v) => params.append("cpu", v));
  filters.gpu?.forEach((v) => params.append("gpu", v));
  filters.layar?.forEach((v) => params.append("layar", v));
  filters.ram?.forEach((v) => params.append("ram", String(v)));
  filters.storage?.forEach((v) => params.append("storage", String(v)));
  if (filters.minHarga !== undefined) params.set("minHarga", String(filters.minHarga));
  if (filters.maxHarga !== undefined) params.set("maxHarga", String(filters.maxHarga));
  if (filters.stok) params.set("stok", "true");
  if (filters.sort && filters.sort !== "terbaru") params.set("sort", filters.sort);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}
