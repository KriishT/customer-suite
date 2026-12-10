-- 1. In Supabase: Authentication > Users > Add user (your email and a password).
-- 2. Replace the two values below with your workspace name and that email, then run.
with ws as (
  insert into workspaces (name, support_email) values ('My workspace', 'you@example.com') returning id
), ai as (
  insert into ai_configs (id, workspace_id) select gen_random_uuid()::text, id from ws
)
insert into users (id, workspace_id, user_id, email, full_name, role)
select gen_random_uuid()::text, ws.id, a.id::text, a.email, a.email, 'admin'
from ws, auth.users a where a.email = 'you@example.com';
