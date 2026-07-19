import { execute, queryObject } from "../connection.ts";

export type ExperienceStateRow = {
  mou_id: string;
  profile_json: Record<string, unknown>;
  last_updated: Date;
};

export async function getExperienceStateByMOU(
  mouId: string,
): Promise<Record<string, unknown> | null> {
  const rows = await queryObject<ExperienceStateRow>(
    `SELECT profile_json, last_updated FROM experience_states WHERE mou_id = $1`,
    [mouId],
  );
  return rows[0]?.profile_json ?? null;
}

export async function saveExperienceState(
  mouId: string,
  profile: Record<string, unknown>,
): Promise<void> {
  await execute(
    `INSERT INTO experience_states (mou_id, profile_json, last_updated)
     VALUES ($1, $2, CURRENT_TIMESTAMP)
     ON CONFLICT (mou_id) DO UPDATE SET profile_json = $2, last_updated = CURRENT_TIMESTAMP`,
    [mouId, profile],
  );
}

export async function getAllPersistedExperienceStates(): Promise<
  ExperienceStateRow[]
> {
  return await queryObject<ExperienceStateRow>(
    `SELECT mou_id, profile_json, last_updated FROM experience_states`,
  );
}
