import React from 'react';
import { motion } from 'framer-motion';
import { NODE_CATALOG, SENSOR_IDS, SensorId } from '../engine/sensorCatalog';
import { useSimStore } from '../store/useSimStore';
import { SensorCard } from '../components/SensorCard';

interface SensorsSectionProps {
  onOpenSimulation?: () => void;
}

export const SensorsSection: React.FC<SensorsSectionProps> = ({ onOpenSimulation }) => {
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const history = useSimStore((s) => s.history);
  const selectNode = useSimStore((s) => s.selectNode);

  const visibleSensors = SENSOR_IDS.filter(
    (id) => thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
  );

  const handleInspectIn3D = (sensorId: SensorId) => {
    selectNode(sensorId, true);
    onOpenSimulation?.();
  };

  return (
    <section aria-labelledby="sensors-grid-heading" className="pb-12 pt-2">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="sensors-grid-heading"
              className="text-lg font-semibold tracking-tight"
              style={{ color: 'var(--text)' }}
            >
              Live Sensor Network ({visibleSensors.length} Nodes)
            </h2>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Hover or click the info icon on any card for ecological significance and wiring details.
            </p>
          </div>
          <div className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
            Solar input: <strong style={{ color: 'var(--text)' }}>{sim.solarInput.toFixed(0)} W</strong>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.35 }}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
        >
          {visibleSensors.map((sensorId) => (
            <SensorCard
              key={sensorId}
              sensorId={sensorId}
              value={sim.reportedReadings[sensorId]}
              faultMode={sim.sensorFaults[sensorId]}
              commLink={sim.commLink}
              simTimeSec={sim.simTimeSec}
              history={history}
              thresholds={thresholds}
              season={sim.season}
              onInspectIn3D={handleInspectIn3D}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
};
