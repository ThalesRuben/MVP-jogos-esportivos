'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function signIn(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  const next = String(formData.get('next') ?? '/dashboard') || '/dashboard';
  redirect(next.startsWith('/') ? next : '/dashboard');
}

/**
 * signUp lida com 2 fluxos:
 *  - mode=create → cria conta + escola nova; usuário vira school_admin.
 *  - mode=join   → cria conta + entra em escola existente via join_code;
 *                  papel = teacher | student.
 *
 * Se a etapa de escola falhar depois do signUp, o usuário já existe; o
 * (app)/layout vai redirecionar pra /onboarding pra ele concluir.
 */
export async function signUp(formData: FormData) {
  const mode = String(formData.get('mode') ?? 'create');
  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!name || !email || password.length < 8) {
    redirect('/signup?mode=' + mode + '&error=' + encodeURIComponent('Preencha todos os campos (senha ≥ 8 caracteres).'));
  }

  const supabase = await createSupabaseServerClient();
  const { error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });

  if (signUpError) {
    redirect(`/signup?mode=${mode}&error=${encodeURIComponent(signUpError.message)}`);
  }

  if (mode === 'create') {
    const schoolName = String(formData.get('school_name') ?? '').trim();
    if (schoolName.length < 2) {
      redirect('/onboarding?error=' + encodeURIComponent('Informe o nome da escola.'));
    }
    const { error } = await supabase.rpc('create_school', { p_name: schoolName });
    if (error) {
      redirect('/onboarding?error=' + encodeURIComponent(error.message));
    }
  } else if (mode === 'join') {
    const joinCode = String(formData.get('join_code') ?? '').trim().toUpperCase();
    const role = String(formData.get('role') ?? '');
    if (!joinCode || !['teacher', 'student'].includes(role)) {
      redirect('/onboarding?error=' + encodeURIComponent('Preencha o código e selecione o papel.'));
    }
    const { error } = await supabase.rpc('join_school_by_code', { p_code: joinCode, p_role: role });
    if (error) {
      redirect('/onboarding?error=' + encodeURIComponent(error.message));
    }
  } else {
    redirect('/signup?error=' + encodeURIComponent('Modo inválido.'));
  }

  redirect('/dashboard');
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/login');
}
