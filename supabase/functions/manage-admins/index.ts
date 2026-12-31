import { withSupabase } from "npm:@supabase/server@1";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405, corsHeaders);
    }

    const callerId =
      ctx.jwtClaims?.sub ??
      (ctx.userClaims as { sub?: string; id?: string } | undefined)?.sub ??
      (ctx.userClaims as { sub?: string; id?: string } | undefined)?.id;
    const callerRole = ctx.jwtClaims?.app_metadata?.role;

    if (!callerId || typeof callerId !== "string") {
      return jsonResponse(
        { error: "Unable to verify caller identity" },
        401,
        corsHeaders
      );
    }

    if (callerRole !== "primary_admin") {
      return jsonResponse(
        { error: "Primary Admin access required" },
        403,
        corsHeaders
      );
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

    const { action, email, userId } = body;

    try {
      const admin = ctx.supabaseAdmin;

      if (action === "invite") {
        const normalizedEmail =
          typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
          return jsonResponse(
            { error: "Valid email required" },
            400,
            corsHeaders
          );
        }

        const { data, error } = await admin.auth.admin.inviteUserByEmail(
          normalizedEmail
        );

        if (error) {
          const msg = error.message?.toLowerCase() ?? "";
          if (
            msg.includes("already") ||
            msg.includes("registered") ||
            error.status === 422
          ) {
            return jsonResponse(
              {
                error:
                  "A user with this email already exists. Use promote instead.",
              },
              409,
              corsHeaders
            );
          }
          throw error;
        }

        if (!data?.user?.id) {
          return jsonResponse(
            { error: "Invitation did not return a user ID" },
            502,
            corsHeaders
          );
        }

        const existingRole = data.user.app_metadata?.role;
        if (existingRole === "primary_admin") {
          return jsonResponse(
            { error: "Cannot modify the Primary Admin" },
            403,
            corsHeaders
          );
        }

        const { error: roleError } = await admin.auth.admin.updateUserById(
          data.user.id,
          { app_metadata: { ...data.user.app_metadata, role: "admin" } }
        );

        if (roleError) {
          console.error("Failed to assign admin role after invite:", roleError);
          return jsonResponse(
            {
              error:
                "Invitation was sent, but assigning the admin role failed. Please promote the user manually.",
              userId: data.user.id,
            },
            500,
            corsHeaders
          );
        }

        return jsonResponse(
          { message: "Admin invitation sent", userId: data.user.id },
          200,
          corsHeaders
        );
      }

      if (action === "promote" || action === "revoke") {
        if (typeof userId !== "string" || !UUID_REGEX.test(userId)) {
          return jsonResponse(
            { error: "Valid UUID user ID required" },
            400,
            corsHeaders
          );
        }

        if (userId === callerId) {
          return jsonResponse(
            { error: "You cannot modify your own role" },
            403,
            corsHeaders
          );
        }

        const { data: target, error: getError } =
          await admin.auth.admin.getUserById(userId);

        if (getError || !target?.user) {
          return jsonResponse({ error: "User not found" }, 404, corsHeaders);
        }

        if (target.user.app_metadata?.role === "primary_admin") {
          return jsonResponse(
            { error: "Cannot modify the Primary Admin" },
            403,
            corsHeaders
          );
        }

        const newRole = action === "promote" ? "admin" : "participant";

        const { error } = await admin.auth.admin.updateUserById(userId, {
          app_metadata: {
            ...target.user.app_metadata,
            role: newRole,
          },
        });

        if (error) throw error;

        return jsonResponse(
          { message: `User role updated to ${newRole}` },
          200,
          corsHeaders
        );
      }

      return jsonResponse({ error: "Invalid action" }, 400, corsHeaders);
    } catch (error) {
      console.error("Admin management error:", error);
      return jsonResponse(
        { error: "Admin management operation failed" },
        500,
        corsHeaders
      );
    }
  }),
};
