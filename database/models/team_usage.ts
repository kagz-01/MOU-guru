import { queryObject } from "../connection.ts";

export interface TeamMemberUsage {
  id: string;
  name: string;
  email: string;
  role: string;
  tokens_used: number;
  agreements_created: number;
  ai_scans: number;
  pdf_downloads: number;
  last_active: string;
  monthly_budget: number | null;
}

export async function getTeamUsageStats(
  tenantId: string,
): Promise<TeamMemberUsage[]> {
  const sql = `
    WITH user_agreements AS (
      SELECT created_by, COUNT(*) as agreements_count
      FROM mous
      WHERE tenant_id = $1
      GROUP BY created_by
    ),
    user_ai_scans AS (
      SELECT a.user_id, COUNT(*) as scan_count
      FROM audit_logs a
      JOIN mous m ON a.mou_id = m.mou_id
      WHERE m.tenant_id = $1 AND a.action = 'analyze_risk'
      GROUP BY a.user_id
    )
    SELECT 
      u.user_id as id,
      u.full_name as name,
      u.email,
      u.role,
      u.last_login,
      u.created_at,
      COALESCE(ua.agreements_count, 0) as agreements_created,
      COALESCE(uas.scan_count, 0) as ai_scans
    FROM app_users u
    LEFT JOIN user_agreements ua ON u.user_id::text = ua.created_by::text
    LEFT JOIN user_ai_scans uas ON u.user_id = uas.user_id
    WHERE u.tenant_id = $1 AND u.is_active = true
  `;

  const result = await queryObject<{
    id: string;
    name: string;
    email: string;
    role: string;
    last_login: Date | null;
    created_at: Date;
    agreements_created: number;
    ai_scans: number;
  }>(sql, [tenantId]);

  return result.map((row) => {
    // Calculate last active relative string
    let lastActiveStr = "Never";
    if (row.last_login) {
      const now = new Date();
      const lastLogin = new Date(row.last_login);
      const diffTime = Math.abs(now.getTime() - lastLogin.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays <= 1) {
        lastActiveStr = "Today";
      } else if (diffDays === 2) {
        lastActiveStr = "Yesterday";
      } else {
        lastActiveStr = `${diffDays} days ago`;
      }
    } else {
      // fallback to created_at if never logged in
      const diffTime = Math.abs(
        new Date().getTime() - new Date(row.created_at).getTime(),
      );
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays <= 1) lastActiveStr = "Joined Today";
      else lastActiveStr = `Joined ${diffDays} days ago`;
    }

    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      tokens_used: 0, // Mocked for now as per plan
      agreements_created: Number(row.agreements_created),
      ai_scans: Number(row.ai_scans),
      pdf_downloads: 0, // Mocked for now
      last_active: lastActiveStr,
      monthly_budget: null, // Mocked for now
    };
  });
}
