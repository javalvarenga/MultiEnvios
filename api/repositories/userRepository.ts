import { callRows, callProcedure } from "../db/client.js";
import type { User } from "../models/types.js";

interface UserRow {
  id: string;
  email: string;
  password: string;
  name: string;
  balance: number;
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    password: row.password,
    name: row.name,
    balance: Number(row.balance),
  };
}

export const userRepository = {
  async findByEmail(email: string): Promise<User | undefined> {
    // Correccion (userRepository.ts:24): desenredaba a mano el resultset del
    // CALL (`result[0][0]`); `callRows` es el helper comun del pool para el
    // primer resultset de un stored procedure.
    const rows = await callRows<UserRow>(
      "CALL sp_GetUserByEmail(?)",
      [email],
    );
    return rows[0] ? toUser(rows[0]) : undefined;
  },

  async findById(id: string): Promise<User | undefined> {
    // Correccion (userRepository.ts:32): misma causa que `findByEmail`.
    const rows = await callRows<UserRow>(
      "CALL sp_GetUserById(?)",
      [id],
    );
    return rows[0] ? toUser(rows[0]) : undefined;
  },

  async create(email: string, password: string, name: string): Promise<User | undefined> {
    await callProcedure("CALL sp_InsertUser(?, ?, ?)", [
      email,
      password,
      name,
    ]);
    return this.findByEmail(email);
  },

  async updateBalance(id: string, delta: number): Promise<void> {
    await callProcedure("CALL sp_UpdateUserBalance(?, ?)", [
      id,
      delta,
    ]);
  },
};