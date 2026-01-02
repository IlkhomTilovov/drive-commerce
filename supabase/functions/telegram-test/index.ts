import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type TelegramTestPayload = {
  botToken?: string;
  chatId?: string;
};

const extractBotToken = (raw: string) => {
  const match = raw.match(/(\d+:[A-Za-z0-9_-]{20,})/);
  return (match?.[1] ?? raw).trim();
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ ok: false, error: "Missing authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      console.log("telegram-test unauthorized", userError);
      return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Admin-only
    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from("admin_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (roleError || !roleRow) {
      console.log("telegram-test role check failed", roleError);
      return new Response(JSON.stringify({ ok: false, error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const isAdmin = ["admin", "super_admin", "moderator"].includes(String(roleRow.role));
    if (!isAdmin) {
      return new Response(JSON.stringify({ ok: false, error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let payload: TelegramTestPayload = {};
    try {
      payload = await req.json();
    } catch {
      payload = {};
    }

    let botToken = payload.botToken?.trim() ?? "";
    let chatId = payload.chatId?.trim() ?? "";

    // Fallback to saved settings
    if (!botToken || !chatId) {
      const { data: settings, error: settingsError } = await supabaseAdmin
        .from("telegram_settings")
        .select("bot_token, chat_id, is_enabled")
        .limit(1)
        .maybeSingle();

      if (settingsError) {
        console.log("telegram-test settings read error", settingsError);
        return new Response(JSON.stringify({ ok: false, error: "Failed to read Telegram settings" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!settings?.is_enabled) {
        return new Response(JSON.stringify({ ok: false, error: "Telegram notifications are disabled" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      botToken = settings?.bot_token?.toString() ?? "";
      chatId = settings?.chat_id?.toString() ?? "";
    }

    botToken = extractBotToken(botToken);

    if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(botToken)) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: "Bot token noto‘g‘ri. BotFather tokenini (123:ABC...) kiriting.",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!chatId) {
      return new Response(JSON.stringify({ ok: false, error: "Chat ID kiritilmagan" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const text = "✅ Test xabari\n\nTelegram integratsiyasi muvaffaqiyatli ishlayapti!";

    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
    console.log("telegram-test sending", { chatId });

    const tgRes = await fetch(telegramUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });

    const tgJson = await tgRes.json().catch(() => ({}));

    if (!tgRes.ok || !tgJson?.ok) {
      const description = tgJson?.description ?? `HTTP ${tgRes.status}`;
      console.log("telegram-test telegram error", { status: tgRes.status, description });
      return new Response(JSON.stringify({ ok: false, error: description }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("telegram-test error:", error);
    return new Response(JSON.stringify({ ok: false, error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
