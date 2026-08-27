import { execute } from "./connection.ts";
import { seedDatabase } from "./seed.ts";
import { seedKenyaLaws } from "../backend/scripts/seed_kenya_laws.ts";

function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let dollarQuote: string | null = null;

  for (let i = 0; i < sql.length; i++) {
    const char = sql[i];
    const next = sql[i + 1];

    if (dollarQuote) {
      if (sql.startsWith(dollarQuote, i)) {
        current += dollarQuote;
        i += dollarQuote.length - 1;
        dollarQuote = null;
      } else {
        current += char;
      }
      continue;
    }

    const dollarQuoteMatch = sql.slice(i).match(/^\$[A-Za-z_0-9]*\$/);
    if (dollarQuoteMatch && !inSingleQuote && !inDoubleQuote) {
      dollarQuote = dollarQuoteMatch[0];
      current += dollarQuote;
      i += dollarQuote.length - 1;
      continue;
    }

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

    try {
      await execute(statement);
    } catch (error) {
      const databaseError = error as { fields?: { code?: string } };
      if (databaseError.fields?.code === "42710") {
        console.log("NOTICE: constraint already exists, skipping");
        continue;
      }
      throw error;
    }
  }
}

export async function runMigrationsAndSeed() {
  // Run the single consolidated schema file
  const schemaPath = "./database/schema/schema.sql";
  console.log(`📋 Running consolidated schema: ${schemaPath}`);
  await applySqlFile(schemaPath);

  // Seed the database with default data (tenants, users, templates)
  await seedDatabase();

  // Seed legal statutes for RAG (Kenyan & General law)
  await seedKenyaLaws();

  return {
    appliedFiles: [schemaPath],
    seeded: true,
  };
}

export async function runSchemaOnly() {
  const schemaPath = "./database/schema/schema.sql";
  console.log(`📋 Running consolidated schema: ${schemaPath}`);
  await applySqlFile(schemaPath);
  return {
    appliedFiles: [schemaPath],
    seeded: false,
  };
}

// Run directly if called as a script
if (import.meta.main) {
  runMigrationsAndSeed().then(() => Deno.exit(0)).catch(() => Deno.exit(1));
}
