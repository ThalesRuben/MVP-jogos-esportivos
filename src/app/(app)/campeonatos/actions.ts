'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { generateSchedule, planKnockoutAdvance, type FinishedKnockoutMatch } from '@/lib/schedule';
import type { FormatKind, MatchPhase } from '@/lib/types/db';

const championshipSchema = z.object({
  name:       z.string().min(2, 'Nome muito curto').max(80),
  sport:      z.enum(['futsal', 'volei', 'basquete', 'handebol']),
  category:   z.string().min(1, 'Informe a categoria').max(40),
  location:   z.string().max(80).optional().or(z.literal('')),
  start_date: z.string().optional().or(z.literal('')),
  end_date:   z.string().optional().or(z.literal('')),
  format:     z.enum(['round_robin', 'groups', 'knockout']),
});

export async function createChampionship(formData: FormData) {
  const parsed = championshipSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'Dados inválidos';
    redirect('/campeonatos/novo?error=' + encodeURIComponent(msg));
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: membership } = await supabase
    .from('memberships')
    .select('school_id, role')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();

  if (!membership) {
    redirect('/onboarding');
  }
  if (!['school_admin', 'teacher'].includes(membership.role)) {
    redirect('/campeonatos/novo?error=' + encodeURIComponent('Apenas administradores e professores podem criar campeonatos.'));
  }

  const v = parsed.data;
  const { data, error } = await supabase
    .from('championships')
    .insert({
      school_id:  membership.school_id,
      name:       v.name,
      sport:      v.sport,
      category:   v.category,
      location:   v.location || null,
      start_date: v.start_date || null,
      end_date:   v.end_date || null,
      format:     v.format,
    })
    .select('id')
    .single();

  if (error) {
    redirect('/campeonatos/novo?error=' + encodeURIComponent(error.message));
  }

  revalidatePath('/dashboard');
  redirect(`/campeonatos/${data!.id}`);
}

const updateChampionshipSchema = championshipSchema.extend({
  id: z.string().uuid(),
});

