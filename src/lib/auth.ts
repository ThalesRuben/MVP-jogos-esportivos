import { createSupabaseServerClient } from './supabase/server';
import type { MemberRole } from './types/db';

export type CurrentMembership = {
  userId: string;
  schoolId: string;
  schoolName: string;
  joinCode: string;
  role: MemberRole;
  isSuperAdmin: boolean;
};

/**
 * Retorna a membership + escola do usuário autenticado, ou `null` se
 *  - não há usuário logado, OU
 *  - usuário logado mas ainda sem membership (signup interrompido)
 *
 * Super admins sem membership recebem um objeto sintético com role 'school_admin'
 * e schoolId vazio — usado apenas pra liberar acesso ao /admin.
 */
export async function getCurrentMembership(): Promise<CurrentMembership | null> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase.from('profiles').select('is_super_admin').eq('id', user.id).single(),
    supabase
      .from('memberships')
      .select('school_id, role')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle(),
  ]);

  const isSuperAdmin = profile?.is_super_admin ?? false;

  if (!membership) {
    if (isSuperAdmin) {
      return {
        userId: user.id,
        schoolId: '',
        schoolName: '',
        joinCode: '',
        role: 'school_admin',
        isSuperAdmin: true,
      };
    }
    return null;
  }

  const { data: school } = await supabase
    .from('schools')
    .select('name, join_code')
    .eq('id', membership.school_id)
    .single();

  return {
    userId: user.id,
    schoolId: membership.school_id,
    schoolName: school?.name ?? '',
    joinCode: school?.join_code ?? '',
    role: membership.role as MemberRole,
    isSuperAdmin,
  };
}
