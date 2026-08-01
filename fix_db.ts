import { execute } from "./database/connection.ts";
async function fix() {
  try {
    await execute(
      "ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS whatsapp_number VARCHAR(50);",
    );
    console.log("Fixed DB (notification_preferences)");
  } catch (e) {
    console.error(e);
  }
}
fix();
