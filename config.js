/* Lift log settings for the GitHub Pages version.
   Fill these in from Supabase › Project Settings › API (the URL and the anon public key).
   The anon key is safe to publish: Row Level Security in supabase/schema.sql keeps each user's data private.
   Never put your Anthropic key or the service_role key here. */
window.LIFTLOG_CONFIG = {
  supabaseUrl: "https://opjxkvkbwrdhikcishnw.supabase.co",
  supabaseAnonKey: "sb_publishable_U5BDcDALry8TSvcm9thS9Q_b2ki2-ec",  // publishable key, safe to share
  googleClientId: "616251333548-h6km8iupjb4j46tbnshtlbcon7b1mqqi.apps.googleusercontent.com",  // public, safe to share
  coachUrl: "",         // optional; defaults to <supabaseUrl>/functions/v1/coach
  defaultGoals: ""      // what new users see in the coach's goals box (blank = empty)
};
