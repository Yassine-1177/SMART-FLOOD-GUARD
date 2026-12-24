import React from 'react';
import { ArrowRight, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  ALERT_STATE_INFO,
  AlertLevel,
  ORIGINAL_TEXT,
  PROBLEMATIQUE_POINTS,
  SceneId,
  SOLUTION_STEPS,
} from '../data/projectData';
import { evaluateWaterState, SENSOR_THRESHOLDS } from '../utils/floodLogic';

interface ChapterPanelProps {
  sceneId: SceneId;
  waterLevel: number;
  alertDemoLevel: AlertLevel;
  autoRising: boolean;
  buzzerMuted: boolean;
  onChangeAlertDemo: (level: AlertLevel) => void;
  onChangeWaterLevel: (level: number) => void;
  onToggleAutoRise: () => void;
  onResetSimulation: () => void;
  onToggleMute: () => void;
  onNavigateScene: (sceneId: SceneId) => void;
  onOpenSheets: () => void;
}

const ALERT_TONES: Record<AlertLevel, { accent: string; soft: string; text: string }> = {
  normal: { accent: '#22C55E', soft: 'rgba(20, 83, 45, 0.28)', text: '#86EFAC' },
  alert: { accent: '#FF9D42', soft: 'rgba(124, 45, 18, 0.3)', text: '#FDBA74' },
  danger: { accent: '#F04444', soft: 'rgba(127, 29, 29, 0.34)', text: '#FCA5A5' },
};

