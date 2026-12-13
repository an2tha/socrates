import { useState } from 'react';
import { motion } from 'motion/react';
import { X, CheckCircle, WarningCircle, ArrowsClockwise, FolderOpen, Microphone, Globe } from '@phosphor-icons/react';
import { SPRING_SHEET } from '../lib/springs';
import { SUPPORTED_LANGUAGES, useI18n } from '../lib/i18n';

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
  const { t, language, languageMeta } = useI18n();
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
          <h2 className="t-title">{t('settings.title')}</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label={t('settings.closeAria')}>
            <X size={16} weight="light" />
          </button>
        </div>

        {/* Language */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="t-heading" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Globe size={15} weight="light" /> {t('settings.language')}
          </div>
          <p className="t-caption" style={{ marginBottom: 2 }}>
            {t('settings.languageHint')}
          </p>
          <select
            className="select"
            aria-label={t('settings.language')}
            value={language}
            onChange={(e) => onProfileUpdate({ language: e.target.value })}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeLabel} ({lang.label})
              </option>
            ))}
          </select>
        </div>

        {/* Appearance */}
        <div style={{ borderTop: '1px solid var(--separator)', paddingTop: 14 }}>
          <div className="t-heading">{t('settings.appearance')}</div>
          <p className="t-caption" style={{ marginBottom: 8 }}>
            {t('settings.appearanceHint')}
          </p>
          <div className="segmented">
            {['system', 'light', 'dark'].map((mode) => (
              <button
                key={mode}
                type="button"
                className={(profile?.appearance || 'system') === mode ? 'active' : ''}
                onClick={() => onAppearanceChange(mode)}
              >
                {t(`settings.appearance.${mode}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Agent provider */}
        <div style={{ borderTop: '1px solid var(--separator)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="t-heading">{t('settings.agentProvider')}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className={`pill ${sdkStatus?.connected ? 'green' : 'amber'}`}>
                {sdkStatus?.connected ? <CheckCircle size={13} weight="light" /> : <WarningCircle size={13} weight="light" />}
                {sdkStatus?.connected ? t('common.connected') : t('common.notConnected')}
              </span>
              <button type="button" className="btn btn-icon" onClick={onRecheckSdk} aria-label="Refresh SDK status">
                <ArrowsClockwise size={14} weight="light" />
              </button>
            </div>
          </div>

          <label className="t-caption">{t('settings.provider')}
            <select className="select" value={profile?.sdk?.provider || 'antigravity'}
              onChange={(e) => onProfileUpdate({ sdk: { provider: e.target.value, model: e.target.value === 'codex' ? '' : 'gemini-4-neon-medium' } })}>
              <option value="antigravity">Antigravity</option><option value="codex">Codex SDK</option>
            </select>
          </label>
          {profile?.sdk?.provider === 'codex' && <p className="t-caption">{t('settings.codexHint')}</p>}
          {sdkStatus?.error && <p role="status" className="t-caption">{sdkStatus.error}</p>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption">{t('settings.model')}</span>
              {profile?.sdk?.provider === 'codex' ? <input className="input" aria-label="Codex model" placeholder={t('settings.codexModelPlaceholder')}
                value={profile?.sdk?.model || ''} onChange={(e) => onProfileUpdate({ sdk: { model: e.target.value } })} /> : <select
                className="select"
                value={profile?.sdk?.model || 'gemini-4-neon-medium'}
                onChange={(e) => onProfileUpdate({ sdk: { model: e.target.value } })}
              >
                {(sdkStatus?.models || [{ id: 'gemini-4-neon-medium', label: 'Gemini 4 Neon (Medium)' }]).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>}
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption">{t('settings.effort')}</span>
              <select
                className="select"
                value={profile?.sdk?.effort || 'medium'}
                onChange={(e) => onProfileUpdate({ sdk: { effort: e.target.value } })}
              >
                <option value="low">{t('settings.effort.low')}</option>
                <option value="medium">{t('settings.effort.medium')}</option>
                <option value="high">{t('settings.effort.high')}</option>
              </select>
            </label>
          </div>
        </div>

        {/* Local Whisper */}
        <div style={{ borderTop: '1px solid var(--separator)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="t-heading" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Microphone size={15} weight="light" /> {t('settings.whisperTitle')}
            </span>
            <span className={`pill ${whisperStatus?.available ? 'green' : 'amber'}`}>
              {whisperStatus?.available
                ? t('settings.whisperReady', { engine: whisperStatus.engine, lang: languageMeta.nativeLabel })
                : t('settings.whisperNotInstalled')}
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
            <span className="t-body">{t('settings.ruminationOnQuit')}</span>
          </label>
          <button type="button" className="btn" onClick={onOpenVault}>
            <FolderOpen size={15} weight="light" />
            <span>{t('settings.openVault')}</span>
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
              <div className="t-heading">{t('settings.resetTitle')}</div>
              {!confirmingReset && (
                <p className="t-caption">{t('settings.resetHint')}</p>
              )}
            </div>
            {!confirmingReset && (
              <button
                type="button"
                className="btn"
                style={{ color: 'var(--status-red)', flexShrink: 0 }}
                onClick={() => setConfirmingReset(true)}
              >
                {t('settings.resetButton')}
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
                {t('settings.resetConfirmBody')}
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setConfirmingReset(false)}
                  disabled={resetting}
                >
                  {t('common.cancel')}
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
                  {resetting ? t('settings.resetting') : t('settings.resetConfirmButton')}
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
