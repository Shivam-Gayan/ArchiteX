import * as Icons from 'lucide-react';

export default function ConnectionGuideModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const rulesCheatsheet = [
    {
      category: 'Observability',
      flow: 'Server ➔ Tracing',
      rule: 'No Distributed Tracing in Architecture',
      severity: 'INFO',
      explanation: 'Servers emit distributed telemetry to the Tracing collector. The arrow must point into Tracing (Server ➔ Tracing), not the other way around.',
      correct: 'Server ➔ Tracing',
      wrong: 'Tracing ➔ Server',
    },
    {
      category: 'Availability',
      flow: 'LoadBalancer ➔ Server (≥ 2 servers)',
      rule: 'Single Server Behind Load Balancer',
      severity: 'ERROR',
      explanation: 'Load balancers must distribute traffic across at least 2 distinct server instances to prevent single points of failure.',
      correct: 'LB ➔ Server 1, LB ➔ Server 2',
      wrong: 'Server ➔ LB or only 1 Server',
    },
    {
      category: 'Security',
      flow: 'Client ➔ APIGateway ➔ Server',
      rule: 'Client Directly Accesses Database / Server Directly Reachable',
      severity: 'ERROR',
      explanation: 'Clients must never have direct edges to Databases or internal Servers. All external ingress must enter through an APIGateway.',
      correct: 'Client ➔ APIGateway ➔ Server ➔ Database',
      wrong: 'Client ➔ Database',
    },
    {
      category: 'Performance',
      flow: 'Server ➔ Cache & Server ➔ Database',
      rule: 'No Cache Before Database',
      severity: 'WARNING',
      explanation: 'Servers reading from high-throughput databases should have an intermediate Cache connection to absorb repeated read spikes.',
      correct: 'Server ➔ Cache ➔ Database (or Server connected to both)',
      wrong: 'Server only connected to Database',
    },
    {
      category: 'Messaging',
      flow: 'Server ➔ MessageBroker / Queue ➔ Worker',
      rule: 'Single Worker Consuming Queue / Excessive Fan-Out',
      severity: 'WARNING',
      explanation: 'Servers publish asynchronous tasks to Queues or MessageBrokers, which are then consumed by background Workers.',
      correct: 'Server ➔ Queue ➔ Worker',
      wrong: 'Worker ➔ Server',
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog connection-guide-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-icon-badge">
              <Icons.Compass size={20} />
            </div>
            <div>
              <h3>Edge Connection & Architecture Guide</h3>
              <p>How edge directions, components, and ArchQL validation rules work together</p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose} title="Close guide">
            <Icons.X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Key Principle Banner */}
          <div className="guide-banner">
            <Icons.AlertCircle size={20} className="guide-banner-icon" />
            <div>
              <strong>Why Edge Direction Matters</strong>
              <p>
                In ArchQL rules, <code>MATCH (a) -&gt; (b)</code> checks the exact direction of your edge arrow:
                <strong> from Source to Target</strong>. Arrows must follow the flow of caller to receiver (who initiates the connection or data transfer).
              </p>
            </div>
          </div>

          {/* Quick Actions Guide */}
          <div className="guide-section">
            <h4>Quick Connection Controls</h4>
            <div className="guide-controls-grid">
              <div className="guide-control-card">
                <div className="control-icon"><Icons.MousePointerClick size={16} /></div>
                <div>
                  <strong>Connect Components</strong>
                  <span>Drag from the initiator handle and release on the receiver component. The arrow will point in the direction of your drag.</span>
                </div>
              </div>
              <div className="guide-control-card">
                <div className="control-icon"><Icons.ArrowLeftRight size={16} /></div>
                <div>
                  <strong>Flip Arrow Direction</strong>
                  <span>Select any edge on the canvas and click <em>&quot;⇄ Reverse Direction&quot;</em> in the Properties panel on the right.</span>
                </div>
              </div>
              <div className="guide-control-card">
                <div className="control-icon"><Icons.Trash2 size={16} /></div>
                <div>
                  <strong>Delete Element</strong>
                  <span>Select any node or edge and press <kbd>Delete</kbd> or <kbd>Backspace</kbd> on your keyboard.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Common Architectural Rules & Direction Cheatsheet */}
          <div className="guide-section">
            <h4>Standard Architectural Topologies in ArchiteX</h4>
            <div className="guide-cheatsheet-list">
              {rulesCheatsheet.map((item) => (
                <div key={item.rule} className="cheatsheet-card">
                  <div className="cheatsheet-header">
                    <span className="cheatsheet-category">{item.category}</span>
                    <span className={`cheatsheet-severity severity-${item.severity.toLowerCase()}`}>
                      {item.severity}
                    </span>
                    <span className="cheatsheet-flow">{item.flow}</span>
                  </div>
                  <p className="cheatsheet-desc">{item.explanation}</p>
                  <div className="cheatsheet-comparison">
                    <div className="compare-item valid">
                      <Icons.Check size={14} />
                      <span><strong>Correct:</strong> {item.correct}</span>
                    </div>
                    <div className="compare-item invalid">
                      <Icons.X size={14} />
                      <span><strong>Triggers error:</strong> {item.wrong}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <div className="modal-footer-note">
            <Icons.HelpCircle size={14} />
            <span>Need to change simulation thresholds? Use the <strong>Simulation Overrides</strong> sliders in the left sidebar.</span>
          </div>
          <button className="modal-primary-btn" onClick={onClose}>
            Got it, Back to Canvas
          </button>
        </div>
      </div>
    </div>
  );
}
