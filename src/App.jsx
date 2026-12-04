import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { Perf } from 'r3f-perf'
import { MuseumRoom } from './components/scene/MuseumRoom'
import { MuseumMonuments } from './components/scene/MuseumMonuments'
import { AdjacentMuseumWing } from './components/scene/AdjacentMuseumWing'
import { MuseumExterior } from './components/scene/MuseumExterior'
import { MuseumVisitors } from './components/scene/MuseumVisitors'
import { BedroomIntro3D } from './components/scene/BedroomIntro3D'
import { PlayerController } from './components/scene/PlayerController'
import { HudOverlay } from './components/scene/HudOverlay'
import { ExhibitStand } from './components/exhibits/ExhibitStand'
import { ExhibitHolo3D } from './components/exhibits/ExhibitHolo3D'
import { CartelAtlasLayer } from './components/exhibits/CartelAtlasLayer'
import { RetroExhibitsLayer } from './components/exhibits/RetroExhibitsLayer'
import { ArchiveModal } from './components/exhibits/ArchiveModal'
import { LandingOverlay } from './components/ui/LandingOverlay'
import { IntroOverlay } from './components/ui/IntroOverlay'
import { Relief2026Overlay } from './components/ui/Relief2026Overlay'
import { ArchiveIndex } from './components/ui/ArchiveIndex'
import { EpilogueModal } from './components/ui/EpilogueModal'
import { FrugalAssistant } from './components/ui/FrugalAssistant'
import { IotDigitalTwinModal } from './components/ui/IotDigitalTwinModal'
import { CasinoTableModal } from './components/ui/CasinoTableModal'
import { LaserMazeModal } from './components/ui/LaserMazeModal'
import { FutureForgeModal } from './components/ui/FutureForgeModal'
import { GreenSkillModal } from './components/ui/GreenSkillModal'
import { NotFoundOverlay } from './components/ui/NotFoundOverlay'
import { TeleportOverlay } from './components/ui/TeleportOverlay'
import { ChronoShiftOverlay } from './components/ui/ChronoShiftOverlay'
import { ModeSelectOverlay } from './components/ui/ModeSelectOverlay'
import { PortalQuizModal } from './components/ui/PortalQuizModal'
import { TutorialModal } from './components/ui/TutorialModal'
import { KonamiEasterEgg } from './components/ui/KonamiEasterEgg'
import { BlackHoleOverlay } from './components/ui/BlackHoleOverlay'
import { TimeRewind2006Overlay } from './components/ui/TimeRewind2006Overlay'
import { useArchiveStore } from './store/useArchiveStore'
import { EXHIBITS } from './data/exhibitData'
import { PLAYER_SPAWN_Z } from './constants/museumLayout'

// Monte la chambre 3D uniquement pendant la séquence chambre (0..19.25 s) -> +0 draw call sur l'accueil et en jeu
function BedroomIntroGate() {
  const bedroomIntroActive = useArchiveStore((state) => state.bedroomIntroActive)
  if (!bedroomIntroActive) return null
  return <BedroomIntro3D />
}

export default function App() {
  return (
    <main className="museum-viewport">
      <div id="museum-canvas-container" className="canvas-container">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ fov: 60, near: 0.08, far: 245, position: [0, 1.7, PLAYER_SPAWN_Z] }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          {import.meta.env.DEV && <Perf position="top-left" />}

          <Suspense fallback={null}>
            <BedroomIntroGate />
            <Physics gravity={[0, -9.81, 0]}>
              <MuseumRoom />
              <MuseumMonuments />
              <AdjacentMuseumWing />
              <MuseumExterior />
              <MuseumVisitors />
              <CartelAtlasLayer />
              <ExhibitHolo3D />
              <RetroExhibitsLayer />
              {EXHIBITS.map((exhibit) => (
                <ExhibitStand key={exhibit.id} exhibit={exhibit} />
              ))}
              <PlayerController />
            </Physics>
          </Suspense>

          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur luminanceThreshold={1.28} intensity={0.46} />
          </EffectComposer>
        </Canvas>
      </div>

      <LandingOverlay />
      <IntroOverlay />
      <HudOverlay />
      <ModeSelectOverlay />
      <PortalQuizModal />
      <TutorialModal />
      <ArchiveModal />
      <ArchiveIndex />
      <EpilogueModal />
      <FrugalAssistant />
      <IotDigitalTwinModal />
      <CasinoTableModal />
      <LaserMazeModal />
      <FutureForgeModal />
      <GreenSkillModal />
      <TeleportOverlay />
      <ChronoShiftOverlay />
      <BlackHoleOverlay />
      <Relief2026Overlay />
      <TimeRewind2006Overlay />
      <NotFoundOverlay />
      <KonamiEasterEgg />
    </main>
  )
}
