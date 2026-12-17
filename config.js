/* Lift log settings for the GitHub Pages version.
   Fill these in from Supabase › Project Settings › API (the URL and the anon public key).
   The anon key is safe to publish: Row Level Security in supabase/schema.sql keeps each user's data private.
   Never put your Anthropic key or the service_role key here. */
window.LIFTLOG_CONFIG = {
  supabaseUrl: "",      // e.g. "https://abcd1234.supabase.co"
  supabaseAnonKey: "",  // e.g. "eyJhbGciOi..."
  coachUrl: "",         // optional; defaults to <supabaseUrl>/functions/v1/coach
  defaultGoals: ""      // what new users see in the coach's goals box (blank = empty)
};
