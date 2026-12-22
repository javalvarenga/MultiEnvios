import mysql, { type Pool, type PoolOptions } from "mysql2/promise";

/**
 * Pool unico de conexiones a MySQL compartido por todos los repositorios.
 *
 * La configuracion se toma de variables de entorno (DB_*). Si faltan, se usan
 * valores por defecto razonables para desarrollo local.
 */
const poolOptions: PoolOptions = {
  host: process.env.HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? "3306"),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DATABASE ?? "multienviosgt",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

export const pool: Pool = mysql.createPool(poolOptions);

/**
 * Ejecuta una consulta parametrizada y devuelve las filas tipadas.
 */
export async function query<T = Record<string, unknown>>(
  sql: string,
  values: unknown[] = [],
): Promise<T[]> {
  const [rows] = await pool.query(sql, values as any[]);
  return rows as T[];
}

/**
 * Ejecuta una sentencia (INSERT/UPDATE/DELETE) y devuelve metadatos utiles.
 */
export async function execute(
  sql: string,
  values: unknown[] = [],
): Promise<{ affectedRows: number; insertId: number }> {
  const [result] = await pool.execute(sql, values as any[]);
  const info = result as { affectedRows: number; insertId: number };
  return { affectedRows: info.affectedRows, insertId: info.insertId };
}

/**
 * Ejecuta un stored procedure con `CALL` y devuelve las filas de su primer
 * resultset.
 *
 * mysql2 (pool.query) entrega un CALL como `[resultsets, fieldPackets]`, donde
 * `resultsets` es `[filas..., okPacketFinal]`; el helper `query` devuelve ese
 * arreglo tal cual, por lo que `rows[0]` era el arreglo de filas y no una fila
 * (SettingsRepository.list/find devolvian `courier: undefined`).
 */
export async function callRows<T = Record<string, unknown>>(
  sql: string,
  values: unknown[] = [],
): Promise<T[]> {
  const [resultsets] = await pool.query(sql, values as any[]);
  const first = (resultsets as unknown[])[0];
  return Array.isArray(first) ? (first as T[]) : [];
}

/**
 * Ejecuta un stored procedure con `CALL` y devuelve metadatos.
 *
 * Se usa `pool.query` en lugar de `pool.execute` porque los prepared
 * statements de mysql2 no soportan `CALL` de forma fiable (especialmente
 * con SPs que devuelven resultsets). Para SPs que hacen INSERT/UPDATE/DELETE
 * el resultado OK header trae affectedRows.
 */
export async function callProcedure(
  sql: string,
  values: unknown[] = [],
): Promise<{ affectedRows: number; insertId: number }> {
  const [result] = await pool.query(sql, values as any[]);
  const info = result as { affectedRows: number; insertId: number };
  return { affectedRows: info.affectedRows ?? 0, insertId: info.insertId ?? 0 };
}