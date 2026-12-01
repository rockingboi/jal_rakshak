import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Cloud,
  Cpu,
  Gauge,
  LayoutDashboard,
  Radio,
  Sun,
  X,
} from 'lucide-react';
import { useSimStore } from '../store/useSimStore';

export function ArchitectureModal() {
  const open = useSimStore((s) => s.archModalOpen);
  const setOpen = useSimStore((s) => s.setArchModalOpen);
  const sim = useSimStore((s) => s.sim);

  const anyFault = Object.values(sim.sensorFaults).some((f) => f !== 'OK');

  const stages = [
    {
      title: 'Field Sensors (S1-S9)',
      sub: 'Level, Flow, DO, Temp, pH, Turbidity, Gate & Rain',
      icon: Activity,
      ok: !anyFault,
      badge: anyFault ? 'SENSOR FAULT' : 'All Probes OK',
    },
    {
      title: 'ESP32 Controller',
      sub: 'ADC Sampling + Solar & Battery Management',
      icon: Cpu,
      ok: true,
      badge: `${sim.solarInput.toFixed(1)}W Solar | ${sim.batteryLevel.toFixed(0)}% Bat`,
    },
    {
      title: 'LoRa / GSM Link',
      sub: 'Long-range telemetry uplink',
      icon: Radio,
      ok: sim.commLink,
      badge: sim.commLink ? 'Connected' : 'LINK DOWN',
    },
    {
      title: 'Cloud MQTT / HTTP',
      sub: 'Time-series ingest & broker',
      icon: Cloud,
      ok: sim.commLink,
      badge: sim.commLink ? 'Streaming' : 'Timeout',
    },
    {
      title: 'Decision Engine',
      sub: 'Priority rules + Seasonal E-flow + Hysteresis',
      icon: Cpu,
      ok: sim.mode !== 'FAIL_SAFE',
      badge: sim.mode,
    },
    {
      title: 'Sluice Gate Actuator',
      sub: 'Rate-limited motorized release',
      icon: Gauge,
      ok: true,
      badge: `${sim.gateOpening.toFixed(0)}% Open`,
    },
    {
      title: 'Web Digital Twin',
      sub: 'Real-time 3D + Charts + Alerts',
      icon: LayoutDashboard,
      ok: true,
      badge: 'Live 60 FPS',
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-4xl rounded-2xl p-6 text-slate-100"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-teal-300">
                  JalRaksha System Architecture
                </h2>
                <p className="text-xs text-slate-400">
                  Live end-to-end telemetry pipeline from river probes to automated dam gate control
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {stages.map((st, idx) => {
                const Icon = st.icon;
                return (
                  <div key={st.title} className="relative flex items-center gap-2">
                    <div
                      className={`flex-1 rounded-xl border p-3 ${
                        st.ok
                          ? 'border-teal-400/35 bg-slate-900/80'
                          : 'border-red-500/60 bg-red-950/40 animate-pulse'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Icon className={`h-4 w-4 ${st.ok ? 'text-teal-300' : 'text-red-400'}`} />
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                            st.ok
                              ? 'bg-teal-500/20 text-teal-200'
                              : 'bg-red-500/30 text-red-200'
                          }`}
                        >
                          {st.badge}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white">{st.title}</div>
                      <div className="mt-0.5 text-[10px] text-slate-400">{st.sub}</div>
                    </div>
                    {idx < stages.length - 1 && (
                      <ArrowRight className="hidden lg:block h-4 w-4 shrink-0 text-teal-400/70" />
                    )}
                  </div>
                );
              })}

              {/* Power Subsystem Card */}
              <div className="rounded-xl border border-amber-400/35 bg-amber-950/20 p-3">
                <div className="flex items-center justify-between mb-1">
                  <Sun className="h-4 w-4 text-amber-300" />
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                    Off-Grid Power
                  </span>
                </div>
                <div className="text-xs font-bold text-white">Solar PV + Battery</div>
                <div className="mt-0.5 text-[10px] text-slate-300">
                  Powers remote river sensor station &amp; LoRa transceiver 24/7.
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
