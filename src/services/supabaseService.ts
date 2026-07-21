import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = (): boolean => {
  return !!supabaseUrl && !!supabaseAnonKey && supabaseUrl !== "YOUR_SUPABASE_URL" && supabaseAnonKey !== "YOUR_SUPABASE_ANON_KEY";
};

// Lazy initialization of Supabase client to prevent crashes if variables are missing
let supabaseInstance: ReturnType<typeof createClient> | null = null;

export const getSupabase = () => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
  }
  return supabaseInstance;
};

export interface ChatMessage {
  id?: string;
  sender: "user" | "tuhina";
  text: string;
  created_at?: string;
  session_id: string;
}

/**
 * SQL script to create the table in Supabase SQL Editor:
 * 
 * CREATE TABLE chat_history (
 *   id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 *   created_at TIMESTAMPTZ DEFAULT NOW(),
 *   sender TEXT NOT NULL,
 *   text TEXT NOT NULL,
 *   session_id TEXT NOT NULL DEFAULT 'default_session'
 * );
 * 
 * -- Enable Row Level Security (RLS) if you want, or create an access policy.
 * -- To allow anonymous reads/writes for testing:
 * CREATE POLICY "Allow public access" ON chat_history
 *   FOR ALL USING (true) WITH CHECK (true);
 */

export async function fetchSupabaseHistory(sessionId: string = "default_session"): Promise<{ sender: "user" | "tuhina"; text: string }[]> {
  const supabase = getSupabase();
  if (!supabase) {
    console.log("Supabase is not configured yet.");
    return [];
  }

  try {
    const { data, error } = await (supabase.from("chat_history") as any)
      .select("sender, text")
      .eq("session_id", sessionId)
      .order("id", { ascending: true });

    if (error) {
      // If table is missing, log a clean error and fallback
      if (error.code === "PGRST116" || error.message.includes("does not exist")) {
        console.warn("Table 'chat_history' does not exist in Supabase yet. Please run the SQL setup script.");
      } else {
        console.error("Supabase fetch error:", error);
      }
      return [];
    }

    return (data || []).map((msg: any) => ({
      sender: msg.sender as "user" | "tuhina",
      text: msg.text,
    }));
  } catch (err) {
    console.error("Failed to fetch history from Supabase:", err);
    return [];
  }
}

export async function insertSupabaseMessage(
  sender: "user" | "tuhina",
  text: string,
  sessionId: string = "default_session"
): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;

  try {
    const { error } = await (supabase.from("chat_history") as any)
      .insert([
        {
          sender,
          text,
          session_id: sessionId,
        },
      ]);

    if (error) {
      console.error("Supabase insert error:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Failed to insert message to Supabase:", err);
    return false;
  }
}

export async function clearSupabaseHistory(sessionId: string = "default_session"): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;

  try {
    const { error } = await (supabase.from("chat_history") as any)
      .delete()
      .eq("session_id", sessionId);

    if (error) {
      console.error("Supabase delete error:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Failed to delete chat history from Supabase:", err);
    return false;
  }
}