export const ChapterPanel: React.FC<ChapterPanelProps> = ({
  sceneId,
  waterLevel,
  alertDemoLevel,
  autoRising,
  buzzerMuted,
  onChangeAlertDemo,
  onChangeWaterLevel,
  onToggleAutoRise,
  onResetSimulation,
  onToggleMute,
  onNavigateScene,
  onOpenSheets,
}) => {
  // Fallback card if ever rendered directly for Scene 2
  if (sceneId === 'problematique') {
    return (
      <section
        aria-label="Scène 2 — La problématique"
        className="pointer-events-auto sfg-lab-surface sfg-scroll max-h-[46vh] w-full max-w-[470px] overflow-y-auto p-5 text-[#EAF5FF] md:max-h-none md:overflow-visible md:p-6"
      >
        <p className="font-mono-num text-[10px] font-medium tracking-[0.22em] text-[#48A9FF] uppercase">
          02 · Problématique
        </p>
        <h2 className="font-display mt-1.5 text-[28px] font-semibold leading-tight tracking-tight [text-wrap:balance]">
          La montée soudaine des eaux
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#CFE3F5]">{ORIGINAL_TEXT}</p>
        <div className="mt-5 grid grid-cols-1 gap-3.5 border-t border-white/12 pt-4 sm:grid-cols-2">
          {PROBLEMATIQUE_POINTS.map((pt) => (
            <div key={pt.num} className="border-t border-white/10 pt-2">
              <p className="font-mono-num text-[10px] font-medium text-[#48A9FF]">{pt.num}</p>
              <p className="mt-0.5 text-sm font-semibold text-white">{pt.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#9EC0DC]">{pt.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
          <button
            type="button"
            onClick={onOpenSheets}
            className="cursor-pointer text-xs font-medium text-[#48A9FF] underline-offset-4 hover:underline"
          >
            Voir la fiche 1 originale
          </button>
          <button
            type="button"
            onClick={() => onNavigateScene('solution')}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap bg-[#00CFE8] px-4 py-2 text-xs font-semibold text-[#05121F] transition-colors hover:bg-[#48A9FF]"
          >
            Découvrir notre solution
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  // Fallback card if ever rendered directly for Scene 3
  if (sceneId === 'solution') {
    return (
      <section
        aria-label="Scène 3 — Notre solution"
        className="pointer-events-auto sfg-lab-surface sfg-scroll max-h-[46vh] w-full max-w-[445px] overflow-y-auto p-5 text-[#EAF5FF] md:max-h-none md:overflow-visible md:p-6"
      >
        <p className="font-mono-num text-[10px] font-medium tracking-[0.22em] text-[#00CFE8] uppercase">
          03 · Notre solution
        </p>
        <h2 className="font-display mt-1.5 text-[28px] font-semibold leading-tight tracking-tight [text-wrap:balance]">
          Surveillance hydrique autonome et graduée
        </h2>
        <ol className="mt-5 space-y-3 border-t border-white/12 pt-4">
          {SOLUTION_STEPS.map((st) => (
            <li key={st.num} className="flex items-start gap-3 border-b border-white/[0.07] pb-3 last:border-b-0 last:pb-0">
              <span className="font-mono-num mt-0.5 text-[11px] font-semibold text-[#00CFE8]">
                {st.num}
              </span>
              <div>
                <p className="text-sm font-semibold text-[#EAF5FF]">{st.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#9EC0DC]">{st.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex items-center justify-end border-t border-white/12 pt-4">
          <button
            type="button"
            onClick={() => onNavigateScene('alerts')}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap bg-[#00CFE8] px-4 py-2 text-xs font-semibold text-[#05121F] transition-colors hover:bg-[#48A9FF]"
          >
            Voir les trois niveaux d’alerte
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  // SCÈNE 4 — LES TROIS NIVEAUX D'ALERTE (Editorial vertical signal rail — zero stacked boxes!)
  if (sceneId === 'alerts') {
    const activeInfo = ALERT_STATE_INFO[alertDemoLevel];
    const order: AlertLevel[] = ['normal', 'alert', 'danger'];

    return (
      <section
        aria-label="Scène 4 — Les trois niveaux d’alerte"
        className="pointer-events-auto sfg-lab-surface sfg-scroll max-h-[48vh] w-full max-w-[440px] overflow-y-auto px-5 py-5 text-[#EAF5FF] md:max-h-none md:overflow-visible md:px-6 md:py-6"
      >
        <div className="border-b border-white/12 pb-3.5">
          <p className="font-mono-num text-[10px] font-medium tracking-[0.22em] text-[#00CFE8] uppercase">
            04 · Signalisation graduée
          </p>
          <h2 className="font-display mt-1 text-[27px] font-semibold leading-tight tracking-[-0.02em] text-[#F1F8FF]">
            Les trois niveaux d’alerte
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#9ABBD9]">
            Chaque palier de la colonne pilote une sortie numérique dédiée.
          </p>
        </div>

        {/* Hairline vertical timeline rail */}
        <div className="relative mt-4 pl-6">
          <div
            aria-hidden="true"
            className="absolute bottom-3 left-[7px] top-3 w-px bg-white/15"
          />
          <div className="space-y-1">
            {order.map((lvl) => {
              const info = ALERT_STATE_INFO[lvl];
              const isActive = alertDemoLevel === lvl;
              const tone = ALERT_TONES[lvl];
              const pinLabel = lvl === 'normal' ? 'D11' : lvl === 'alert' ? 'D12' : 'D13 · D7';
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeAlertDemo(lvl)}
                  className="group relative flex w-full cursor-pointer flex-col border-b border-white/[0.07] py-3 pl-3 pr-2 text-left transition last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8]"
                  style={{
                    backgroundColor: isActive ? tone.soft : 'transparent',
                  }}
                >
                  {/* Signal node directly on the vertical rail */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-[22px] top-4 h-3 w-3 rounded-full border transition-transform"
                    style={{
                      backgroundColor: isActive ? tone.accent : '#071525',
                      borderColor: isActive ? tone.accent : 'rgba(184, 210, 234, 0.45)',
                      boxShadow: isActive ? `0 0 14px ${tone.accent}` : 'none',
                      transform: isActive ? 'scale(1.15)' : 'scale(1)',
                    }}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[12.5px] font-semibold tracking-tight"
                      style={{ color: isActive ? tone.text : '#EAF5FF' }}
                    >
                      {info.label}
                    </span>
                    <span
                      className="font-mono-num shrink-0 text-[10px] font-medium"
                      style={{ color: isActive ? tone.text : '#7FA6CB' }}
                    >
                      {pinLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#C4DAEE]">
                    {info.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/12 pt-4">
          <div className="text-[11px] text-[#96B7D6]">
            Actif :{' '}
            <strong className="font-semibold" style={{ color: ALERT_TONES[alertDemoLevel].text }}>
              {activeInfo.shortName}
            </strong>
          </div>
          <button
            type="button"
            onClick={() => onNavigateScene('showcase')}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap bg-[#00CFE8] px-4 py-2 text-xs font-semibold text-[#05121F] transition-colors hover:bg-[#48A9FF]"
          >
            Modèle 3D à 360°
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  // SCÈNE 10 — SIMULATION PÉDAGOGIQUE (Refined open instrumentation + link to Scene 11 Lab)
  if (sceneId === 'simulation') {
    const sim = evaluateWaterState(waterLevel);
    const activeInfo = ALERT_STATE_INFO[sim.alertLevel];
    const presetKeys: AlertLevel[] = ['normal', 'alert', 'danger'];
    const activeTone = ALERT_TONES[sim.alertLevel];

    return (
      <section
        aria-label="Scène 10 — Simulation pédagogique"
        className="pointer-events-auto sfg-lab-surface sfg-scroll max-h-[48vh] w-full max-w-[450px] overflow-y-auto px-5 py-5 text-[#EAF5FF] md:max-h-none md:overflow-visible md:px-6 md:py-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-3.5">
          <div>
            <p className="font-mono-num text-[10px] font-medium tracking-[0.22em] text-[#00CFE8] uppercase">
              10 · Simulation pédagogique
            </p>
            <h2 className="font-display mt-1 text-[25px] font-semibold leading-tight tracking-[-0.02em] text-[#F1F8FF]">
              Montée progressive des eaux
            </h2>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={
              buzzerMuted ? 'Activer le son du buzzer' : 'Couper le son du buzzer'
            }
            title={
              buzzerMuted
                ? 'Son du buzzer désactivé par défaut — cliquez pour activer'
                : 'Son du buzzer activé — cliquez pour couper'
            }
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border transition-colors ${
              buzzerMuted
                ? 'border-white/16 bg-white/[0.04] text-[#9EC0DC] hover:text-[#EAF5FF]'
                : 'border-[#FACC15]/70 bg-[#FACC15]/16 text-[#FEF08A]'
            }`}
          >
            {buzzerMuted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>

        <p className="mt-2.5 text-[11px] leading-relaxed text-[#9EBBD7]">
          Démonstration logicielle fidèle aux fiches techniques (aucun capteur physique connecté).
          Son du buzzer coupé par défaut.
        </p>

        {/* Minimalist hairline preset tabs */}
        <div className="mt-3.5 grid grid-cols-3 border border-white/14">
          {presetKeys.map((key) => {
            const info = ALERT_STATE_INFO[key];
            const isActive = sim.alertLevel === key;
            const tone = ALERT_TONES[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeWaterLevel(info.waterTarget)}
                style={{
                  backgroundColor: isActive ? tone.soft : 'transparent',
                  color: isActive ? tone.text : '#CFE3F5',
                  borderBottom: isActive ? `2px solid ${tone.accent}` : '2px solid transparent',
                }}
                className="cursor-pointer whitespace-nowrap px-2 py-2 text-xs font-semibold transition-colors hover:bg-white/[0.04]"
              >
                {key === 'normal' ? 'Normal' : key === 'alert' ? 'Pré-alerte' : 'Danger'}
              </button>
            );
          })}
        </div>

        {/* Clean open status readout */}
        <div
          className="mt-3.5 border-y py-2.5 transition-colors"
          style={{
            borderColor: `${activeTone.accent}45`,
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-semibold" style={{ color: activeTone.text }}>
              {activeInfo.label}
            </p>
            <span
              className="font-mono-num text-[20px] font-semibold leading-none tabular-nums"
              style={{ color: activeTone.accent }}
            >
              {Math.round(waterLevel)}%
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#C8DDF1]">{activeInfo.description}</p>
        </div>

        <div className="mt-3.5">
          <label htmlFor="water-level-slider" className="sr-only">
            Niveau d’eau simulé
          </label>
          <input
            id="water-level-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(waterLevel)}
            onChange={(e) => onChangeWaterLevel(Number(e.target.value))}
            className="sfg-slider w-full"
          />
          <div className="mt-1.5 flex justify-between font-mono-num text-[10.5px] text-[#8FB3D4]">
            <span>Sec (0%)</span>
            <span>Pré-alerte ({SENSOR_THRESHOLDS.mid}%)</span>
            <span>Danger ({SENSOR_THRESHOLDS.high}%)</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleAutoRise}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap bg-[#00CFE8] px-3 py-1.5 text-xs font-semibold text-[#05121F] transition-colors hover:bg-[#48A9FF]"
            >
              {autoRising ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {autoRising ? 'Pause' : 'Montée auto'}
            </button>
            <button
              type="button"
              onClick={onResetSimulation}
              aria-label="Réinitialiser la simulation à zéro"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/16 bg-white/[0.04] text-[#CFE3F5] hover:text-[#EAF5FF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigateScene('lab')}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#00CFE8]/50 bg-[#00CFE8]/12 px-3.5 py-1.5 text-xs font-semibold text-[#EAF8FF] transition-colors hover:bg-[#00CFE8]/22"
          >
            Labo interactif
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  return null;
};
