// routes/api/attachments/upload/[id].ts
import { Handlers } from "$fresh/server.ts";
import { createAttachment } from "../../../../../database/models/attachment.ts";
import { forbidGuestWrites } from "../../../../../utils/guards.ts";
import { getMOUById } from "../../../../../database/models/mou.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "image/gif",
  "text/plain",
  "text/markdown",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".txt",
  ".md",
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function sanitizeFilename(name: string): string {
  // Strip path separators, null bytes, and dangerous characters
  return name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, ".")
    .replace(/^\.+/, "")
    .slice(0, 200);
}

async function saveFile(file: File, mouId: string): Promise<string> {
  const uploadsDir = "./static/uploads";
  try {
    await Deno.mkdir(uploadsDir, { recursive: true });
  } catch (_) {
    // Directory already exists
  }

  const timestamp = new Date().getTime();
  const safeName = sanitizeFilename(file.name);
  const fileName = `${timestamp}-${mouId.slice(0, 8)}-${safeName}`;
  const filePath = `${uploadsDir}/${fileName}`;

  const bytes = await file.arrayBuffer();
  await Deno.writeFile(filePath, new Uint8Array(bytes));

  return `/static/uploads/${fileName}`;
}

type UserState = {
  user?: {
    id: string;
    tenant_id: string;
  };
};

export const handler: Handlers<unknown, UserState> = {
  async POST(req, ctx) {
    const blocked = forbidGuestWrites(req, ctx.state.user ?? null);
    if (blocked) return blocked;

    const userId = ctx.state.user?.id;
    const tenantId = ctx.state.user?.tenant_id;
    if (!userId || !tenantId) {
      return new Response("Unauthorized", { status: 401 });
    }

    const { id } = ctx.params;

    // Verify the MOU belongs to this tenant
    const mou = await getMOUById(id, tenantId);
    if (!mou) {
      return new Response("Agreement not found", { status: 404 });
    }

    try {
      const formData = await req.formData();
      const file = formData.get("file") as File;
      if (!file) {
        return new Response("No file uploaded", { status: 400 });
      }

      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        return new Response(
          JSON.stringify({ error: "File too large. Maximum size is 10MB." }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Validate file type by extension
      const ext = "." + file.name.split(".").pop()?.toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return new Response(
          JSON.stringify({
            error:
              `File type "${ext}" not allowed. Accepted: PDF, DOCX, PNG, JPG, GIF, TXT, MD.`,
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Validate MIME type if provided
      if (file.type && !ALLOWED_TYPES.has(file.type)) {
        // Some browsers send empty MIME types, so only reject if it's a wrong type
        if (file.type !== "application/octet-stream" && file.type !== "") {
          return new Response(
            JSON.stringify({ error: `File type "${file.type}" not allowed.` }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }
      }

      const category = formData.get("category")?.toString() as
        | "Draft"
        | "Signed"
        | "Annex"
        | "Amendment"
        | "Other";
      const version = Number(formData.get("version")) || 1;

      const fileUrl = await saveFile(file, id);

      await createAttachment({
        mou_id: Number(id),
        category,
        file_name: file.name,
        storage_url: fileUrl,
        version,
        uploaded_by: Number(userId),
      });

      return new Response(
        JSON.stringify({ success: true, url: fileUrl }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      );
    } catch (error) {
      console.error("Error uploading file:", error);
      return new Response("Error uploading file", { status: 500 });
    }
  },
};
