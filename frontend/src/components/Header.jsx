import React, { useEffect, useState } from 'react';
import { fetchHealth } from '../utils/api';

export default function Header({ fileCount }) {
  const [backendOk, setBackendOk] = useState(null);

  useEffect(() => {
    fetchHealth()
      .then(() => setBackendOk(true))
      .catch(() => setBackendOk(false));
  }, []);

  return (
    <header style={{
      borderBottom: '1px solid var(--border)',
      background: 'rgba(10,10,15,0.92)',
      backdropFilter: 'blur(12px)',
      position: 'sticky', top: 0, zIndex: 100,
      padding: '0 24px',
    }}>
      <div style={{
        maxWidth: 1200, margin: '0 auto',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: 60, gap: 16
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 8,
            background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, fontWeight: 700, flexShrink: 0
          }}>
            ⚡
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              SmartShare <span className="text-accent">AI</span>
            </div>
            <div className="mono text-dim" style={{ fontSize: 10 }}>Intent-Aware File System</div>
          </div>
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {fileCount > 0 && (
            <span className="badge badge-cyan">
              {fileCount} file{fileCount !== 1 ? 's' : ''}
            </span>
          )}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 12, color: backendOk === null ? 'var(--text-dim)' :
              backendOk ? 'var(--accent3)' : 'var(--danger)'
          }}>
            <span className={`pulse-dot ${backendOk === null ? '' : backendOk ? 'green' : 'red'}`}
              style={{ background: backendOk === null ? 'var(--text-dim)' : undefined }} />
            <span className="mono" style={{ fontSize: 11 }}>
              {backendOk === null ? 'Connecting...' : backendOk ? 'API Online' : 'API Offline'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
