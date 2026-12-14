import { dbQuery } from "./db";
import type {
  PhoneImageItem,
  PhoneListing,
  PhoneStatus,
  TradeType,
} from "./types";

interface PhoneRow {
  id: number;
  title: string;
  brand: string;
  price: string | number;
  trade_type: TradeType;
  trade_note: string | null;
  condition: string;
  storage: string | null;
  ram: string | null;
  color: string | null;
  battery_health: string | null;
  warranty: string | null;
  accessories: string | null;
  description: string | null;
  status: PhoneStatus;
  featured: boolean;
  created_at: Date;
  updated_at: Date;
}

interface PhoneImageRow {
  id: number;
  phone_id: number;
  image_id: string;
  sort_order: number;
  is_cover: boolean;
}

export interface PhoneFilterOptions {
  q?: string;
  brand?: string;
  tradeType?: string;
  condition?: string;
  status?: string;
  sort?: string;
}

function mapPhoneRow(row: PhoneRow, images: PhoneImageItem[]): PhoneListing {
  const cover = images.find((img) => img.isCover) || images[0] || null;
  return {
    id: row.id,
    title: row.title,
    brand: row.brand,
    price: Number(row.price),
    tradeType: row.trade_type,
    tradeNote: row.trade_note,
    condition: row.condition,
    storage: row.storage,
    ram: row.ram,
    color: row.color,
    batteryHealth: row.battery_health,
    warranty: row.warranty,
    accessories: row.accessories,
    description: row.description,
    status: row.status,
    featured: row.featured,
    coverImageUrl: cover ? cover.url : null,
    images,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

async function fetchImagesForPhones(
  phoneIds: number[]
): Promise<Map<number, PhoneImageItem[]>> {
  const map = new Map<number, PhoneImageItem[]>();
  if (phoneIds.length === 0) return map;

  const res = await dbQuery<PhoneImageRow>(
    `SELECT id, phone_id, image_id, sort_order, is_cover
     FROM phone_images
     WHERE phone_id = ANY($1::int[])
     ORDER BY is_cover DESC, sort_order ASC, id ASC`,
    [phoneIds]
  );

  for (const row of res.rows) {
    const list = map.get(row.phone_id) || [];
    list.push({
      id: row.id,
      imageId: row.image_id,
      url: `/api/images/${row.image_id}`,
      sortOrder: row.sort_order,
      isCover: row.is_cover,
    });
    map.set(row.phone_id, list);
  }
  return map;
}

export async function listPhones(
  filters: PhoneFilterOptions = {}
): Promise<PhoneListing[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.q && filters.q.trim()) {
    params.push(`%${filters.q.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(title ILIKE $${idx} OR brand ILIKE $${idx} OR COALESCE(color, '') ILIKE $${idx} OR COALESCE(storage, '') ILIKE $${idx} OR COALESCE(description, '') ILIKE $${idx})`
    );
  }

  if (filters.brand && filters.brand !== "all") {
    params.push(filters.brand);
    conditions.push(`LOWER(brand) = LOWER($${params.length})`);
  }

  if (
    filters.tradeType &&
    filters.tradeType !== "all" &&
    ["sell", "trade", "both"].includes(filters.tradeType)
  ) {
    if (filters.tradeType === "trade") {
      conditions.push(`trade_type IN ('trade', 'both')`);
    } else if (filters.tradeType === "sell") {
      conditions.push(`trade_type IN ('sell', 'both')`);
    } else {
      params.push(filters.tradeType);
      conditions.push(`trade_type = $${params.length}`);
    }
  }

  if (filters.condition && filters.condition !== "all") {
    params.push(filters.condition);
    conditions.push(`condition = $${params.length}`);
  }

  if (
    filters.status &&
    filters.status !== "all" &&
    ["available", "reserved", "sold"].includes(filters.status)
  ) {
    params.push(filters.status);
    conditions.push(`status = $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  let orderBy = `ORDER BY featured DESC, CASE WHEN status = 'available' THEN 0 WHEN status = 'reserved' THEN 1 ELSE 2 END, created_at DESC`;
  if (filters.sort === "price_asc") {
    orderBy = `ORDER BY price ASC, created_at DESC`;
  } else if (filters.sort === "price_desc") {
    orderBy = `ORDER BY price DESC, created_at DESC`;
  } else if (filters.sort === "newest") {
    orderBy = `ORDER BY created_at DESC`;
  }

  const res = await dbQuery<PhoneRow>(
    `SELECT id, title, brand, price, trade_type, trade_note, condition,
            storage, ram, color, battery_health, warranty, accessories,
            description, status, featured, created_at, updated_at
     FROM phones
     ${whereClause}
     ${orderBy}`,
    params
  );

  const ids = res.rows.map((r) => r.id);
  const imagesMap = await fetchImagesForPhones(ids);

  return res.rows.map((row) => mapPhoneRow(row, imagesMap.get(row.id) || []));
}

export async function getPhoneById(id: number): Promise<PhoneListing | null> {
  if (!Number.isInteger(id) || id <= 0) return null;

  const res = await dbQuery<PhoneRow>(
    `SELECT id, title, brand, price, trade_type, trade_note, condition,
            storage, ram, color, battery_health, warranty, accessories,
            description, status, featured, created_at, updated_at
     FROM phones
     WHERE id = $1
     LIMIT 1`,
    [id]
  );

  if (res.rows.length === 0) return null;
  const imagesMap = await fetchImagesForPhones([id]);
  return mapPhoneRow(res.rows[0], imagesMap.get(id) || []);
}
