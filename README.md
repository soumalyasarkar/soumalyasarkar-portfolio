# Portfolio

## Backend setup
1. Create a Supabase project, then run:
       npx supabase init
       npx supabase login
       npx supabase link --project-ref YOUR_REF
       npx supabase db push --remote
2. In Supabase Authentication, turn off new sign-ups and create your own user.
3. In the SQL editor, make that user the admin:
       insert into public.admins (user_id) values ('YOUR_USER_ID');
4. Create a Turnstile widget in Cloudflare.
5. Copy .env.example to .dev.vars and fill it in. Set the same values as
   secrets in your Cloudflare Pages project.

## API
POST /api/contact with JSON: name, email, message, token (Turnstile).
