'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const removeSchema = z.object({
  membership_id: z.string().uuid(),
});

export async function removeSchoolMember(formData: FormData) {
  const parsed = removeSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    redirect('/escola/membros?error=' + encodeURIComponent('Dados inválidos.'));
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('remove_school_member', {
    p_membership_id: parsed.data.membership_id,
  });
  if (error) {
    redirect('/escola/membros?error=' + encodeURIComponent(error.message));
  }
  revalidatePath('/escola/membros');
  redirect('/escola/membros');
}

const renameSchema = z.object({
  name: z.string().min(2, 'Nome muito curto').max(80),
});

export async function renameSchool(formData: FormData) {
  const parsed = renameSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    redirect('/escola/membros?error=' + encodeURIComponent(parsed.error.issues[0].message));
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('update_school_name', {
    p_name: parsed.data.name,
  });
  if (error) {
    redirect('/escola/membros?error=' + encodeURIComponent(error.message));
  }
  revalidatePath('/escola/membros');
  revalidatePath('/dashboard');
  redirect('/escola/membros');
}
