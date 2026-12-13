import { useState } from 'react';
import { motion } from 'motion/react';
import { X, CheckCircle, WarningCircle, ArrowsClockwise, FolderOpen, Microphone } from '@phosphor-icons/react';
import { SPRING_SHEET } from '../lib/springs';

export default function SettingsModal({
  profile,
  sdkStatus,
  whisperStatus,
  onClose,
  onAppearanceChange,
  onProfileUpdate,
  onRecheckSdk,
  onOpenVault,
  onResetVault,
}) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleConfirmReset() {
    if (resetting || !onResetVault) return;
    setResetting(true);
    try {
      await onResetVault();
      onClose();
    } finally {
      setResetting(false);
    }
  }

  return (
    <motion.div
      className="sheet-scrim"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !resetting && onClose()}
    >
      <motion.div
        className="sheet-panel"
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.97 }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
        style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 className="t-title">Settings</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close settings">
            <X size={16} weight="light" />
          </button>
        </div>

        {/* Appearance */}
        <div>
          <div className="t-heading">Appearance</div>
          <p className="t-caption" style={{ marginBottom: 8 }}>
            System matches macOS automatically.
          </p>
          <div className="segmented">
            {['system', 'light', 'dark'].map((mode) => (
              <button
                key={mode}
                type="button"
                className={(profile?.appearance || 'system') === mode ? 'active' : ''}
                onClick={() => onAppearanceChange(mode)}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Antigravity SDK */}
        <div style={{ borderTop: '1px solid var(--separator)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="t-heading">Antigravity SDK</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className={`pill ${sdkStatus?.connected ? 'green' : 'amber'}`}>
                {sdkStatus?.connected ? <CheckCircle size={13} weight="light" /> : <WarningCircle size={13} weight="light" />}
                {sdkStatus?.connected ? 'Connected' : 'Offline Fallback'}
              </span>
              <button type="button" className="btn btn-icon" onClick={onRecheckSdk} aria-label="Refresh SDK status">
                <ArrowsClockwise size={14} weight="light" />
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption">Model</span>
              <select
                className="select"
                value={profile?.sdk?.model || 'gemini-4-neon-medium'}
                onChange={(e) => onProfileUpdate({ sdk: { model: e.target.value } })}
              >
                {(sdkStatus?.models || [{ id: 'gemini-4-neon-medium', label: 'Gemini 4 Neon (Medium)' }]).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption">Effort</span>
              <select
                className="select"
                value={profile?.sdk?.effort || 'medium'}
                onChange={(e) => onProfileUpdate({ sdk: { effort: e.target.value } })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>
        </div>

        {/* Local Whisper */}
        <div style={{ borderTop: '1px solid var(--separator)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="t-heading" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Microphone size={15} weight="light" /> Local Whisper Voice-to-Text
            </span>
            <span className={`pill ${whisperStatus?.available ? 'green' : 'amber'}`}>
              {whisperStatus?.available ? `Ready (${whisperStatus.engine})` : 'Not Installed'}
            </span>
          </div>
          <p className="t-caption">{whisperStatus?.installHint}</p>
        </div>

        {/* Rumination & Vault */}
        <div style={{ borderTop: '1px solid var(--separator)', paddingTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(profile?.ruminationOnQuit)}
              onChange={(e) => onProfileUpdate({ ruminationOnQuit: e.target.checked })}
            />
            <span className="t-body">Run Rumination Loop before quitting</span>
          </label>
          <button type="button" className="btn" onClick={onOpenVault}>
            <FolderOpen size={15} weight="light" />
            <span>Open Vault</span>
          </button>
        </div>

        {/* Reset All Knowledge & Projects */}
        <div
          style={{
            borderTop: '1px solid var(--separator)',
            paddingTop: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div className="t-heading">Reset All Knowledge &amp; Projects</div>
              {!confirmingReset && (
                <p className="t-caption">Clear all projects, knowledge graph, and memory.</p>
              )}
            </div>
            {!confirmingReset && (
              <button
                type="button"
                className="btn"
                style={{ color: 'var(--status-red)', flexShrink: 0 }}
                onClick={() => setConfirmingReset(true)}
              >
                Reset Everything
              </button>
            )}
          </div>

          {confirmingReset && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 'var(--r-md)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--separator)',
              }}
            >
              <p className="t-body" style={{ margin: 0 }}>
                Purge all projects, knowledge graph, and memory back to base settings?
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setConfirmingReset(false)}
                  disabled={resetting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={resetting}
                  onClick={handleConfirmReset}
                  style={{
                    background: 'var(--status-red)',
                    color: '#fff',
                    borderColor: 'var(--status-red)',
                  }}
                >
                  {resetting ? 'Resetting…' : 'Confirm Reset'}
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
