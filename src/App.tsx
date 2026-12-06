import { useEffect } from 'react';
import { AlertCenter } from './components/AlertCenter';
import { Navbar } from './components/Navbar';
import { usePageRoute } from './hooks/usePageRoute';
import { DecisionSection } from './sections/DecisionSection';
import { Footer } from './sections/Footer';
import { Hero } from './sections/Hero';
import { SensorsSection } from './sections/SensorsSection';
import { SimulationSection } from './sections/SimulationSection';
import { useSimStore } from './store/useSimStore';
import { useTimeTheme } from './theme/useTimeTheme';

export function App() {
  const { page, navigate } = usePageRoute();
  const sunriseHour = useSimStore((s) => s.thresholds.sunriseHour);
  const sunsetHour = useSimStore((s) => s.thresholds.sunsetHour);
  const fakeHour = useSimStore((s) => s.fakeHour);
  const setNight = useSimStore((s) => s.setNight);
  const tick = useSimStore((s) => s.tick);

  const { preference, setPreference, resolvedTheme } = useTimeTheme({
    sunriseHour,
    sunsetHour,
    fakeHour,
  });

  // Sync 3D scene sky, sun/moon lighting, and solar generation with resolved UI theme
  useEffect(() => {
    setNight(resolvedTheme === 'dark');
  }, [resolvedTheme, setNight]);

  // Global simulation loop runs continuously across all pages
  useEffect(() => {
    const id = window.setInterval(() => {
      tick(0.5);
    }, 500);
    return () => window.clearInterval(id);
  }, [tick]);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: 'var(--bg)',
        color: 'var(--text)',
      }}
    >
      <Navbar
        activePage={page}
        onNavigate={navigate}
        preference={preference}
        setPreference={setPreference}
        resolvedTheme={resolvedTheme}
      />

      <AlertCenter />

      <main className="flex-1">
        {page === 'sensors' && (
          <>
            <Hero />
            <SensorsSection onOpenSimulation={() => navigate('simulation')} />
          </>
        )}
        {page === 'decision' && <DecisionSection />}
        {page === 'simulation' && <SimulationSection />}
      </main>

      <Footer />
    </div>
  );
}

export default App;
