import React, { useEffect, useMemo, useState } from 'react';
import { fetchEmailStatus, getDownloadUrl, shareFile } from '../utils/api';

export default function AnalysisCard({ result }) {
  if (!result) return null;
  const { filename, analysis, recommended_users, file_id, s3_url } = result;
  const { keywords = [], intent, confidence, word_count } = analysis || {};
  const plain = analysis?.plain_english || {};
  const [shareMessage, setShareMessage] = useState('');
  const [shareError, setShareError] = useState('');
  const [sharingUserId, setSharingUserId] = useState('');
  const [manualRecipientName, setManualRecipientName] = useState('');
  const [manualRecipientEmail, setManualRecipientEmail] = useState('');
  const [manualPermission, setManualPermission] = useState('View');
  const [manualSharing, setManualSharing] = useState(false);
  const [emailStatus, setEmailStatus] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchEmailStatus()
      .then((data) => {
        if (!cancelled) setEmailStatus(data);
      })
      .catch(() => {
        if (!cancelled) setEmailStatus(null);
      });
    return () => { cancelled = true; };
  }, []);

  const confidencePct = Math.round((confidence || 0) * 100);
  const confidenceLabel = useMemo(() => {
    if (confidencePct >= 75) return 'High';
    if (confidencePct >= 45) return 'Moderate';
    return 'Low';
  }, [confidencePct]);

  const handleShare = async (user) => {
    setShareError('');
    setShareMessage('');
    setSharingUserId(user.user_id);
    try {
      const recipientEmail = window.prompt(`Enter recipient email for ${user.name}:`, `${user.user_id}@example.com`);
      if (!recipientEmail) {
        setSharingUserId('');
        return;
      }
      const response = await shareFile(file_id, {
        recipient_name: user.name,
        recipient_email: recipientEmail.trim(),
        permission: user.permission,
        note: `Shared from recommendation engine (${Math.round(user.similarity_score * 100)}% match)`,
      });
      const link = getDownloadUrl(file_id, response.share.share_id);
      if (response.email_sent) {
        setShareMessage(`Shared with ${user.name}. Email delivered. Download link: ${link}`);
      } else {
        setShareMessage(`Shared with ${user.name}, but email was not sent (${response.email_error || 'SMTP not configured'}). Download link: ${link}`);
      }
    } catch (err) {
      setShareError(err.response?.data?.detail || 'Could not share the file.');
    } finally {
      setSharingUserId('');
    }
  };

  const handleManualShare = async () => {
    setShareError('');
    setShareMessage('');
    if (!manualRecipientName.trim() || !manualRecipientEmail.trim()) {
      setShareError('Enter recipient name and email to share this file.');
      return;
    }
    setManualSharing(true);
    try {
      const response = await shareFile(file_id, {
        recipient_name: manualRecipientName.trim(),
        recipient_email: manualRecipientEmail.trim(),
        permission: manualPermission,
        note: 'Shared manually from SmartShare UI',
      });
      const link = getDownloadUrl(file_id, response.share.share_id);
      if (response.email_sent) {
        setShareMessage(`Shared with ${manualRecipientName}. Email delivered. Download link: ${link}`);
      } else {
        setShareMessage(`Shared with ${manualRecipientName}, but email was not sent (${response.email_error || 'SMTP not configured'}). Download link: ${link}`);
      }
      setManualRecipientName('');
      setManualRecipientEmail('');
      setManualPermission('View');
    } catch (err) {
      setShareError(err.response?.data?.detail || 'Could not share the file.');
    } finally {
      setManualSharing(false);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* File info */}
      <div className="card accent-glow fade-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div className="section-label">Processed File</div>
            <h3 style={{ fontSize: 20, marginBottom: 4 }}>{filename}</h3>
            <div className="mono text-muted" style={{ fontSize: 11, wordBreak: 'break-all' }}>{s3_url}</div>
          </div>
          <span className="badge badge-green">✓ Analyzed</span>
        </div>

        <hr className="divider" />

        {/* Always-available manual share panel */}
        <div style={{ marginBottom: 20 }}>
          <div className="section-label">Share This File</div>
          {emailStatus && (!emailStatus.smtp_configured || !emailStatus.credentials_set) && (
            <div style={{
              marginBottom: 12, padding: '12px 14px', borderRadius: 'var(--radius-sm)',
              border: '1px solid rgba(245,158,11,0.45)', background: 'rgba(245,158,11,0.08)',
              fontSize: 13, lineHeight: 1.55, color: 'var(--text)'
            }}>
              <strong>Email delivery is not configured.</strong> The app cannot send files to an inbox until SMTP is set on the server.
              Copy <span className="mono">backend/.env.example</span> to <span className="mono">backend/.env</span>, add your Gmail (or provider) SMTP settings, then restart the backend. Required: <span className="mono">SMTP_HOST</span>, <span className="mono">SMTP_PORT</span>, <span className="mono">SMTP_FROM_EMAIL</span>, <span className="mono">SMTP_USERNAME</span>, <span className="mono">SMTP_PASSWORD</span>.
            </div>
          )}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr auto auto',
            gap: 8,
            alignItems: 'center'
          }}>
            <input
              value={manualRecipientName}
              onChange={(e) => setManualRecipientName(e.target.value)}
              placeholder="Recipient name"
              style={{
                background: 'var(--bg-raised)', border: '1px solid var(--border)', borderRadius: 8,
                color: 'var(--text)', padding: '10px 12px', fontSize: 13
              }}
            />
            <input
              value={manualRecipientEmail}
              onChange={(e) => setManualRecipientEmail(e.target.value)}
              placeholder="Recipient email"
              style={{
                background: 'var(--bg-raised)', border: '1px solid var(--border)', borderRadius: 8,
                color: 'var(--text)', padding: '10px 12px', fontSize: 13
              }}
            />
            <select
              value={manualPermission}
              onChange={(e) => setManualPermission(e.target.value)}
              style={{
                background: 'var(--bg-raised)', border: '1px solid var(--border)', borderRadius: 8,
                color: 'var(--text)', padding: '10px 12px', fontSize: 13
              }}
            >
              <option value="View">View</option>
              <option value="Edit">Edit</option>
            </select>
            <button
              className="btn btn-outline"
              onClick={handleManualShare}
              disabled={manualSharing}
              style={{ fontSize: 12, padding: '9px 12px' }}
            >
              {manualSharing ? 'Sharing...' : 'Share Now'}
            </button>
          </div>
          <div className="text-muted" style={{ fontSize: 11, marginTop: 6 }}>
            This option is always available, even when there are no recommendations.
          </div>
        </div>

        {/* Intent */}
        <div style={{ marginBottom: 20 }}>
          <div className="section-label">Detected Intent / Topic</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{
              fontSize: 18, fontWeight: 700, color: 'var(--accent)',
              background: 'rgba(0,229,255,0.08)', padding: '6px 16px',
              borderRadius: 'var(--radius-sm)', border: '1px solid rgba(0,229,255,0.2)'
            }}>
              {intent}
            </span>
            <div style={{ flex: 1, minWidth: 160 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span className="text-muted" style={{ fontSize: 12 }}>Confidence</span>
                <span className="mono" style={{ fontSize: 12, color: confidencePct > 60 ? 'var(--accent3)' : 'var(--warn)' }}>
                  {confidencePct}%
                </span>
              </div>
              <div className="progress-bar">
                <div className="progress-bar-fill" style={{ width: `${confidencePct}%` }} />
              </div>
            </div>
            <span className="badge badge-gray mono">{word_count} words</span>
          </div>
        </div>

        {/* Plain English */}
        <div style={{ marginBottom: 20 }}>
          <div className="section-label">Plain-English Insights</div>
          <div style={{
            background: 'var(--bg-raised)', borderRadius: 'var(--radius-sm)', padding: '14px 16px',
            border: '1px solid var(--border)', fontSize: 14, lineHeight: 1.65, color: 'var(--text)'
          }}>
            <div style={{ marginBottom: 8 }}>
              {plain.explanation || `This document seems related to ${intent} with ${confidenceLabel.toLowerCase()} confidence.`}
            </div>
            <div className="text-muted" style={{ fontSize: 13 }}>
              {plain.next_step || 'Next step: share this file with suggested users who best match the topic.'}
            </div>
          </div>
        </div>

        {/* Keywords */}
        <div>
          <div className="section-label">Extracted Keywords ({keywords.length})</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {keywords.map((kw, i) => (
              <span key={i} className="keyword-tag">{kw}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended users */}
      {recommended_users?.length > 0 && (
        <div className="card fade-in fade-in-delay-1">
          <div className="section-label">Recommended Access</div>
          <h3 style={{ fontSize: 18, marginBottom: 16 }}>
            Suggested Users <span className="text-muted" style={{ fontSize: 14, fontWeight: 400 }}>({recommended_users.length})</span>
          </h3>
          {shareMessage && (
            <div style={{
              marginBottom: 12, padding: '10px 12px', borderRadius: 'var(--radius-sm)',
              border: '1px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.08)', fontSize: 12
            }}>
              {shareMessage}
            </div>
          )}
          {shareError && (
            <div style={{
              marginBottom: 12, padding: '10px 12px', borderRadius: 'var(--radius-sm)',
              border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)', fontSize: 12
            }}>
              {shareError}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recommended_users.map((u) => (
              <UserRow
                key={u.user_id}
                user={u}
                onShare={handleShare}
                sharing={sharingUserId === u.user_id}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function UserRow({ user, onShare, sharing }) {
  const scorePct = Math.round(user.similarity_score * 100);
  const isEdit = user.permission === 'Edit';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap',
      padding: '12px 14px', background: 'var(--bg-raised)',
      borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)',
      transition: 'border-color 0.2s',
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-hi)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      {/* Avatar */}
      <div style={{
        width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
        background: `linear-gradient(135deg, var(--accent2), var(--accent))`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 700, fontSize: 14, color: '#fff'
      }}>
        {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{user.name}</div>
        <div className="text-muted" style={{ fontSize: 12 }}>{user.role}</div>
        {user.reason && <div className="text-muted" style={{ fontSize: 11, marginTop: 3 }}>{user.reason}</div>}
      </div>

      {/* Score bar */}
      <div style={{ width: 80, textAlign: 'right' }}>
        <div className="mono" style={{ fontSize: 11, color: 'var(--accent)', marginBottom: 3 }}>
          {scorePct}% match
        </div>
        <div className="progress-bar" style={{ height: 3 }}>
          <div className="progress-bar-fill" style={{ width: `${scorePct}%` }} />
        </div>
      </div>

      <span className={`badge ${isEdit ? 'badge-amber' : 'badge-cyan'}`}>
        {isEdit ? '✏ Edit' : '👁 View'}
      </span>
      <button
        className="btn btn-outline"
        style={{ fontSize: 11, padding: '6px 10px' }}
        onClick={() => onShare(user)}
        disabled={sharing}
      >
        {sharing ? 'Sharing...' : 'Share'}
      </button>
    </div>
  );
}
