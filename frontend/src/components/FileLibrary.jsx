import React, { useState } from 'react';
import { fetchRelatedFiles, logAccess, fetchSecurityReport } from '../utils/api';

export default function FileLibrary({ files, onSelectFile }) {
  if (!files || files.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
        <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.3 }}>🗂</div>
        <div className="text-muted">No files uploaded yet.</div>
        <div className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>Upload a file to see it here.</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ fontSize: 18 }}>
          File Library <span className="badge badge-gray mono" style={{ marginLeft: 8 }}>{files.length}</span>
        </h3>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {files.map((file) => (
          <FileCard key={file.file_id} file={file} onSelectFile={onSelectFile} />
        ))}
      </div>
    </div>
  );
}

function FileCard({ file, onSelectFile }) {
  const [expanded, setExpanded] = useState(false);
  const [related, setRelated] = useState(null);
  const [security, setSecurity] = useState(null);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [accessAlert, setAccessAlert] = useState(null);

  const loadDetails = async () => {
    if (!expanded) {
      setLoadingRelated(true);
      try {
        const [rel, sec] = await Promise.all([
          fetchRelatedFiles(file.file_id),
          fetchSecurityReport(file.file_id),
        ]);
        setRelated(rel.related_files || []);
        setSecurity(sec);
      } catch (e) {
        setRelated([]);
      } finally {
        setLoadingRelated(false);
      }
    }
    setExpanded(!expanded);
  };

  const handleAccess = async () => {
    const result = await logAccess(file.file_id, 'user_demo');
    setAccessAlert(result);
    setTimeout(() => setAccessAlert(null), 4000);
  };

  const intentColor = {
    'Technology & AI': 'var(--accent)',
    'Finance & Business': 'var(--warn)',
    'Healthcare & Medicine': 'var(--accent3)',
    'Legal & Compliance': '#a78bfa',
    'Research & Science': '#fb923c',
    'Education': '#34d399',
    'Marketing & Sales': '#f472b6',
    'Operations & Logistics': '#60a5fa',
  }[file.intent] || 'var(--text-muted)';

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      {/* Header row */}
      <div
        style={{
          padding: '16px 20px', cursor: 'pointer', display: 'flex',
          alignItems: 'center', gap: 14, flexWrap: 'wrap'
        }}
        onClick={loadDetails}
      >
        {/* Icon */}
        <div style={{
          width: 40, height: 40, borderRadius: 8, background: 'var(--bg-raised)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0
        }}>
          {file.filename?.endsWith('.pdf') ? '📕' : file.filename?.endsWith('.csv') ? '📊' : '📄'}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {file.filename}
          </div>
          <div style={{ fontSize: 12, color: intentColor, fontWeight: 600 }}>{file.intent}</div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
          <span className="mono text-muted" style={{ fontSize: 11 }}>
            {(file.size_bytes / 1024).toFixed(1)} KB
          </span>
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
            {expanded ? '▲' : '▼'}
          </span>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '16px 20px' }}>
          {loadingRelated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 13 }}>
              <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Loading details...
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Summary */}
              {file.summary && (
                <div>
                  <div className="section-label">Summary</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    {file.summary}
                  </div>
                </div>
              )}

              {/* Keywords */}
              {file.keywords?.length > 0 && (
                <div>
                  <div className="section-label">Keywords</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {file.keywords.map((kw, i) => (
                      <span key={i} className="keyword-tag" style={{ fontSize: 10 }}>{kw}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Related files */}
              <div>
                <div className="section-label">Related Files ({related?.length || 0})</div>
                {related?.length === 0 ? (
                  <div className="text-muted" style={{ fontSize: 12 }}>No related files yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {related?.map((r) => (
                      <div key={r.file_id} style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '8px 12px', background: 'var(--bg-raised)',
                        borderRadius: 'var(--radius-sm)', fontSize: 13
                      }}>
                        <span>{r.filename}</span>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span className="badge badge-purple mono">{Math.round(r.similarity_score * 100)}%</span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{r.intent}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Security */}
              {security && (
                <div>
                  <div className="section-label">Security Status</div>
                  <div style={{
                    padding: '10px 14px', borderRadius: 'var(--radius-sm)',
                    background: security.is_suspicious ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.08)',
                    border: `1px solid ${security.is_suspicious ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.2)'}`,
                    fontSize: 13
                  }}>
                    <span className={`pulse-dot ${security.is_suspicious ? 'red' : 'green'}`} style={{ marginRight: 8 }} />
                    {security.is_suspicious ? '⚠️ Suspicious Activity Detected' : '✓ Normal Activity'}
                    <span className="text-muted mono" style={{ marginLeft: 12, fontSize: 11 }}>
                      {security.total_recent_accesses} accesses in window
                    </span>
                  </div>
                </div>
              )}

              {/* Access alert */}
              {accessAlert && (
                <div style={{
                  padding: '10px 14px', borderRadius: 'var(--radius-sm)',
                  background: accessAlert.suspicious ? 'rgba(239,68,68,0.12)' : 'rgba(0,229,255,0.08)',
                  border: `1px solid ${accessAlert.suspicious ? 'rgba(239,68,68,0.3)' : 'rgba(0,229,255,0.2)'}`,
                  fontSize: 13, animation: 'fadeInUp 0.3s ease'
                }}>
                  {accessAlert.suspicious
                    ? `⚠️ ${accessAlert.alert} – ${accessAlert.reason}`
                    : `✓ Access logged successfully (${accessAlert.access_count_in_window} in window)`
                  }
                </div>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-outline" style={{ fontSize: 12, padding: '7px 14px' }} onClick={handleAccess}>
                  🔍 Simulate Access
                </button>
                <button className="btn btn-outline" style={{ fontSize: 12, padding: '7px 14px' }}
                  onClick={() => onSelectFile && onSelectFile(file)}>
                  📋 Details
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
