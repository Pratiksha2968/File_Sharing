import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import UploadSection from './components/UploadSection';
import AnalysisCard from './components/AnalysisCard';
import FileLibrary from './components/FileLibrary';
import FlowDiagram from './components/FlowDiagram';
import StatsBar from './components/StatsBar';
import { fetchFiles } from './utils/api';
import './styles/global.css';

export default function App() {
  const [files, setFiles] = useState([]);
  const [latestResult, setLatestResult] = useState(null);
  const [activeTab, setActiveTab] = useState('upload');
  const [loading, setLoading] = useState(false);

  const loadFiles = useCallback(async () => {
    try {
      const data = await fetchFiles();
      setFiles(data.files || []);
    } catch (e) {
      // Backend might not be up yet
    }
  }, []);

  useEffect(() => {
    loadFiles();
    const interval = setInterval(loadFiles, 8000);
    return () => clearInterval(interval);
  }, [loadFiles]);

  const handleUploadSuccess = (result) => {
    setLatestResult(result);
    setActiveTab('result');
    loadFiles();
  };

  const tabs = [
    { id: 'upload',   label: '⬆ Upload' },
    { id: 'result',   label: '🧠 Analysis',  disabled: !latestResult },
    { id: 'library',  label: '🗂 Library',   badge: files.length > 0 ? files.length : null },
  ];

  return (
    <div style={{ minHeight: '100vh' }}>
      <Header fileCount={files.length} />

      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 20px' }}>

        {/* Hero */}
        <div className="fade-in" style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 'clamp(24px, 4vw, 38px)', fontWeight: 800, lineHeight: 1.1, marginBottom: 8 }}>
            AI-Driven <span className="text-accent">Intent-Aware</span><br />
            Smart File Sharing
          </h1>
          <p className="text-muted" style={{ fontSize: 14, maxWidth: 540 }}>
            Upload a file → NLP extracts intent & keywords → Knowledge graph links related files → Recommendations suggest who should access it.
          </p>
        </div>

        {/* Pipeline diagram */}
        <FlowDiagram activeStep={latestResult ? 7 : -1} />

        {/* Stats */}
        <StatsBar files={files} />

        {/* Tabs */}
        <div style={{
          display: 'flex', gap: 4, marginBottom: 24,
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', padding: 4
        }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              disabled={tab.disabled}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1, padding: '9px 12px', border: 'none', cursor: tab.disabled ? 'not-allowed' : 'pointer',
                borderRadius: 'calc(var(--radius) - 2px)',
                background: activeTab === tab.id ? 'var(--bg-raised)' : 'transparent',
                color: tab.disabled ? 'var(--text-dim)' : activeTab === tab.id ? 'var(--text)' : 'var(--text-muted)',
                fontFamily: 'var(--font-main)', fontWeight: 600, fontSize: 13,
                transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: activeTab === tab.id ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
              }}
            >
              {tab.label}
              {tab.badge && (
                <span style={{
                  background: 'var(--accent)', color: '#000', fontSize: 10, fontWeight: 700,
                  borderRadius: 10, padding: '1px 6px', minWidth: 18, textAlign: 'center'
                }}>{tab.badge}</span>
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div>
          {activeTab === 'upload' && (
            <div style={{ maxWidth: 640, margin: '0 auto' }}>
              <UploadSection onUploadSuccess={handleUploadSuccess} />
              <div className="card" style={{ fontSize: 13, lineHeight: 1.8 }}>
                <div className="section-label" style={{ marginBottom: 10 }}>How it works</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    ['1', 'Upload a .txt or .pdf file above', 'var(--accent)'],
                    ['2', 'spaCy extracts keywords, intent, and a summary', 'var(--accent2)'],
                    ['3', 'Neo4j builds a knowledge graph of file relationships', 'var(--accent3)'],
                    ['4', 'Recommendations suggest users with Edit/View access', 'var(--warn)'],
                    ['5', 'MongoDB stores all metadata; S3 mock holds the file', 'var(--text-muted)'],
                    ['6', 'Security module monitors for suspicious access patterns', 'var(--danger)'],
                  ].map(([n, text, color]) => (
                    <div key={n} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <span style={{
                        background: color + '22', color, border: `1px solid ${color}44`,
                        borderRadius: 6, width: 22, height: 22, display: 'flex',
                        alignItems: 'center', justifyContent: 'center', fontSize: 11,
                        fontWeight: 700, flexShrink: 0, marginTop: 1
                      }}>{n}</span>
                      <span className="text-muted">{text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'result' && latestResult && (
            <AnalysisCard result={latestResult} />
          )}

          {activeTab === 'library' && (
            <FileLibrary files={files} onSelectFile={(f) => {
              setLatestResult({
                filename: f.filename, file_id: f.file_id, s3_url: f.s3_url,
                analysis: { keywords: f.keywords, intent: f.intent, confidence: f.confidence, summary: f.summary, word_count: f.word_count },
                recommended_users: f.recommended_users,
              });
              setActiveTab('result');
            }} />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid var(--border)', marginTop: 60,
        padding: '20px 24px', textAlign: 'center'
      }}>
        <div className="mono text-dim" style={{ fontSize: 11 }}>
          SmartShare AI · Datathon Prototype · spaCy + FastAPI + React + MongoDB + Neo4j + S3 (mock)
        </div>
      </footer>
    </div>
  );
}
