-- ============================================================
-- 0006_school_members.sql
-- RPCs para o admin gerenciar membros da própria escola:
--  - list_school_members: nome/email/papel de todos da escola
--  - remove_school_member: remove membership (sem deletar profile)
--  - update_school_name: renomeia a escola (apenas admin)
-- ============================================================

begin;

create or replace function public.list_school_members()
returns table (
  membership_id uuid,
  user_id       uuid,
  name          text,
  email         text,
  role          public.member_role,
  created_at    timestamptz
)
language sql stable security definer set search_path = public
as $$
  select m.id, p.id, p.name, p.email, m.role, m.created_at
  from public.memberships m
  join public.profiles    p on p.id = m.user_id
  where m.school_id in (
    select school_id from public.memberships
    where user_id = auth.uid()
      and role = 'school_admin'
  )
  order by
    case m.role when 'school_admin' then 0 when 'teacher' then 1 else 2 end,
    p.name
$$;

create or replace function public.remove_school_member(p_membership_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_school_id uuid;
  v_target_role public.member_role;
  v_target_user uuid;
begin
  if auth.uid() is null then
    raise exception 'must be authenticated';
  end if;

  select school_id, role, user_id
  into v_school_id, v_target_role, v_target_user
  from public.memberships
  where id = p_membership_id;

  if v_school_id is null then
    raise exception 'membership not found';
  end if;

  -- Caller precisa ser admin DA MESMA escola.
  if not exists (
    select 1 from public.memberships
    where school_id = v_school_id
      and user_id   = auth.uid()
      and role      = 'school_admin'
  ) then
    raise exception 'forbidden';
  end if;

  -- Auto-remoção do admin: só permitido se houver outro admin.
  if v_target_user = auth.uid() and v_target_role = 'school_admin' then
    if (
      select count(*) from public.memberships
      where school_id = v_school_id and role = 'school_admin'
    ) <= 1 then
      raise exception 'cannot remove the last school admin';
    end if;
  end if;

  delete from public.memberships where id = p_membership_id;
end;
$$;

create or replace function public.update_school_name(p_name text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_school_id uuid;
begin
  if auth.uid() is null then
    raise exception 'must be authenticated';
  end if;
  if length(coalesce(trim(p_name), '')) < 2 then
    raise exception 'school name too short';
  end if;

  select school_id into v_school_id
  from public.memberships
  where user_id = auth.uid() and role = 'school_admin'
  limit 1;

  if v_school_id is null then
    raise exception 'forbidden';
  end if;

  update public.schools set name = trim(p_name) where id = v_school_id;
end;
$$;

grant execute on function public.list_school_members()                 to authenticated;
grant execute on function public.remove_school_member(uuid)            to authenticated;
grant execute on function public.update_school_name(text)              to authenticated;

commit;
