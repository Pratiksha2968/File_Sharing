import React from 'react';

const FLOW_STEPS = [
  { icon: '⬆', label: 'Upload',     color: '#00e5ff', desc: 'File → S3 (mock)' },
  { icon: '📝', label: 'Extract',    color: '#7c3aed', desc: 'Text extraction' },
  { icon: '🧠', label: 'NLP',        color: '#a78bfa', desc: 'spaCy analysis' },
  { icon: '🕸', label: 'Graph',      color: '#10b981', desc: 'Neo4j relations' },
  { icon: '🤝', label: 'Recommend',  color: '#f59e0b', desc: 'User matching' },
  { icon: '💾', label: 'Store',      color: '#60a5fa', desc: 'MongoDB persist' },
  { icon: '🛡', label: 'Monitor',    color: '#ef4444', desc: 'Security watch' },
];

export default function FlowDiagram({ activeStep = -1 }) {
  return (
    <div className="card" style={{ marginBottom: 28 }}>
      <div className="section-label">System Pipeline</div>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 0,
        overflowX: 'auto', paddingBottom: 4
      }}>
        {FLOW_STEPS.map((step, i) => (
          <React.Fragment key={step.label}>
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              gap: 6, minWidth: 72, padding: '10px 6px',
              opacity: activeStep === -1 ? 1 : activeStep >= i ? 1 : 0.35,
              transition: 'opacity 0.3s',
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: `${step.color}18`,
                border: `1.5px solid ${step.color}55`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 20,
                boxShadow: activeStep >= i ? `0 0 12px ${step.color}44` : 'none',
                transition: 'box-shadow 0.3s'
              }}>
                {step.icon}
              </div>
              <div style={{ fontWeight: 700, fontSize: 11, color: step.color }}>{step.label}</div>
              <div style={{ fontSize: 10, color: 'var(--text-dim)', textAlign: 'center' }}>{step.desc}</div>
            </div>
            {i < FLOW_STEPS.length - 1 && (
              <div style={{
                flex: 1, minWidth: 12, height: 2,
                background: activeStep > i
                  ? `linear-gradient(90deg, ${step.color}, ${FLOW_STEPS[i+1].color})`
                  : 'var(--border)',
                borderRadius: 1, transition: 'background 0.4s',
                marginBottom: 26,
              }} />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
