'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function completeOnboarding(formData: FormData) {
  const mode = String(formData.get('mode') ?? 'create');
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  if (mode === 'create') {
    const schoolName = String(formData.get('school_name') ?? '').trim();
    if (schoolName.length < 2) {
      redirect('/onboarding?mode=create&error=' + encodeURIComponent('Informe o nome da escola.'));
    }
    const { error } = await supabase.rpc('create_school', { p_name: schoolName });
    if (error) {
      redirect('/onboarding?mode=create&error=' + encodeURIComponent(error.message));
    }
  } else if (mode === 'join') {
    const joinCode = String(formData.get('join_code') ?? '').trim().toUpperCase();
    const role = String(formData.get('role') ?? '');
    if (!joinCode || !['teacher', 'student'].includes(role)) {
      redirect('/onboarding?mode=join&error=' + encodeURIComponent('Preencha o código e selecione o papel.'));
    }
    const { error } = await supabase.rpc('join_school_by_code', { p_code: joinCode, p_role: role });
    if (error) {
      redirect('/onboarding?mode=join&error=' + encodeURIComponent(error.message));
    }
  } else {
    redirect('/onboarding?error=' + encodeURIComponent('Modo inválido.'));
  }

  redirect('/dashboard');
}
