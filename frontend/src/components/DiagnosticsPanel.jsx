import * as Icons from 'lucide-react';

export default function DiagnosticsPanel({
  violations = [],
  validationMeta = null,
  hasValidated = false,
  validating = false,
  onSelectViolation,
}) {
  const errorCount = validationMeta?.bySeverity?.ERROR || violations.filter((v) => v.severity === 'ERROR').length;
  const warningCount = validationMeta?.bySeverity?.WARNING || violations.filter((v) => v.severity === 'WARNING').length;
  const infoCount = validationMeta?.bySeverity?.INFO || violations.filter((v) => v.severity === 'INFO').length;

  return (
    <div className="diagnostics-panel">
      {/* Header with summary badges */}
      <div className="diagnostics-header">
        <div className="diagnostics-title">
          <Icons.Terminal size={16} />
          <span>Diagnostics & Rule Violations</span>
        </div>

        <div className="diagnostics-summary">
          {validating ? (
            <span className="summary-badge meta">
              <Icons.Loader2 size={12} className="spinner" style={{ marginRight: 4, display: 'inline-block' }} />
              Evaluating...
            </span>
          ) : !hasValidated ? (
            <span className="summary-badge meta">Ready</span>
          ) : violations.length === 0 ? (
            <span className="summary-badge" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              0 Violations
            </span>
          ) : (
            <>
              {errorCount > 0 && (
                <span className="summary-badge error">
                  {errorCount} {errorCount === 1 ? 'Error' : 'Errors'}
                </span>
              )}
              {warningCount > 0 && (
                <span className="summary-badge warning">
                  {warningCount} {warningCount === 1 ? 'Warning' : 'Warnings'}
                </span>
              )}
              {infoCount > 0 && (
                <span className="summary-badge meta">
                  {infoCount} Info
                </span>
              )}
              {validationMeta?.durationMs !== undefined && (
                <span className="summary-badge meta">
                  {validationMeta.rulesEvaluated || 0} rules • {validationMeta.durationMs}ms
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Diagnostics Body */}
      <div className="diagnostics-body">
        {validating ? (
          <div className="diagnostics-placeholder">
            <Icons.Loader2 size={24} className="spinner" style={{ marginRight: 10 }} />
            Evaluating architecture graph against ArchQL rules...
          </div>
        ) : !hasValidated ? (
          <div className="diagnostics-placeholder">
            No diagnostics to display. Click &quot;Validate Architecture&quot; to run ArchQL rules.
          </div>
        ) : violations.length === 0 ? (
          <div className="diagnostics-success-state">
            <Icons.CheckCircle2 size={36} className="success-icon" />
            <div>
              <h4>Architecture Validated — No Violations Detected</h4>
              <p>
                Successfully evaluated {validationMeta?.rulesEvaluated || 'all'} ArchQL rules across{' '}
                {validationMeta?.nodesEvaluated || 0} nodes and {validationMeta?.edgesEvaluated || 0} edges in{' '}
                {validationMeta?.durationMs || 0}ms.
              </p>
            </div>
          </div>
        ) : (
          <div className="violations-list">
            {violations.map((violation, idx) => {
              const sev = String(violation.severity || 'ERROR').toLowerCase();
              const isError = sev === 'error';

              return (
                <div
                  key={`${violation.ruleName}-${idx}`}
                  className={`violation-item severity-${sev}`}
                  onClick={() => onSelectViolation && onSelectViolation(violation)}
                  style={{ cursor: onSelectViolation ? 'pointer' : 'default' }}
                  title="Click to highlight affected components on canvas"
                >
                  <div className="violation-icon">
                    {isError ? (
                      <Icons.AlertCircle size={18} />
                    ) : (
                      <Icons.AlertTriangle size={18} />
                    )}
                  </div>

                  <div className="violation-content">
                    <div className="violation-top">
                      <span className="violation-rule">{violation.ruleName}</span>
                      <span className="violation-file">{violation.ruleFile}</span>
                    </div>

                    <div className="violation-msg">{violation.message}</div>

                    {violation.highlightedNodeIds && violation.highlightedNodeIds.length > 0 && (
                      <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                          Nodes:
                        </span>
                        {violation.highlightedNodeIds.map((nid) => (
                          <span
                            key={nid}
                            style={{
                              fontSize: 10,
                              fontFamily: 'var(--font-mono)',
                              padding: '1px 5px',
                              borderRadius: 4,
                              background: 'var(--bg-tertiary)',
                              color: 'var(--text-secondary)',
                              border: '1px solid var(--border-color)',
                            }}
                          >
                            {nid.length > 12 ? nid.slice(0, 8) + '...' : nid}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
