import { Handlers } from "$fresh/server.ts";

// Simple mock extraction for the final year project prototype.
// In a production environment, this would send the file bytes to Gemini 1.5 Flash
// using the File API for accurate multi-modal extraction.
export const handler: Handlers = {
  async POST(req) {
    try {
      const formData = await req.formData();
      const file = formData.get("file") as File;

      if (!file) {
        return new Response(JSON.stringify({ error: "No file provided" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      console.log(
        `Processing file: ${file.name} (${file.type || "unknown MIME type"}, ${file.size} bytes)`,
      );

      // Accept any uploaded document format here; the extractor is format-agnostic.
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Return simulated extracted data
      return new Response(
        JSON.stringify({
          title: "Strategic Partnership Agreement (Extracted)",
          description:
            "This MOU establishes a framework for cooperation between the parties regarding technical innovation and resource sharing.",
          start_date: new Date().toISOString().split("T")[0],
          end_date:
            new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
              .split("T")[0],
          governing_law: "Laws of Kenya",
        }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (error) {
      console.error("Extraction error:", error);
      return new Response(JSON.stringify({ error: "Extraction failed" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
