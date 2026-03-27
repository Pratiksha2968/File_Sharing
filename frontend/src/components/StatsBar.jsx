import React from 'react';

export default function StatsBar({ files }) {
  if (!files || files.length === 0) return null;

  const intents = {};
  files.forEach(f => {
    const k = f.intent || 'Unknown';
    intents[k] = (intents[k] || 0) + 1;
  });
  const topIntent = Object.entries(intents).sort((a, b) => b[1] - a[1])[0];
  const totalKw = files.reduce((sum, f) => sum + (f.keywords?.length || 0), 0);
  const totalUsers = files.reduce((sum, f) => sum + (f.recommended_users?.length || 0), 0);

  const stats = [
    { label: 'Files', value: files.length, icon: '📄', color: 'var(--accent)' },
    { label: 'Keywords', value: totalKw, icon: '🏷', color: 'var(--accent2)' === '#7c3aed' ? '#a78bfa' : '#a78bfa' },
    { label: 'User Matches', value: totalUsers, icon: '👥', color: 'var(--accent3)' },
    { label: 'Top Domain', value: topIntent?.[0]?.split(' ')[0] || '—', icon: '🎯', color: 'var(--warn)' },
  ];

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
      gap: 12, marginBottom: 28
    }}>
      {stats.map((s) => (
        <div key={s.label} className="card" style={{ padding: '16px 18px', textAlign: 'center' }}>
          <div style={{ fontSize: 22, marginBottom: 4 }}>{s.icon}</div>
          <div style={{ fontWeight: 800, fontSize: 22, color: s.color, lineHeight: 1 }}>{s.value}</div>
          <div className="text-muted" style={{ fontSize: 11, marginTop: 4 }}>{s.label}</div>
        </div>
      ))}
    </div>
  );
}
