import { useState } from 'react';
import * as Icons from 'lucide-react';

/**
 * Known SIMULATE variable schema.
 *
 * Variable names must match exactly the identifiers used in SIMULATE clauses
 * inside the .arch rule files (ArchQL_v3_2.md §9). Backend sends them as
 * `simulation: { maxCPU: 90, maxFanOut: 12, ... }` in POST /validate body
 * (ApiContract.md §4).
 *
 * When a frontend value is present, it overrides the rule's own SIMULATE default.
 * When absent, the rule default is used. (ArchQL_v3_2.md §9 — Resolution order.)
 */
const SIMULATION_VAR_SCHEMA = {
  maxCPU: {
    label: 'Max CPU Threshold',
    description: 'Flag servers whose cpu property exceeds this %',
    icon: 'Cpu',
    unit: '%',
    min: 50,
    max: 100,
    step: 5,
    default: 80,
    ruleDefault: '80–85 (rule default)',
    color: '#f59e0b',
  },
  maxFanOut: {
    label: 'Max Broker Fan-Out',
    description: 'Flag MessageBrokers with more than N outbound consumers',
    icon: 'GitFork',
    unit: '',
    min: 5,
    max: 50,
    step: 5,
    default: 15,
    ruleDefault: '15 (rule default)',
    color: '#a855f7',
  },
  minDatabases: {
    label: 'Min Databases Required',
    description: 'Warn when total Database count falls below this',
    icon: 'Database',
    unit: '',
    min: 1,
    max: 10,
    step: 1,
    default: 2,
    ruleDefault: '2 (rule default)',
    color: '#22c55e',
  },
};

/**
 * Build initial simulation values from schema defaults.
 */
export function buildDefaultSimulationValues() {
  return Object.fromEntries(
    Object.entries(SIMULATION_VAR_SCHEMA).map(([k, v]) => [k, v.default])
  );
}

/**
 * SimulationPanel
 *
 * Renders collapsible sliders for each SIMULATE variable.
 * Shown only when the backend has at least one rule with hasSimulation=true.
 *
 * Props:
 *   simulationRules    — RuleMetadata[] filtered to hasSimulation: true
 *   simulationValues   — Record<string, number> current slider values
 *   onSimulationChange — (varName: string, value: number) => void
 */
export default function SimulationPanel({ simulationRules, simulationValues, onSimulationChange }) {
  const [expanded, setExpanded] = useState(true);

  // Don't render if no simulation rules are loaded
  if (!simulationRules || simulationRules.length === 0) return null;

  const vars = Object.entries(SIMULATION_VAR_SCHEMA);

  const handleReset = () => {
    Object.entries(SIMULATION_VAR_SCHEMA).forEach(([k, v]) => {
      onSimulationChange(k, v.default);
    });
  };

  // Check if any values differ from defaults
  const isDirty = Object.entries(SIMULATION_VAR_SCHEMA).some(
    ([k, v]) => (simulationValues[k] ?? v.default) !== v.default
  );

  return (
    <div className="sim-panel">
      <button
        className="sim-panel-toggle"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
      >
        <div className="sim-panel-toggle-left">
          <Icons.Sliders size={13} />
          <span>Simulation Overrides</span>
          <span className="sim-panel-count">{vars.length}</span>
          {isDirty && <span className="sim-panel-dirty" title="Values modified from defaults">●</span>}
        </div>
        <Icons.ChevronDown
          size={13}
          className={`sim-chevron ${expanded ? 'expanded' : ''}`}
        />
      </button>

      {expanded && (
        <div className="sim-panel-body">
          <p className="sim-panel-description">
            Override <code>SIMULATE</code> defaults for{' '}
            <strong>{simulationRules.length}</strong> loaded rule{simulationRules.length !== 1 ? 's' : ''}.
            Values are sent with every validate call.
          </p>

          {vars.map(([varName, schema]) => {
            const currentVal = simulationValues[varName] ?? schema.default;
            const pct = ((currentVal - schema.min) / (schema.max - schema.min)) * 100;

            return (
              <div key={varName} className="sim-slider-row">
                <div className="sim-slider-header">
                  <label className="sim-slider-label" htmlFor={`sim-${varName}`}>
                    {schema.label}
                  </label>
                  <span className="sim-slider-value" style={{ color: schema.color }}>
                    {currentVal}{schema.unit}
                  </span>
                </div>
                <p className="sim-slider-desc">{schema.description}</p>
                <div className="sim-slider-track-wrapper">
                  <input
                    id={`sim-${varName}`}
                    type="range"
                    min={schema.min}
                    max={schema.max}
                    step={schema.step}
                    value={currentVal}
                    onChange={(e) => onSimulationChange(varName, Number(e.target.value))}
                    className="sim-slider"
                    style={{ '--pct': `${pct}%`, '--thumb-color': schema.color }}
                  />
                </div>
                <div className="sim-slider-range">
                  <span>{schema.min}{schema.unit}</span>
                  <span className="sim-default-hint">default: {schema.ruleDefault}</span>
                  <span>{schema.max}{schema.unit}</span>
                </div>
              </div>
            );
          })}

          {isDirty && (
            <button className="sim-reset-btn" onClick={handleReset}>
              <Icons.RotateCcw size={11} />
              Reset to rule defaults
            </button>
          )}
        </div>
      )}
    </div>
  );
}
