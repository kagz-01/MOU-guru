export interface RuntimeConfigResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  env: {
    appEnv: string;
    isProduction: boolean;
  };
}

export function getAppEnvironment(
  env: Record<string, string | undefined> = Deno.env.toObject(),
): string {
  return (env.APP_ENV || env.NODE_ENV || env.ENVIRONMENT || "development")
    .toLowerCase();
}

export function isProductionEnvironment(
  env: Record<string, string | undefined> = Deno.env.toObject(),
): boolean {
  const appEnv = getAppEnvironment(env);
  return appEnv === "production" || appEnv === "prod";
}

export function validateRuntimeConfig(
  env: Record<string, string | undefined> = Deno.env.toObject(),
): RuntimeConfigResult {
  const appEnv = getAppEnvironment(env);
  const isProduction = isProductionEnvironment(env);
  const errors: string[] = [];
  const warnings: string[] = [];

  const jwtSecret = (env.JWT_SECRET || "").trim();
  if (!jwtSecret) {
    if (isProduction) {
      errors.push("JWT_SECRET is required in production mode.");
    } else {
      warnings.push(
        "JWT_SECRET is not set; using development fallback values.",
      );
    }
  } else if (
    isProduction &&
    /change_this|your-secret|example|placeholder/i.test(jwtSecret)
  ) {
    errors.push("JWT_SECRET still contains a placeholder value.");
  }

  const databaseUrl = (env.DATABASE_URL || "").trim();
  const dbHost = (env.DB_HOST || "").trim();
  const dbName = (env.DB_NAME || "").trim();
  if (!databaseUrl && !(dbHost && dbName)) {
    if (isProduction) {
      errors.push(
        "DATABASE_URL or DB_HOST/DB_NAME must be configured in production mode.",
      );
    } else {
      warnings.push(
        "Database settings are not configured; the app may run in mock mode.",
      );
    }
  }

  if (!env.OPENROUTER_API_KEY && !env.OLLAMA_URL) {
    if (isProduction) {
      warnings.push(
        "No LLM provider is configured; AI features will degrade gracefully.",
      );
    } else {
      warnings.push(
        "No LLM provider is configured; AI features will fall back to local behavior.",
      );
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    env: {
      appEnv,
      isProduction,
    },
  };
}

export function ensureRuntimeConfig(
  env: Record<string, string | undefined> = Deno.env.toObject(),
): RuntimeConfigResult {
  const result = validateRuntimeConfig(env);
  if (!result.isValid) {
    throw new Error(
      `Invalid runtime configuration: ${result.errors.join(" ")}`,
    );
  }
  return result;
}
