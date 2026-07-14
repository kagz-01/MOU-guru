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
    const result = await conn.queryObject<Department>`
      SELECT * FROM departments WHERE tenant_id = ${tenantId} ORDER BY name
    `;
    // @ts-ignore: mock
    return result.rows || [];
  } finally {
    conn.release();
  }
}

export async function getDepartmentById(id: string, tenantId: string) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Department>`
      SELECT * FROM departments WHERE department_id = ${id} AND tenant_id = ${tenantId}
    `;
    // @ts-ignore: mock
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function createDepartment(name: string, tenantId: string) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<{ department_id: string }>`
      INSERT INTO departments (name, tenant_id) VALUES (${name}, ${tenantId}) RETURNING department_id
    `;
    // @ts-ignore: mock
    return result.rows[0]?.department_id;
  } finally {
    conn.release();
  }
}
