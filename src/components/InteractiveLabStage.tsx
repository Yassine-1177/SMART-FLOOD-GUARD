import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ALERT_STATE_INFO,
  AlertLevel,
  LAB_SCENARIOS,
  LabScenario,
} from '../data/projectData';
import { SENSOR_THRESHOLDS, evaluateWaterState } from '../utils/floodLogic';

export interface InteractiveLabStageProps {
  waterLevel: number;
  autoRising: boolean;
  buzzerMuted: boolean;
  labSpeed: 1 | 2;
  activeScenarioId: LabScenario['id'] | null;
  onChangeWaterLevel: (value: number) => void;
  onToggleAutoRise: () => void;
  onToggleBuzzerMute: () => void;
  onChangeSpeed: (speed: 1 | 2) => void;
  onSelectScenario: (scenario: LabScenario) => void;
  onResetLab: () => void;
  onOpenConclusion: () => void;
}

interface EventEntry {
  id: number;
  level: number;
  alert: AlertLevel;
  message: string;
}

const MAX_HISTORY = 48;

export const InteractiveLabStage: React.FC<InteractiveLabStageProps> = ({
  waterLevel,
  autoRising,
  buzzerMuted,
  labSpeed,
  activeScenarioId,
  onChangeWaterLevel,
  onToggleAutoRise,
  onToggleBuzzerMute,
  onChangeSpeed,
  onSelectScenario,
  onResetLab,
  onOpenConclusion,
}) => {
  const simState = useMemo(() => evaluateWaterState(waterLevel), [waterLevel]);
  const info = ALERT_STATE_INFO[simState.alertLevel];

  const [history, setHistory] = useState<number[]>(() => [Math.round(waterLevel)]);
  const [events, setEvents] = useState<EventEntry[]>(() => [
    {
      id: 1,
      level: Math.round(waterLevel),
      alert: evaluateWaterState(waterLevel).alertLevel,
      message: `État initial simulé : ${ALERT_STATE_INFO[evaluateWaterState(waterLevel).alertLevel].shortName}`,
    },
  ]);

  const prevAlertRef = useRef<AlertLevel>(simState.alertLevel);
  const eventIdRef = useRef<number>(2);
  const lastSampleTimeRef = useRef<number>(0);

  // Record smooth hydrograph samples and discrete state transitions
  useEffect(() => {
    const rounded = Math.round(waterLevel);
    const now = performance.now();
    if (now - lastSampleTimeRef.current >= 140) {
      lastSampleTimeRef.current = now;
      setHistory((prev) => {
        if (prev.length && Math.abs(prev[prev.length - 1] - rounded) < 1 && !autoRising) {
          return prev;
        }
        const next = [...prev, rounded];
        return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
      });
    }

    if (prevAlertRef.current !== simState.alertLevel) {
      prevAlertRef.current = simState.alertLevel;
      const transitionMessage =
        simState.alertLevel === 'danger'
          ? 'Seuil critique atteint — LED rouge (D13) & buzzer (D7) activés'
          : simState.alertLevel === 'alert'
            ? 'Palier intermédiaire franchi — LED orange (D12) activée'
            : 'Retour sous pré-alerte — LED verte (D11) active';

      setEvents((prev) => {
        const entry: EventEntry = {
          id: eventIdRef.current++,
          level: rounded,
          alert: simState.alertLevel,
          message: transitionMessage,
        };
        return [entry, ...prev].slice(0, 4);
      });
    }
  }, [waterLevel, simState.alertLevel, autoRising]);

  const handleReset = () => {
    setHistory([8]);
    setEvents([
      {
        id: eventIdRef.current++,
        level: 8,
        alert: 'normal',
        message: 'Réinitialisation — niveau bas (simulation logicielle)',
      },
    ]);
    prevAlertRef.current = 'normal';
    onResetLab();
  };

  const handleScenarioPick = (scenario: LabScenario) => {
    const startAlert = evaluateWaterState(scenario.startLevel).alertLevel;
    setHistory([scenario.startLevel]);
    setEvents([
      {
        id: eventIdRef.current++,
        level: scenario.startLevel,
        alert: startAlert,
        message: `Scénario chargé : ${scenario.label}`,
      },
    ]);
    prevAlertRef.current = startAlert;
    onSelectScenario(scenario);
  };

  const activeScenario = useMemo(
    () => LAB_SCENARIOS.find((s) => s.id === activeScenarioId) ?? null,
    [activeScenarioId]
  );

  // SVG Hydrograph polyline coordinates
  const graphWidth = 340;
  const graphHeight = 92;
  const padY = 6;
  const levelToY = (lvl: number) =>
    graphHeight - padY - (Math.max(0, Math.min(100, lvl)) / 100) * (graphHeight - padY * 2);

  const polylinePoints = history
    .map((val, idx) => {
      const x = history.length === 1 ? 0 : (idx / (MAX_HISTORY - 1)) * graphWidth;
      return `${x.toFixed(1)},${levelToY(val).toFixed(1)}`;
    })
    .join(' ');

  const areaPoints =
    history.length > 0
      ? `0,${graphHeight - padY} ${polylinePoints} ${(
          ((history.length - 1) / (MAX_HISTORY - 1)) *
          graphWidth
        ).toFixed(1)},${graphHeight - padY}`
      : '';

  const accentColor =
    simState.alertLevel === 'danger'
      ? '#EF4444'
      : simState.alertLevel === 'alert'
        ? '#F97316'
        : '#22C55E';

  const inputPins = [
    { pin: 'D8', label: 'Bas', active: simState.sensorLowActive, threshold: SENSOR_THRESHOLDS.low },
    { pin: 'D9', label: 'Milieu', active: simState.sensorMidActive, threshold: SENSOR_THRESHOLDS.mid },
    { pin: 'D10', label: 'Haut', active: simState.sensorHighActive, threshold: SENSOR_THRESHOLDS.high },
  ];

  const outputPins = [
    { pin: 'D11', label: 'LED Verte', active: simState.ledGreen, color: '#22C55E' },
    { pin: 'D12', label: 'LED Orange', active: simState.ledOrange, color: '#F97316' },
    { pin: 'D13', label: 'LED Rouge', active: simState.ledRed, color: '#EF4444' },
    { pin: 'D7', label: 'Buzzer', active: simState.buzzerActive, color: '#FACC15' },
  ];

  return (
    <section
      aria-label="Scène 11 : Interactive Experience Lab"
      className="pointer-events-none absolute inset-x-0 top-[56px] bottom-[56px] z-20 flex flex-col justify-end md:inset-x-auto md:top-[64px] md:bottom-[64px] md:left-4 md:w-[min(380px,48vw)] md:justify-center lg:left-8 lg:w-[min(535px,46vw)]"
    >
      <div className="sfg-lab-surface pointer-events-auto max-h-full overflow-y-auto px-4 py-4 md:px-6 md:py-5">
        {/* Editorial header — hairline aesthetic, zero heavy badge clutter */}
        <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-3">
          <div>
            <div className="font-mono text-[10px] font-medium tracking-[0.22em] text-[#6BDDF7] uppercase">
              11 · Expérimentation interactive
            </div>
            <h2 className="mt-1 font-display text-[20px] font-semibold tracking-[-0.02em] text-[#F1F8FF] md:text-[24px]">
              Interactive Experience Lab
            </h2>
            <p className="mt-0.5 text-[11.5px] leading-snug text-[#9ABBD9]">
              Simulation logicielle pédagogique — aucun capteur physique connecté.
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div
              className="font-mono text-[28px] leading-none font-semibold tabular-nums md:text-[32px]"
              style={{ color: accentColor }}
            >
              {Math.round(waterLevel)}%
            </div>
            <div className="mt-1 font-mono text-[10px] tracking-[0.14em] text-[#B8D2EA] uppercase">
              {info.shortName}
            </div>
          </div>
        </div>

        {/* Scenario strip */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium tracking-[0.16em] text-[#8FB3D4] uppercase">
            <span>Scénarios de crue simulés</span>
            <span className="font-mono text-[#6BDDF7]">
              {activeScenario ? activeScenario.tag : 'Personnalisé'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
            {LAB_SCENARIOS.map((scenario) => {
              const selected = activeScenarioId === scenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => handleScenarioPick(scenario)}
                  className={`border px-2.5 py-1.5 text-left transition ${
                    selected
                      ? 'border-[#00CFE8]/70 bg-[#00CFE8]/14 text-[#F1F8FF]'
                      : 'border-white/12 bg-white/[0.03] text-[#BDD4EA] hover:border-[#6BDDF7]/45 hover:bg-white/[0.06]'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8]`}
                >
                  <div className="text-[11px] font-semibold leading-tight">{scenario.label}</div>
                  <div className="mt-0.5 font-mono text-[9px] text-[#7FA6CB]">{scenario.tag}</div>
                </button>
              );
            })}
          </div>
          {activeScenario && (
            <p className="mt-1.5 text-[11px] leading-snug text-[#9EBBD7]">
              {activeScenario.description}
            </p>
          )}
        </div>

        {/* Interactive water scrubber & controls */}
        <div className="mt-3 border-t border-white/10 pt-3">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-mono text-[#8FB3D4]">
            <span>0% (sec)</span>
            <span className="text-[#48A9FF]">D8 · {SENSOR_THRESHOLDS.low}%</span>
            <span className="text-[#FDBA74]">D9 · {SENSOR_THRESHOLDS.mid}%</span>
            <span className="text-[#FCA5A5]">D10 · {SENSOR_THRESHOLDS.high}%</span>
            <span>100%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(waterLevel)}
            onChange={(e) => onChangeWaterLevel(Number(e.target.value))}
            aria-label="Niveau d'eau simulé en pourcentage"
            className="sfg-slider w-full cursor-pointer"
          />

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleAutoRise}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8] ${
                autoRising
                  ? 'border-[#00CFE8] bg-[#00CFE8] text-[#05121F]'
                  : 'border-white/16 bg-white/[0.04] text-[#EAF5FF] hover:border-[#00CFE8]/55'
              }`}
            >
              {autoRising ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {autoRising ? 'Pause' : 'Simuler'}
            </button>

            <div className="inline-flex border border-white/14">
              {([1, 2] as const).map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => onChangeSpeed(speed)}
                  className={`px-2.5 py-1.5 font-mono text-[10.5px] font-medium transition ${
                    labSpeed === speed
                      ? 'bg-[#00CFE8]/20 text-[#7CE5FF]'
                      : 'bg-transparent text-[#96B7D6] hover:text-white'
                  }`}
                >
                  {speed}×
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleBuzzerMute}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8] ${
                !buzzerMuted
                  ? 'border-[#FACC15]/70 bg-[#FACC15]/14 text-[#FEF08A]'
                  : 'border-white/14 bg-white/[0.03] text-[#BDD4EA] hover:border-white/30'
              }`}
            >
              {buzzerMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              {buzzerMuted ? 'Buzzer coupé' : 'Buzzer actif'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 border border-white/14 px-2.5 py-1.5 text-[11px] font-medium text-[#BDD4EA] transition hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8] lg:ml-auto"
            >
              <RotateCcw className="h-3 w-3" />
              Réinitialiser
            </button>
          </div>
        </div>

        {/* Hydrograph (live session plot of simulated water level) */}
        <div className="mt-3 hidden border-t border-white/10 pt-3 sm:block">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium tracking-[0.16em] text-[#8FB3D4] uppercase">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3 w-3 text-[#00CFE8]" />
              Courbe de niveau simulée
            </span>
            <span className="font-mono normal-case text-[#7FA6CB]">Historique session</span>
          </div>
          <svg
            viewBox={`0 0 ${graphWidth} ${graphHeight}`}
            className="h-[78px] w-full overflow-visible border border-white/10 bg-[#05101D]/80"
            role="img"
            aria-label="Courbe temporelle du niveau d'eau simulé"
          >
            {/* Threshold guide hairlines */}
            <line
              x1={0}
              x2={graphWidth}
              y1={levelToY(SENSOR_THRESHOLDS.high)}
              y2={levelToY(SENSOR_THRESHOLDS.high)}
              stroke="#EF4444"
              strokeOpacity={0.38}
              strokeDasharray="3 4"
            />
            <line
              x1={0}
              x2={graphWidth}
              y1={levelToY(SENSOR_THRESHOLDS.mid)}
              y2={levelToY(SENSOR_THRESHOLDS.mid)}
              stroke="#F97316"
              strokeOpacity={0.35}
              strokeDasharray="3 4"
            />
            <line
              x1={0}
              x2={graphWidth}
              y1={levelToY(SENSOR_THRESHOLDS.low)}
              y2={levelToY(SENSOR_THRESHOLDS.low)}
              stroke="#38BDF8"
              strokeOpacity={0.32}
              strokeDasharray="3 4"
            />
            {areaPoints && (
              <polygon points={areaPoints} fill={accentColor} fillOpacity={0.14} />
            )}
            {polylinePoints && (
              <polyline
                points={polylinePoints}
                fill="none"
                stroke={accentColor}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
          </svg>
        </div>

        {/* Verified Pin Matrix (D8..D10 inputs -> D11..D13/D7 outputs) */}
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
          <div>
            <div className="mb-1.5 font-mono text-[9.5px] tracking-[0.16em] text-[#8FB3D4] uppercase">
              Entrées capteurs
            </div>
            <div className="space-y-1">
              {inputPins.map((p) => (
                <div
                  key={p.pin}
                  className="flex items-center justify-between border-b border-white/[0.06] pb-1 text-[11px]"
                >
                  <span className="font-mono text-[#CFE4F8]">
                    {p.pin} <span className="font-sans text-[#7FA6CB]">· {p.label}</span>
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      p.active ? 'text-[#5CE7FA]' : 'text-[#5D7B98]'
                    }`}
                  >
                    {p.active ? 'HAUT (1)' : 'BAS (0)'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 font-mono text-[9.5px] tracking-[0.16em] text-[#8FB3D4] uppercase">
              Sorties signalisation
            </div>
            <div className="space-y-1">
              {outputPins.map((p) => (
                <div
                  key={p.pin}
                  className="flex items-center justify-between border-b border-white/[0.06] pb-1 text-[11px]"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#CFE4F8]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: p.active ? p.color : '#223A52',
                        boxShadow: p.active ? `0 0 8px ${p.color}` : 'none',
                      }}
                    />
                    {p.pin} <span className="font-sans text-[#7FA6CB]">{p.label}</span>
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      p.active ? 'text-[#F1F8FF]' : 'text-[#5D7B98]'
                    }`}
                  >
                    {p.active ? '1' : '0'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Transition Log + Next scene link */}
        <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
          <div className="hidden space-y-1 md:block">
            <div className="font-mono text-[9.5px] tracking-[0.16em] text-[#8FB3D4] uppercase">
              Journal de session
            </div>
            {events.slice(0, 3).map((ev) => (
              <div
                key={ev.id}
                className="flex items-baseline justify-between gap-2 text-[11px] text-[#C8DDF1]"
              >
                <span className="truncate">{ev.message}</span>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#7FA6CB]">
                  {ev.level}%
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenConclusion}
            className="inline-flex w-full items-center justify-center gap-2 border border-[#00CFE8]/50 bg-[#00CFE8]/12 px-4 py-2 text-[12px] font-semibold text-[#EAF8FF] transition hover:bg-[#00CFE8]/22 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8]"
          >
            Passer à la finale (scène 12)
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
