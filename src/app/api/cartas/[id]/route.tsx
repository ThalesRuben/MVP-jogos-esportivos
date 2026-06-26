import { ImageResponse } from 'next/og';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  SPORT_LABEL, STAT_LABEL,
  type SportKind, type StatKey,
} from '@/lib/types/db';

export const runtime = 'nodejs';

type Athlete = {
  id: string;
  name: string;
  shirt_number: number | null;
  team: {
    name: string;
    championship: { sport: SportKind; name: string } | null;
  } | null;
};

type Stats = {
  athlete_id: string;
  tecnica: number;
  fisico: number;
  disciplina: number;
  lideranca: number;
  mentalidade: number;
  overall: number;
};

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const [{ data: athleteData }, { data: statsData }] = await Promise.all([
    supabase
      .from('athletes')
      .select(`
        id, name, shirt_number,
        team:teams(name, championship:championships(sport, name))
      `)
      .eq('id', id)
      .single(),
    supabase
      .from('athlete_stats')
      .select('athlete_id, tecnica, fisico, disciplina, lideranca, mentalidade, overall')
      .eq('athlete_id', id)
      .single(),
  ]);

  const athlete = athleteData as unknown as Athlete | null;
  const stats = (statsData as Stats | null) ?? {
    athlete_id: id, tecnica: 50, fisico: 50, disciplina: 50, lideranca: 50, mentalidade: 50, overall: 50,
  };
  if (!athlete) return new Response('Not found', { status: 404 });

  const sport = athlete.team?.championship?.sport;
  const sportIcon = iconFor(sport);
  const ovrBg = ovrBackground(stats.overall);
  const ovrFg = ovrForeground(stats.overall);

  // Largura/altura na proporção 1:1.4 (estilo carta FUT).
  const WIDTH = 600;
  const HEIGHT = 840;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(135deg, #0E2A47 0%, #091C30 100%)',
          color: 'white',
          padding: 48,
          fontFamily: 'sans-serif',
        }}
      >
        {/* Topo: OVR + esporte */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div
            style={{
              width: 180,
              height: 180,
              borderRadius: 28,
              background: ovrBg,
              color: ovrFg,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
            }}
          >
            <span style={{ fontSize: 22, opacity: 0.75, letterSpacing: 2 }}>OVR</span>
            <span style={{ fontSize: 110, lineHeight: 1 }}>{stats.overall}</span>
          </div>
          {sport && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: 72 }}>{sportIcon}</span>
              <span style={{ marginTop: 6, color: '#F39200', fontWeight: 800, letterSpacing: 4, fontSize: 18 }}>
                {SPORT_LABEL[sport].toUpperCase()}
              </span>
            </div>
          )}
        </div>

        {/* Nome + time */}
        <div
          style={{
            marginTop: 36,
            paddingBottom: 20,
            borderBottom: '2px solid rgba(255,255,255,0.15)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <h1 style={{ fontSize: 56, fontWeight: 900, margin: 0, lineHeight: 1 }}>
            {athlete.name}
          </h1>
          <p style={{ marginTop: 12, fontSize: 22, color: 'rgba(255,255,255,0.65)' }}>
            {athlete.shirt_number != null ? `#${athlete.shirt_number} · ` : ''}
            {athlete.team?.name ?? ''}
          </p>
          {athlete.team?.championship?.name && (
            <p style={{ marginTop: 6, fontSize: 18, color: 'rgba(255,255,255,0.45)' }}>
              {athlete.team.championship.name}
            </p>
          )}
        </div>

        {/* Atributos */}
        <div
          style={{
            marginTop: 28,
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px 24px',
            fontFamily: 'monospace',
          }}
        >
          {(Object.keys(STAT_LABEL) as StatKey[]).map((key) => (
            <div
              key={key}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                width: '46%',
                fontSize: 28,
                fontWeight: 900,
              }}
            >
              <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 22, letterSpacing: 3 }}>
                {STAT_LABEL[key].short}
              </span>
              <span style={{ color: statColor(stats[key]) }}>{stats[key]}</span>
            </div>
          ))}
        </div>

        {/* Rodapé */}
        <div
          style={{
            marginTop: 'auto',
            paddingTop: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 16,
            color: 'rgba(255,255,255,0.4)',
          }}
        >
          <span style={{ fontWeight: 800, letterSpacing: 4, color: '#F39200' }}>MVP</span>
          <span>Jogos Escolares Pro</span>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      headers: {
        'Cache-Control': 'private, max-age=60',
      },
    },
  );
}

function ovrBackground(value: number): string {
  if (value >= 85) return 'linear-gradient(135deg, #FDE047 0%, #F39200 100%)';
  if (value >= 70) return 'linear-gradient(135deg, #F39200 0%, #C2710A 100%)';
  if (value >= 50) return 'rgba(255,255,255,0.18)';
  return 'rgba(255,255,255,0.10)';
}

function ovrForeground(value: number): string {
  if (value >= 70) return '#0E2A47';
  return '#ffffff';
}

function statColor(value: number): string {
  if (value >= 85) return '#FDE047';
  if (value >= 70) return '#F39200';
  if (value >= 50) return '#ffffff';
  return 'rgba(255,255,255,0.55)';
}

function iconFor(sport?: SportKind): string {
  switch (sport) {
    case 'futsal':   return '⚽';
    case 'volei':    return '🏐';
    case 'basquete': return '🏀';
    case 'handebol': return '🤾';
    default:         return '🏆';
  }
}
