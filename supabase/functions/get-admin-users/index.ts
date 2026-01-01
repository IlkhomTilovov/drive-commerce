import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const { data: { user: caller }, error: callerError } = await supabaseClient.auth.getUser();
    if (callerError || !caller) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if caller is super_admin
    const { data: callerRole } = await supabaseAdmin
      .from("admin_roles")
      .select("role")
      .eq("user_id", caller.id)
      .maybeSingle();

    if (!callerRole || callerRole.role !== "super_admin") {
      return new Response(
        JSON.stringify({ error: "Forbidden: Only SuperAdmin can view admin users" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get all admin roles with profiles
    const { data: adminRoles, error: rolesError } = await supabaseAdmin
      .from("admin_roles")
      .select("user_id, role, created_at");

    if (rolesError) {
      return new Response(
        JSON.stringify({ error: "Failed to fetch admin roles" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get admin profiles
    const { data: profiles } = await supabaseAdmin
      .from("admin_profiles")
      .select("user_id, full_name, status, created_at");

    // Get user emails from auth.users
    const userIds = adminRoles.map(r => r.user_id);
    const users: { id: string; email: string }[] = [];
    
    for (const userId of userIds) {
      const { data: userData } = await supabaseAdmin.auth.admin.getUserById(userId);
      if (userData?.user) {
        users.push({ id: userData.user.id, email: userData.user.email || "" });
      }
    }

    // Combine data
    const adminUsers = adminRoles.map(role => {
      const profile = profiles?.find(p => p.user_id === role.user_id);
      const user = users.find(u => u.id === role.user_id);
      
      return {
        id: role.user_id,
        email: user?.email || "",
        fullName: profile?.full_name || "",
        role: role.role,
        status: profile?.status || "active",
        createdAt: role.created_at,
      };
    });

    return new Response(
      JSON.stringify({ users: adminUsers }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
