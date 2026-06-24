'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const stat = () => z.string().transform((s) => Number.parseInt(s, 10));

const schema = z.object({
  athlete_id:  z.string().uuid(),
  tecnica:     stat(),
  fisico:      stat(),
  disciplina:  stat(),
  lideranca:   stat(),
  mentalidade: stat(),
});

export async function updateAthleteStats(formData: FormData) {
  const parsed = schema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    redirect('/atletas?error=' + encodeURIComponent('Dados inválidos.'));
  }

  const v = parsed.data;
  for (const key of ['tecnica', 'fisico', 'disciplina', 'lideranca', 'mentalidade'] as const) {
    const n = v[key];
    if (!Number.isFinite(n) || n < 0 || n > 99) {
      redirect('/atletas?error=' + encodeURIComponent(`Valor inválido em ${key} (0-99).`));
    }
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { error } = await supabase
    .from('athlete_stats')
    .update({
      tecnica:     v.tecnica,
      fisico:      v.fisico,
      disciplina:  v.disciplina,
      lideranca:   v.lideranca,
      mentalidade: v.mentalidade,
      updated_by:  user.id,
      updated_at:  new Date().toISOString(),
    })
    .eq('athlete_id', v.athlete_id);

  if (error) {
    redirect('/atletas?error=' + encodeURIComponent(error.message));
  }

  revalidatePath('/atletas');
  redirect('/atletas?saved=' + v.athlete_id);
}
