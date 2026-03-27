import React, { useState, useRef } from 'react';
import { uploadFile } from '../utils/api';

export default function UploadSection({ onUploadSuccess }) {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef();

  const STAGES = [
    'Uploading to S3...',
    'Extracting text...',
    'Running NLP analysis...',
    'Building knowledge graph...',
    'Generating recommendations...',
    'Finalizing...',
  ];

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  };

  const handleSubmit = async () => {
    if (!file) return;
    setUploading(true);
    setError('');
    setProgress(0);

    // Animate through pipeline stages
    let stageIdx = 0;
    setStage(STAGES[0]);
    const stageInterval = setInterval(() => {
      stageIdx = Math.min(stageIdx + 1, STAGES.length - 1);
      setStage(STAGES[stageIdx]);
    }, 800);

    try {
      const result = await uploadFile(file, (pct) => setProgress(pct));
      clearInterval(stageInterval);
      setProgress(100);
      setStage('Complete!');
      setTimeout(() => {
        onUploadSuccess(result);
        setFile(null);
        setUploading(false);
        setProgress(0);
        setStage('');
      }, 600);
    } catch (err) {
      clearInterval(stageInterval);
      setError(err.response?.data?.detail || 'Upload failed. Is the backend running?');
      setUploading(false);
      setStage('');
    }
  };

  return (
    <div className="card fade-in" style={{ marginBottom: 32 }}>
      <div className="section-label">↑ Upload File</div>
      <h2 style={{ fontSize: 22, marginBottom: 20 }}>
        Upload & <span className="text-accent">Analyze</span>
      </h2>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !file && inputRef.current.click()}
        style={{
          border: `2px dashed ${dragging ? 'var(--accent)' : file ? 'var(--accent3)' : 'var(--border-hi)'}`,
          borderRadius: 'var(--radius)',
          padding: '40px 24px',
          textAlign: 'center',
          cursor: file ? 'default' : 'pointer',
          background: dragging ? 'rgba(0,229,255,0.04)' : file ? 'rgba(16,185,129,0.04)' : 'var(--bg-raised)',
          transition: 'all 0.2s ease',
          marginBottom: 20,
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.pdf,.md,.csv,.json"
          style={{ display: 'none' }}
          onChange={(e) => setFile(e.target.files[0])}
        />

        {file ? (
          <div>
            <div style={{ fontSize: 36, marginBottom: 8 }}>📄</div>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{file.name}</div>
            <div className="text-muted mono" style={{ fontSize: 12 }}>
              {(file.size / 1024).toFixed(1)} KB · {file.type || 'text/plain'}
            </div>
            <button
              className="btn btn-outline"
              onClick={(e) => { e.stopPropagation(); setFile(null); }}
              style={{ marginTop: 12, fontSize: 12, padding: '6px 14px' }}
            >
              ✕ Remove
            </button>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.5 }}>⬆</div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>
              {dragging ? 'Drop it here' : 'Drag & drop or click to browse'}
            </div>
            <div className="text-muted" style={{ fontSize: 13 }}>
              Supports .txt · .pdf · .md · .csv · .json
            </div>
          </div>
        )}
      </div>

      {/* Pipeline progress */}
      {uploading && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
              {stage}
            </span>
            <span className="mono text-muted" style={{ fontSize: 12 }}>{progress}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['Upload', 'Extract', 'NLP', 'Graph', 'Recommend', 'Store'].map((s, i) => (
              <span
                key={s}
                className={`badge ${i < Math.floor(progress / 17) ? 'badge-green' : 'badge-gray'}`}
              >
                {i < Math.floor(progress / 17) ? '✓' : '○'} {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
          borderRadius: 'var(--radius-sm)', padding: '12px 16px', marginBottom: 16,
          fontSize: 13, color: 'var(--danger)'
        }}>
          ⚠ {error}
        </div>
      )}

      <button
        className="btn btn-primary"
        onClick={handleSubmit}
        disabled={!file || uploading}
        style={{ width: '100%', padding: '14px', fontSize: 15 }}
      >
        {uploading ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Processing...</> : '⚡ Upload & Analyze'}
      </button>
    </div>
  );
}
