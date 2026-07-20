import { execute } from "./connection.ts";
import { seedDatabase } from "./seed.ts";

function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let inSingleQuote = false;
  let inDoubleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const char = sql[i];
    const next = sql[i + 1];

    if (char === "'" && !inDoubleQuote && (i === 0 || sql[i - 1] !== "\\")) {
      inSingleQuote = !inSingleQuote;
      current += char;
      continue;
    }

    if (char === '"' && !inSingleQuote && (i === 0 || sql[i - 1] !== "\\")) {
      inDoubleQuote = !inDoubleQuote;
      current += char;
      continue;
    }

    if (char === ";" && !inSingleQuote && !inDoubleQuote) {
      const statement = current.trim();
      if (statement) {
        statements.push(statement);
      }
      current = "";
      continue;
    }

    if (char === "-" && next === "-" && !inSingleQuote && !inDoubleQuote) {
      const newlineIndex = sql.indexOf("\n", i);
      if (newlineIndex >= 0) {
        current += sql.slice(i, newlineIndex);
        i = newlineIndex - 1;
        continue;
      }
    }

    current += char;
  }

  const trailing = current.trim();
  if (trailing) {
    statements.push(trailing);
  }

  return statements;
}

async function applySqlFile(filePath: string) {
  const sql = await Deno.readTextFile(filePath);
  const statements = splitSqlStatements(sql);
  for (const statement of statements) {
    if (!statement || statement.startsWith("--")) {
      continue;
    }

    await execute(statement);
  }
}

export async function runMigrationsAndSeed() {
  if (Deno.env.get("MOCK_DB") === "true") {
    console.log(
      "⚠️ MOCK_DB=true; skipping migration execution and seed scripts.",
    );
    return {
      appliedFiles: [] as string[],
      seeded: true,
    };
  }

  const schemaPath = "./database/schema/schema.sql";
  const migrationsDir = "./database/migrations";
  const filesToApply: string[] = [schemaPath];

  for await (const dirEntry of Deno.readDir(migrationsDir)) {
    if (dirEntry.isFile && dirEntry.name.endsWith(".sql")) {
      filesToApply.push(`${migrationsDir}/${dirEntry.name}`);
    }
  }

  filesToApply.sort((a, b) => {
    const aName = a.split("/").pop() ?? a;
    const bName = b.split("/").pop() ?? b;
    if (aName === "schema.sql") return -1;
    if (bName === "schema.sql") return 1;
    return aName.localeCompare(bName);
  });

  for (const filePath of filesToApply) {
    try {
      await applySqlFile(filePath);
    } catch (error) {
      console.error(`❌ Failed while applying ${filePath}:`, error);
      throw error;
    }
  }

  await seedDatabase();

  return {
    appliedFiles: filesToApply,
    seeded: true,
  };
}