export async function updateChampionship(formData: FormData) {
  const parsed = updateChampionshipSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const id = String(formData.get('id') ?? '');
    const msg = parsed.error.issues[0]?.message ?? 'Dados inválidos';
    redirect(`/campeonatos/${id}/editar?error=${encodeURIComponent(msg)}`);
  }
  const v = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('championships')
    .update({
      name:       v.name,
      sport:      v.sport,
      category:   v.category,
      location:   v.location || null,
      start_date: v.start_date || null,
      end_date:   v.end_date   || null,
      format:     v.format,
    })
    .eq('id', v.id);

  if (error) {
    redirect(`/campeonatos/${v.id}/editar?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath('/dashboard');
  revalidatePath(`/campeonatos/${v.id}`, 'layout');
  redirect(`/campeonatos/${v.id}`);
}

export async function deleteChampionship(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  if (!id) redirect('/dashboard');

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('championships').delete().eq('id', id);
  if (error) {
    redirect(`/campeonatos/${id}/editar?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath('/dashboard');
  redirect('/dashboard');
}

const teamSchema = z.object({
  championship_id: z.string().uuid(),
  name:            z.string().min(1, 'Informe o nome').max(60),
  coach_name:      z.string().max(80).optional().or(z.literal('')),
});

export async function createTeam(formData: FormData) {
  const parsed = teamSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'Dados inválidos';
    const cid = String(formData.get('championship_id') ?? '');
    redirect(`/campeonatos/${cid}/equipes?error=${encodeURIComponent(msg)}`);
  }

  const supabase = await createSupabaseServerClient();
  const v = parsed.data;
  const { error } = await supabase.from('teams').insert({
    championship_id: v.championship_id,
    name:            v.name,
    coach_name:      v.coach_name || null,
  });

  if (error) {
    redirect(`/campeonatos/${v.championship_id}/equipes?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath(`/campeonatos/${v.championship_id}/equipes`);
  redirect(`/campeonatos/${v.championship_id}/equipes`);
}

const teamGroupSchema = z.object({
  id:              z.string().uuid(),
  championship_id: z.string().uuid(),
  group_label:     z.string().max(4).optional().or(z.literal('')),
});

export async function updateTeamGroup(formData: FormData) {
  const parsed = teamGroupSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return;
  const v = parsed.data;
  const supabase = await createSupabaseServerClient();
  const label = (v.group_label ?? '').trim().toUpperCase() || null;
  await supabase.from('teams').update({ group_label: label }).eq('id', v.id);
  revalidatePath(`/campeonatos/${v.championship_id}/equipes`);
  revalidatePath(`/campeonatos/${v.championship_id}/classificacao`);
}

export async function deleteTeam(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  const cid = String(formData.get('championship_id') ?? '');
  if (!id || !cid) return;
  const supabase = await createSupabaseServerClient();
  await supabase.from('teams').delete().eq('id', id);
  revalidatePath(`/campeonatos/${cid}/equipes`);
  redirect(`/campeonatos/${cid}/equipes`);
}

// ============================================================
// Athletes
// ============================================================
const athleteSchema = z.object({
  championship_id: z.string().uuid(),
  team_id:         z.string().uuid('Selecione a equipe'),
  name:            z.string().min(2, 'Nome muito curto').max(80),
  birth_date:      z.string().optional().or(z.literal('')),
  shirt_number:    z.string().optional().or(z.literal('')),
});

export async function createAthlete(formData: FormData) {
  const parsed = athleteSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const cid = String(formData.get('championship_id') ?? '');
    redirect(`/campeonatos/${cid}/atletas?error=${encodeURIComponent(parsed.error.issues[0].message)}`);
  }
  const v = parsed.data;
  const supabase = await createSupabaseServerClient();
  const shirt = v.shirt_number ? Number.parseInt(v.shirt_number, 10) : null;
  const { error } = await supabase.from('athletes').insert({
    team_id:      v.team_id,
    name:         v.name,
    birth_date:   v.birth_date || null,
    shirt_number: Number.isFinite(shirt as number) ? shirt : null,
  });
  if (error) {
    redirect(`/campeonatos/${v.championship_id}/atletas?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath(`/campeonatos/${v.championship_id}/atletas`);
  redirect(`/campeonatos/${v.championship_id}/atletas`);
}

export async function deleteAthlete(formData: FormData) {
  const id  = String(formData.get('id') ?? '');
  const cid = String(formData.get('championship_id') ?? '');
  if (!id || !cid) return;
  const supabase = await createSupabaseServerClient();
  await supabase.from('athletes').delete().eq('id', id);
  revalidatePath(`/campeonatos/${cid}/atletas`);
  redirect(`/campeonatos/${cid}/atletas`);
}

// ============================================================
// Schedule (matches)
// ============================================================
export async function generateScheduleAction(formData: FormData) {
  const cid = String(formData.get('championship_id') ?? '');
  if (!cid) redirect('/dashboard');

  const supabase = await createSupabaseServerClient();
  const { data: champ } = await supabase
    .from('championships')
    .select('id, format')
    .eq('id', cid)
    .single();
  if (!champ) redirect('/dashboard');

  const { data: teams } = await supabase
    .from('teams')
    .select('id, group_label')
    .eq('championship_id', cid)
    .order('name');

  const teamRows = (teams ?? []) as { id: string; group_label: string | null }[];
  const teamIds = teamRows.map((t) => t.id);
  if (teamIds.length < 2) {
    redirect(`/campeonatos/${cid}/tabela?error=${encodeURIComponent('Cadastre pelo menos 2 equipes antes de gerar a tabela.')}`);
  }

  const format = champ.format as FormatKind;
  const userGroupOf =
    format === 'groups'
      ? new Map(teamRows.filter((t) => t.group_label).map((t) => [t.id, t.group_label!]))
      : undefined;

  let scheduled;
  try {
    scheduled = generateSchedule(format, teamIds, { groupOf: userGroupOf });
  } catch (err) {
    redirect(`/campeonatos/${cid}/tabela?error=${encodeURIComponent((err as Error).message)}`);
  }

  if (format === 'groups' && scheduled.length === 0) {
    redirect(`/campeonatos/${cid}/tabela?error=${encodeURIComponent('Defina o grupo (A, B, C…) de cada equipe ou cadastre pelo menos 4 equipes para o sorteio automático.')}`);
  }

  // Limpa partidas anteriores (regerar).
  await supabase.from('matches').delete().eq('championship_id', cid);

  // Persiste os group_labels usados pelo gerador (caso tenha sido sorteio automático).
  if (format === 'groups') {
    const labelMap = new Map<string, string>();
    for (const m of scheduled) {
      if (!m.groupLabel) continue;
      labelMap.set(m.teamAId, m.groupLabel);
      labelMap.set(m.teamBId, m.groupLabel);
    }
    for (const [teamId, label] of labelMap) {
      await supabase.from('teams').update({ group_label: label }).eq('id', teamId);
    }
  } else {
    // Outros formatos não usam grupos — limpa labels antigas pra não confundir a UI.
    await supabase.from('teams').update({ group_label: null }).eq('championship_id', cid);
  }

  const rows = scheduled.map((m) => ({
    championship_id: cid,
    team_a_id:       m.teamAId,
    team_b_id:       m.teamBId,
    round:           m.round,
    phase:           m.phase,
  }));

  const { error } = await supabase.from('matches').insert(rows);
  if (error) {
    redirect(`/campeonatos/${cid}/tabela?error=${encodeURIComponent(error.message)}`);
  }

  // Marca campeonato como em andamento.
  await supabase.from('championships').update({ status: 'active' }).eq('id', cid);

  revalidatePath(`/campeonatos/${cid}`, 'layout');
  redirect(`/campeonatos/${cid}/tabela`);
}

const matchScheduleSchema = z.object({
  match_id:        z.string().uuid(),
  championship_id: z.string().uuid(),
  match_date:      z.string().optional().or(z.literal('')),
  location:        z.string().max(80).optional().or(z.literal('')),
});

export async function updateMatchSchedule(formData: FormData) {
  const parsed = matchScheduleSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const cid = String(formData.get('championship_id') ?? '');
    redirect(`/campeonatos/${cid}/tabela?error=${encodeURIComponent(parsed.error.issues[0].message)}`);
  }
  const v = parsed.data;

  // <input type="datetime-local"> envia "YYYY-MM-DDTHH:mm" sem timezone.
  // Tratamos como horário local do navegador convertendo via Date.
  let matchDate: string | null = null;
  if (v.match_date) {
    const d = new Date(v.match_date);
    if (Number.isNaN(d.getTime())) {
      redirect(`/campeonatos/${v.championship_id}/tabela?error=${encodeURIComponent('Data inválida')}`);
    }
    matchDate = d.toISOString();
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('matches')
    .update({ match_date: matchDate, location: v.location || null })
    .eq('id', v.match_id);
  if (error) {
    redirect(`/campeonatos/${v.championship_id}/tabela?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/campeonatos/${v.championship_id}/tabela`);
  revalidatePath('/dashboard');
  redirect(`/campeonatos/${v.championship_id}/tabela`);
}

const resultSchema = z.object({
  match_id:        z.string().uuid(),
  championship_id: z.string().uuid(),
  goals_team_a:    z.string().transform((s) => Number.parseInt(s, 10)),
  goals_team_b:    z.string().transform((s) => Number.parseInt(s, 10)),
});

export async function saveResult(formData: FormData) {
  const parsed = resultSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return;
  const v = parsed.data;
  if (!Number.isFinite(v.goals_team_a) || !Number.isFinite(v.goals_team_b) ||
      v.goals_team_a < 0 || v.goals_team_b < 0) {
    redirect(`/campeonatos/${v.championship_id}/tabela?error=${encodeURIComponent('Placar inválido')}`);
  }

  const supabase = await createSupabaseServerClient();
  // upsert por match_id (UNIQUE)
  const { error } = await supabase.from('results').upsert(
    { match_id: v.match_id, goals_team_a: v.goals_team_a, goals_team_b: v.goals_team_b },
    { onConflict: 'match_id' },
  );
  if (error) {
    redirect(`/campeonatos/${v.championship_id}/tabela?error=${encodeURIComponent(error.message)}`);
  }
  await supabase.from('matches').update({ status: 'finished' }).eq('id', v.match_id);

  await maybeAdvanceKnockout(supabase, v.championship_id);

  revalidatePath(`/campeonatos/${v.championship_id}`, 'layout');
  redirect(`/campeonatos/${v.championship_id}/tabela`);
}

type SupabaseLike = Awaited<ReturnType<typeof createSupabaseServerClient>>;

const KNOCKOUT_PHASES: ReadonlySet<MatchPhase> = new Set([
  'round_of_16', 'quarterfinal', 'semifinal', 'final', 'third_place',
]);

async function maybeAdvanceKnockout(supabase: SupabaseLike, championshipId: string): Promise<void> {
  const { data: champ } = await supabase
    .from('championships')
    .select('format')
    .eq('id', championshipId)
    .single();
  if (champ?.format !== 'knockout') return;

  const { data: matchesRaw } = await supabase
    .from('matches')
    .select('id, phase, status, team_a_id, team_b_id, created_at, results(goals_team_a, goals_team_b)')
    .eq('championship_id', championshipId);

  type Row = {
    id: string;
    phase: MatchPhase;
    status: 'scheduled' | 'finished';
    team_a_id: string | null;
    team_b_id: string | null;
    created_at: string;
    results: { goals_team_a: number; goals_team_b: number }[] | { goals_team_a: number; goals_team_b: number } | null;
  };
  const matches = (matchesRaw ?? []) as unknown as Row[];

  const existingPhases = new Set<MatchPhase>(
    matches.filter((m) => KNOCKOUT_PHASES.has(m.phase)).map((m) => m.phase),
  );

  const finished: FinishedKnockoutMatch[] = matches
    .filter((m) => m.status === 'finished' && KNOCKOUT_PHASES.has(m.phase))
    .map((m) => {
      const r = Array.isArray(m.results) ? m.results[0] : m.results;
      return r
        ? {
            id: m.id,
            phase: m.phase,
            teamAId: m.team_a_id,
            teamBId: m.team_b_id,
            goalsTeamA: r.goals_team_a,
            goalsTeamB: r.goals_team_b,
            createdAt: m.created_at,
          }
        : null;
    })
    .filter((m): m is FinishedKnockoutMatch => m !== null);

  // Só avança se a fase atual está completa (todas as matches da fase finalizadas).
  const currentPhaseCounts = new Map<MatchPhase, { total: number; finished: number }>();
  for (const m of matches) {
    if (!KNOCKOUT_PHASES.has(m.phase)) continue;
    const c = currentPhaseCounts.get(m.phase) ?? { total: 0, finished: 0 };
    c.total += 1;
    if (m.status === 'finished') c.finished += 1;
    currentPhaseCounts.set(m.phase, c);
  }
  const hasIncomplete = [...currentPhaseCounts.values()].some((c) => c.finished < c.total);
  if (hasIncomplete) return;

  const plan = planKnockoutAdvance(finished, existingPhases);
  if (plan.kind !== 'advance' || plan.matches.length === 0) return;

  const rows = plan.matches.map((m) => ({
    championship_id: championshipId,
    team_a_id: m.teamAId,
    team_b_id: m.teamBId,
    round: m.round,
    phase: m.phase,
  }));
  await supabase.from('matches').insert(rows);
}

const scorerSchema = z.object({
  championship_id: z.string().uuid(),
  match_id:        z.string().uuid('Selecione a partida'),
  athlete_id:      z.string().uuid('Selecione o atleta'),
  goals:           z.string().transform((s) => Number.parseInt(s, 10)),
});

export async function registerScorer(formData: FormData) {
  const parsed = scorerSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const cid = String(formData.get('championship_id') ?? '');
    redirect(`/campeonatos/${cid}/artilharia?error=${encodeURIComponent(parsed.error.issues[0].message)}`);
  }
  const v = parsed.data;
  if (!Number.isFinite(v.goals) || v.goals < 1) {
    redirect(`/campeonatos/${v.championship_id}/artilharia?error=${encodeURIComponent('Informe pelo menos 1 gol')}`);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('goal_scorers').upsert(
    { match_id: v.match_id, athlete_id: v.athlete_id, goals: v.goals },
    { onConflict: 'match_id,athlete_id' },
  );
  if (error) {
    redirect(`/campeonatos/${v.championship_id}/artilharia?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/campeonatos/${v.championship_id}/artilharia`);
  redirect(`/campeonatos/${v.championship_id}/artilharia`);
}

export async function deleteScorer(formData: FormData) {
  const id  = String(formData.get('id') ?? '');
  const cid = String(formData.get('championship_id') ?? '');
  if (!id || !cid) return;
  const supabase = await createSupabaseServerClient();
  await supabase.from('goal_scorers').delete().eq('id', id);
  revalidatePath(`/campeonatos/${cid}/artilharia`);
  redirect(`/campeonatos/${cid}/artilharia`);
}
