import { useState, useCallback } from "react";
import { METRO_ZONES, TOWN_STOPS } from "../data/resumeData";
import TownTour from "../components/TownTour";
import PortfolioDossier from "../components/PortfolioDossier";

function Portfolio() {
  const [visitedIds, setVisitedIds] = useState([TOWN_STOPS[0].id]);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [dossierTab, setDossierTab] = useState("origin");

  const handleVisitStop = useCallback((stopId) => {
    setVisitedIds((prev) => (prev.includes(stopId) ? prev : [...prev, stopId]));
  }, []);

  const handleOpenDossier = useCallback((tabId) => {
    setDossierTab(tabId || "origin");
    setDossierOpen(true);
  }, []);

  return (
    <main className="arcade-shell">
      <TownTour
        visitedIds={visitedIds}
        onVisitStop={handleVisitStop}
        onOpenDossier={handleOpenDossier}
      />

      <PortfolioDossier
        isOpen={dossierOpen}
        initialTab={dossierTab}
        unlockedZoneIds={METRO_ZONES.map((z) => z.id)}
        onUnlockAll={() => {}}
        onClose={() => setDossierOpen(false)}
      />
    </main>
  );
}

export default Portfolio;
