// db/models/department.ts
import { getConnection } from "../connection.ts";

export type Department = {
  department_id: string; // UUID
  tenant_id: string; // UUID
  name: string;
};

export async function getAllDepartments(tenantId: string) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM departments WHERE tenant_id = $1 ORDER BY name
    `,
      [tenantId],
    );
    // @ts-ignore: mock
    return result.rows || [];
  } finally {
    conn.release();
  }
}

export async function getDepartmentById(id: string, tenantId: string) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM departments WHERE department_id = $1 AND tenant_id = $2
    `,
      [id, tenantId],
    );
    // @ts-ignore: mock
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function createDepartment(name: string, tenantId: string) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      INSERT INTO departments (name, tenant_id) VALUES ($1, $2) RETURNING department_id
    `,
      [name, tenantId],
    );
    // @ts-ignore: mock
    return result.rows[0]?.department_id;
  } finally {
    conn.release();
  }
}
