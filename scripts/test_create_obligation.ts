// @ts-nocheck: mock test bypass
import * as obligationModel from "../database/models/obligation.ts";

async function main() {
  try {
    const ob = await obligationModel.createObligation({
      mou_id: "0a5b6d5d-3d66-4196-8ffc-935663d74c4c",
      responsible_party_id: "002d80fb-9688-40ac-a6d4-a9ca4287afed",
      title: "Deliver 100 units",
      description: "Party A must deliver 100 units by the specified date.",
      obligation_type: "delivery",
      due_date: new Date("2026-12-31"),
      due_date_type: "fixed",
      recurring_pattern: undefined,
      status: "Pending",
      extracted_by_ai: false,
      ai_confidence_score: 0.9,
      reminder_days_before: 7,
    });
    console.log("Inserted obligation:", ob);
  } catch (e) {
    console.error("Failed to insert obligation:", e);
    Deno.exit(1);
  }
}

if (import.meta.main) main();
