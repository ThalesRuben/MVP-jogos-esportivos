// Tipos auxiliares espelhando o schema. Mantém o código de aplicação tipado
// sem dependência do gerador `supabase-js types` (que precisa do CLI).

export type SportKind   = 'futsal' | 'volei' | 'basquete' | 'handebol';
export type FormatKind  = 'round_robin' | 'groups' | 'knockout';
export type ChampStatus = 'draft' | 'active' | 'finished';
export type MatchPhase  =
  | 'round_robin' | 'group_stage'
  | 'round_of_16' | 'quarterfinal' | 'semifinal' | 'final' | 'third_place';
export type MatchStatus = 'scheduled' | 'finished';

export type Profile = {
  id: string;
  name: string;
  email: string;
  created_at: string;
};

export type Championship = {
  id: string;
  school_id: string;
  name: string;
  sport: SportKind;
  category: string;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  format: FormatKind;
  status: ChampStatus;
  public_slug: string;
  created_at: string;
};

export type MemberRole = 'school_admin' | 'teacher' | 'student';

export type School = {
  id: string;
  name: string;
  join_code: string;
  plan: 'free' | 'pro';
  created_at: string;
};

export type Membership = {
  id: string;
  school_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
};

export const ROLE_LABEL: Record<MemberRole, string> = {
  school_admin: 'Administrador',
  teacher:      'Professor',
  student:      'Aluno',
};

export type AthleteStats = {
  athlete_id:  string;
  tecnica:     number;
  fisico:      number;
  disciplina:  number;
  lideranca:   number;
  mentalidade: number;
  overall:     number;
};

export type RankingEntry = {
  athlete_id:    string;
  athlete_name:  string;
  shirt_number:  number | null;
  team_name:     string;
  championship_name?: string;
  school_name?:  string;
  sport?:        SportKind;
  tecnica:       number;
  fisico:        number;
  disciplina:    number;
  lideranca:     number;
  mentalidade:   number;
  overall:       number;
};

export const STAT_LABEL = {
  tecnica:     { short: 'TÉC', long: 'Técnica'     },
  fisico:      { short: 'FÍS', long: 'Físico'      },
  disciplina:  { short: 'DIS', long: 'Disciplina'  },
  lideranca:   { short: 'LID', long: 'Liderança'   },
  mentalidade: { short: 'MEN', long: 'Mentalidade' },
} as const;

export type StatKey = keyof typeof STAT_LABEL;

export type Team = {
  id: string;
  championship_id: string;
  name: string;
  coach_name: string | null;
  group_label: string | null;
  created_at: string;
};

export type Athlete = {
  id: string;
  team_id: string;
  name: string;
  birth_date: string | null;
  shirt_number: number | null;
  created_at: string;
};

export type Match = {
  id: string;
  championship_id: string;
  team_a_id: string | null;
  team_b_id: string | null;
  match_date: string | null;
  round: number;
  phase: MatchPhase;
  location: string | null;
  status: MatchStatus;
  created_at: string;
};

export type Result = {
  id: string;
  match_id: string;
  goals_team_a: number;
  goals_team_b: number;
  created_at: string;
};

export type GoalScorer = {
  id: string;
  match_id: string;
  athlete_id: string;
  goals: number;
  created_at: string;
};

export const SPORT_LABEL: Record<SportKind, string> = {
  futsal:   'Futsal',
  volei:    'Vôlei',
  basquete: 'Basquete',
  handebol: 'Handebol',
};

export const FORMAT_LABEL: Record<FormatKind, string> = {
  round_robin: 'Todos contra todos',
  groups:      'Fase de grupos',
  knockout:    'Mata-mata simples',
};

export const STATUS_LABEL: Record<ChampStatus, string> = {
  draft:    'Rascunho',
  active:   'Em andamento',
  finished: 'Encerrado',
};
