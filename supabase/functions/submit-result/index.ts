import { withSupabase } from "npm:@supabase/server@1";

type EventName = "wordhunt" | "codedebugging" | "coderush" | "techpicto";

const EVENT_CONFIG: Record<
  EventName,
  { table: string; accessCodeSecret: string }
> = {
  wordhunt: {
    table: "wordhunt_results",
    accessCodeSecret: "ACCESS_CODE_WORDHUNT",
  },
  codedebugging: {
    table: "codedebugging_results",
    accessCodeSecret: "ACCESS_CODE_CODEDEBUGGING",
  },
  coderush: {
    table: "coderush_results",
    accessCodeSecret: "ACCESS_CODE_CODERUSH",
  },
  techpicto: {
    table: "techpicto_results",
    accessCodeSecret: "ACCESS_CODE_TECHPICTO",
  },
};

const getAllowedOrigins = (): string[] => {
  const configured = Deno.env.get("ALLOWED_ORIGINS") ?? "";
  return configured
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const getCorsHeaders = (req: Request): HeadersInit => {
  const requestOrigin = req.headers.get("origin") ?? "";
  const allowedOrigins = getAllowedOrigins();
  const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
    requestOrigin
  );

  const allowOrigin =
    requestOrigin && (isLocalhost || allowedOrigins.includes(requestOrigin))
      ? requestOrigin
      : allowedOrigins[0] ?? "http://localhost:5173";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};

const jsonResponse = (
  body: Record<string, unknown>,
  status: number,
  corsHeaders: HeadersInit
) => Response.json(body, { status, headers: corsHeaders });

const cleanString = (value: unknown, maxLen = 120): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
};

const parseIntegerInRange = (
  value: unknown,
  min: number,
  max: number
): number | null => {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(num) || num < min || num > max) return null;
  return num;
};

const parseCgpa = (value: unknown): number | null => {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 10) return null;
  return Math.round(num * 100) / 100;
};

export default {
  fetch: withSupabase({ auth: "none" }, async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405, corsHeaders);
    }

    let body: Record<string, unknown>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return jsonResponse(
          { error: "Invalid request body" },
          400,
          corsHeaders
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400, corsHeaders);
    }

    const eventNameRaw = cleanString(body.eventName, 32)?.toLowerCase();
    if (!eventNameRaw || !(eventNameRaw in EVENT_CONFIG)) {
      return jsonResponse({ error: "Invalid event name" }, 400, corsHeaders);
    }
    const eventName = eventNameRaw as EventName;
    const config = EVENT_CONFIG[eventName];

    // Validate access code against server-side secret (never stored in DB)
    const expectedAccessCode = Deno.env.get(config.accessCodeSecret);
    if (!expectedAccessCode) {
      console.error(`Missing required secret: ${config.accessCodeSecret}`);
      return jsonResponse(
        { error: "Event submission is not configured" },
        500,
        corsHeaders
      );
    }

    const submittedAccessCode =
      typeof body.accessCode === "string" ? body.accessCode.trim() : "";
    if (!submittedAccessCode || submittedAccessCode !== expectedAccessCode) {
      return jsonResponse(
        { error: "Invalid access code" },
        403,
        corsHeaders
      );
    }

    // Validate common required fields
    const name = cleanString(body.name, 120);
    const rollNo = cleanString(body.rollNo, 40);
    const course = cleanString(body.course, 40);
    const year = cleanString(body.year, 10);
    const branch = cleanString(body.branch, 40);
    const isTeam = Boolean(body.isTeam);
    const teammateRollNo = isTeam
      ? cleanString(body.teammateRollNo, 40)
      : null;

    if (!name || !rollNo || !course || !year || !branch) {
      return jsonResponse(
        { error: "Missing or invalid participant details" },
        400,
        corsHeaders
      );
    }

    if (isTeam && !teammateRollNo) {
      return jsonResponse(
        { error: "Teammate roll number is required for team entries" },
        400,
        corsHeaders
      );
    }

    const score = parseIntegerInRange(body.score, 0, 10000);
    const timeTaken = parseIntegerInRange(body.timeTaken, 0, 86400);
    const cgpa = parseCgpa(body.cgpa);

    if (score === null || timeTaken === null || cgpa === null) {
      return jsonResponse(
        { error: "Invalid score, timeTaken, or cgpa value" },
        400,
        corsHeaders
      );
    }

    // Build explicit snake_case row (accessCode is intentionally omitted)
    const row: Record<string, unknown> = {
      name: name.toUpperCase(),
      roll_no: rollNo.toUpperCase(),
      course,
      year,
      branch,
      is_team: isTeam,
      teammate_roll_no: teammateRollNo ? teammateRollNo.toUpperCase() : null,
      score,
      time_taken: timeTaken,
      cgpa,
    };

    // Validate event-specific fields
    if (eventName === "wordhunt") {
      const totalWords = parseIntegerInRange(body.totalWords, 1, 500);
      if (totalWords === null) {
        return jsonResponse(
          { error: "Invalid totalWords value" },
          400,
          corsHeaders
        );
      }
      row.total_words = totalWords;
    } else if (eventName === "codedebugging") {
      const language = cleanString(body.language, 30);
      const difficulty = cleanString(body.difficulty, 30);
      const totalLevels = parseIntegerInRange(body.totalLevels, 1, 500);
      if (!language || !difficulty || totalLevels === null) {
        return jsonResponse(
          { error: "Invalid Code Debugging fields" },
          400,
          corsHeaders
        );
      }
      row.language = language;
      row.difficulty = difficulty;
      row.total_levels = totalLevels;
    } else if (eventName === "coderush") {
      const language = cleanString(body.language, 30);
      const totalQuestions = parseIntegerInRange(body.totalQuestions, 1, 500);
      if (!language || totalQuestions === null) {
        return jsonResponse(
          { error: "Invalid Code Rush fields" },
          400,
          corsHeaders
        );
      }
      row.language = language;
      row.total_questions = totalQuestions;
    } else if (eventName === "techpicto") {
      const correctCount = parseIntegerInRange(body.correctCount, 0, 500);
      const totalQuestions = parseIntegerInRange(body.totalQuestions, 1, 500);
      if (
        correctCount === null ||
        totalQuestions === null ||
        correctCount > totalQuestions
      ) {
        return jsonResponse(
          { error: "Invalid Tech Picto fields" },
          400,
          corsHeaders
        );
      }
      row.correct_count = correctCount;
      row.total_questions = totalQuestions;
    }

    try {
      const { error } = await ctx.supabaseAdmin.from(config.table).insert(row);
      if (error) {
        console.error(`Insert error for ${config.table}:`, error);
        return jsonResponse(
          { error: "Failed to save result" },
          500,
          corsHeaders
        );
      }

      return jsonResponse({ message: "Result submitted" }, 201, corsHeaders);
    } catch (error) {
      console.error("Submit result error:", error);
      return jsonResponse(
        { error: "Failed to save result" },
        500,
        corsHeaders
      );
    }
  }),
};
