import { expect, test } from '@playwright/test'

test.describe('THE LAST ARCHIVE — Parcours Complet (Accueil, 2046/2006, Visiteurs 3D, Double QCM & Retour 2026)', () => {
  test('écran accueil, visite libre + visiteurs 3D, bascule 2046/2006, histoire + QCM 1 -> Trou Noir -> 2006 -> QCM 2 -> Retour 2026', async ({
    page,
  }) => {
    const consoleErrors = []
    const failedRequests = []

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message)
    })
    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedRequests.push(`${res.status()} ${res.url()}`)
      }
    })

    // 1. ÉCRAN D'ACCUEIL PLEIN ÉCRAN (LandingOverlay) avec les 2 cartes Histoire & Visite Libre
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const canvas = page.locator('#museum-canvas-container canvas').first()
    await expect(canvas).toBeVisible({ timeout: 15_000 })

    const landing = page.getByTestId('landing-overlay')
    await expect(landing).toBeVisible()
    await expect(page.locator('#intro-title')).toHaveText('THE LAST ARCHIVE')
    await expect(page.getByTestId('btn-start-story')).toBeVisible()
    await expect(page.getByTestId('btn-start-free')).toBeVisible()
    const landingJuryBar = page.getByTestId('landing-jury-bar')
    await expect(landingJuryBar).toBeVisible()
    await expect(landingJuryBar).toContainText('CASINO IA (CGI)')
    await expect(landingJuryBar).toContainText('IA FRUGALE (FST-UN)')
    await expect(landingJuryBar).toContainText('GREENSKILL (SALVIA)')
    await expect(landingJuryBar).toContainText('JUMEAU IoT (EPSI)')
    await expect(landingJuryBar).toContainText('DÉDALE LASER')
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'tests/screenshots/landing-screen.png' })

    // 1b. DÉFIS JURY 1 CLIC : Salvia GreenSkill (presets + analyse + download SKILL.md) + CGI Casino IA (Bayésien + VIP ALLIN + #404 Casino)
    await page.getByTestId('jury-pill-greenskill').click()
    const greenDialog = page.locator('dialog.greenskill-dialog[open]')
    await expect(greenDialog).toBeVisible()
    await expect(greenDialog.getByTestId('greenskill-fixed-code')).toContainText('StringBuilder')
    await greenDialog.getByTestId('btn-greenskill-preset-three-useframe-alloc').click()
    await greenDialog.getByTestId('btn-run-greenskill').click()
    await expect(greenDialog.getByTestId('greenskill-fixed-code')).toContainText('_tmpOffset')
    await expect(greenDialog.getByTestId('greenskill-issues')).toContainText('GS-JS-001')
    const skillDownloadPromise = page.waitForEvent('download')
    await greenDialog.getByTestId('btn-download-skill-md').click()
    const skillDownload = await skillDownloadPromise
    expect(skillDownload.suggestedFilename()).toBe('SKILL.md')
    await greenDialog.getByTestId('tab-greenskill-md').click()
    await expect(greenDialog.getByTestId('greenskill-md-content')).toContainText('name: greenskill-analyser')
    await page.screenshot({ path: 'tests/screenshots/salvia-greenskill.png' })
    await greenDialog.locator('.archive-close-btn').last().click()
    await expect(greenDialog).toHaveCount(0)

    await page.getByTestId('jury-pill-casino').click()
    const casinoDialog = page.locator('dialog.casino-dialog[open]')
    await expect(casinoDialog).toBeVisible()
    await expect(casinoDialog.getByTestId('casino-bayes-panel')).toContainText('P(Vraie Archive | Indice)')
    expect(Number(await casinoDialog.getByTestId('casino-tokens-value').textContent())).toBe(500)
    for (const k of ['KeyA', 'KeyL', 'KeyL', 'KeyI', 'KeyN']) {
      await page.keyboard.press(k)
    }
    await expect(casinoDialog.getByTestId('casino-vip-banner')).toContainText('TABLE VIP 2046')
    expect(Number(await casinoDialog.getByTestId('casino-tokens-value').textContent())).toBe(1000)
    await casinoDialog.getByTestId('btn-casino-poker').click()
    await expect(casinoDialog.getByTestId('casino-poker-result')).toBeVisible()
    await casinoDialog.getByTestId('btn-casino-truth').click()
    await expect(casinoDialog.getByTestId('casino-reveal-box')).toBeVisible()
    await page.screenshot({ path: 'tests/screenshots/cgi-casino-vip.png' })
    await casinoDialog.getByTestId('btn-casino-404').click()
    const casino404 = page.getByTestId('casino-404-overlay')
    await expect(casino404).toBeVisible()
    await expect(casino404).toContainText("404 — Tapis perdu ! La maison n'a pas trouvé cette archive")
    await casino404.getByTestId('btn-return-from-404').click()
    await expect(casino404).toHaveCount(0)
    await expect(landing).toBeVisible()

    // Vérifie la page autonome public/404.html (copiée dans dist/404.html au build)
    const page404Res = await page.evaluate(async () => {
      const res = await fetch('./404.html')
      const txt = await res.text()
      return { status: res.status, hasTitle: txt.includes('Tapis perdu') }
    })
    expect(page404Res).toEqual({ status: 200, hasTitle: true })

    // 1c. DÉFI CTRL+ALT+LAB (EPSI LILLE) — Jumeau Numérique CHRONO-NODE S1 + bouton « Simuler un dépassement »
    await page.getByTestId('jury-pill-iot').click()
    const iotDialog = page.getByTestId('iot-digital-twin-dialog')
    await expect(iotDialog).toBeVisible()
    await expect(iotDialog).toContainText('CHRONO-NODE S1')
    await expect(iotDialog).toContainText('Grande Nef Centrale')
    await iotDialog.getByTestId('btn-iot-simulate-breach').click()
    await expect(iotDialog.getByTestId('iot-alert-banner')).toBeVisible()
    await expect(iotDialog.getByTestId('iot-actuators')).toContainText('ACTIVE')
    await expect(iotDialog).toHaveAttribute('data-iot-status', 'alert')
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'tests/screenshots/defi-iot-twin.png' })
    await iotDialog.locator('.archive-close-btn').last().click()
    await expect(iotDialog).not.toBeVisible()

    // 1d. DÉFI LASERGAME-EVOLUTION — Dédale Emagresal of ze Night (canvas actif + 3 modes Solo / 2J / Spectateur + classements)
    await page.getByTestId('jury-pill-laser').click()
    const laserDialog = page.getByTestId('laser-maze-dialog')
    await expect(laserDialog).toBeVisible()
    await expect(laserDialog).toContainText('DÉDALE EMAGRESAL OF ZE NIGHT')
    await expect(laserDialog.getByTestId('laser-maze-canvas')).toBeVisible()
    await expect(laserDialog.getByTestId('btn-laser-mode-solo')).toBeVisible()
    await expect(laserDialog.getByTestId('btn-laser-mode-versus')).toBeVisible()
    await expect(laserDialog.getByTestId('btn-laser-mode-spectator')).toBeVisible()
    await expect(laserDialog.getByTestId('laser-leaderboard')).toBeVisible()
    // Active brièvement le mode Spectateur IA Live puis capture visuelle 1280x720
    await laserDialog.getByTestId('btn-laser-mode-spectator').click()
    await page.waitForTimeout(450)
    await page.screenshot({ path: 'tests/screenshots/defi-laser-maze.png' })
    await laserDialog.locator('.archive-close-btn').last().click()
    await expect(laserDialog).not.toBeVisible()
    await expect(landing).toBeVisible()

    // 2. MODE VISITEUR DIRECT (btn-start-free) -> accès immédiat aux deux musées + visiteurs 3D vivants
    await page.getByTestId('btn-start-free').click()
    await expect(landing).toHaveCount(0)

    const freeStartState = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return {
        hasStarted: s.hasStarted,
        introDone: s.introDone,
        gameMode: s.gameMode,
        portalUnlocked: s.portalUnlocked,
        eraMode: s.eraMode,
      }
    })
    expect(freeStartState).toEqual({
      hasStarted: true,
      introDone: true,
      gameMode: 'free',
      portalUnlocked: true,
      eraMode: '2046',
    })

    // Mini-guide rapide non bloquant visible au réveil puis fermé dès le premier pas
    await expect(page.getByTestId('tutorial-welcome-hint')).toBeVisible()
    await expect(page.locator('.hud-sector')).toContainText('MUSÉE DU FUTUR · ÉPOQUE 2046')

    // Marche libre ZQSD sans Pointer Lock -> auto-dismiss du mini-guide
    const beforeWalkZ = await page.evaluate(() => window.__CAMERA_DEBUG__.getState().pos[2])
    await page.keyboard.down('KeyW')
    try {
      await expect
        .poll(() => page.evaluate(() => window.__CAMERA_DEBUG__.getState().pos[2]), {
          timeout: 6_000,
        })
        .toBeLessThan(beforeWalkZ - 0.15)
    } finally {
      await page.keyboard.up('KeyW')
    }
    await expect(page.getByTestId('tutorial-welcome-hint')).toHaveCount(0)
    await page.waitForTimeout(450)

    // Capture grand angle de la Grande Nef 2046 (26×34×11 m : Globe Holographique, passerelles verre, verrière géodésique, 8 stands, 10 robots)
    await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(0, 2.35, 13.8, 0, 0.08)
    })
    await page.waitForTimeout(450)
    await page.screenshot({ path: 'tests/screenshots/grand-museum-2046-monuments.png' })
    const future2046Check = await page.evaluate(() => ({
      stats: window.__CAMERA_DEBUG__.getRenderStats(),
      metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
    }))
    expect(future2046Check.stats.calls).toBeLessThan(96)
    expect(future2046Check.metrics.hasVisitors).toBe(true)
    expect(future2046Check.metrics.hasGrandMonuments).toBe(true)
    expect(future2046Check.metrics.monumentEra).toBe('2046')
    expect(future2046Check.metrics.visitorMeshCount).toBeLessThanOrEqual(5)
    expect(future2046Check.metrics.visitorMeshCount).toBeGreaterThanOrEqual(4)
    expect(future2046Check.metrics.visitorStyle).toBe('robots-2046')
    expect(future2046Check.metrics.sciFiConesVisible).toBe(true)

    // Capture gros plan d'un androïde 2046 de face (visiteur #4 à -2.4, z: 6.4)
    await page.evaluate(() => {
      const px = -1.96
      const pz = 7.75
      const dx = -2.4 - px
      const dz = 6.4 - pz
      const yaw = Math.atan2(-dx, -dz)
      window.__CAMERA_DEBUG__.setDebugPose(px, 1.54, pz, yaw, -0.06)
    })
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'tests/screenshots/museum-2046-robots.png' })

    // Retour vue grande nef avant le tutoriel et la bascule 2006
    await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(0, 2.35, 13.8, 0, 0.08)
    })
    await page.waitForTimeout(200)

    // Vérification du Tutoriel complet [H]
    await page.keyboard.press('KeyH')
    const tutorialDialog = page.locator('dialog.tutorial-dialog[open]')
    await expect(tutorialDialog).toBeVisible()
    await page.screenshot({ path: 'tests/screenshots/tutorial-modal.png' })
    await page.getByTestId('btn-close-tutorial').click()
    await expect(tutorialDialog).toHaveCount(0)

    // 3. BASCULE INSTANTANÉE VERS LA GRANDE NEF 2006 (touche X) : Beffroi 4,6 m, mezzanine Grand Palais, monuments historiques, humains PS3, < 96 draw calls
    await page.keyboard.press('KeyX')
    await expect(page.locator('.hud-layer')).toHaveAttribute('data-era-mode', '2006')
    await expect(page.locator('.hud-sector')).toContainText('MUSÉE ANCIEN · ÉPOQUE 2006')
    await expect(page.locator('.hud-layer--retro2006')).toBeVisible()
    await page.waitForTimeout(650)

    await page.screenshot({ path: 'tests/screenshots/grand-museum-2006-monuments.png' })
    const retro2006Check = await page.evaluate(() => ({
      stats: window.__CAMERA_DEBUG__.getRenderStats(),
      metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
    }))
    expect(retro2006Check.stats.calls).toBeLessThan(96)
    expect(retro2006Check.metrics.hasVisitors).toBe(true)
    expect(retro2006Check.metrics.hasGrandMonuments).toBe(true)
    expect(retro2006Check.metrics.monumentEra).toBe('2006')
    expect(retro2006Check.metrics.visitorMeshCount).toBeLessThanOrEqual(5)
    expect(retro2006Check.metrics.visitorStyle).toBe('humans-2006')
    expect(retro2006Check.metrics.hasRetroExhibits).toBe(true)
    expect(retro2006Check.metrics.sciFiConesVisible).toBe(false)
    expect(retro2006Check.metrics.sciFiRingsVisible).toBe(false)

    // Capture gros plan d'humains 2006 style PS3 (visiteur #0 à -4.4, z: 10.0)
    await page.evaluate(() => {
      const px = -5.55
      const pz = 10.15
      const dx = -4.4 - px
      const dz = 10.0 - pz
      const yaw = Math.atan2(-dx, -dz)
      window.__CAMERA_DEBUG__.setDebugPose(px, 1.56, pz, yaw, -0.05)
    })
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'tests/screenshots/museum-2006-ps3-humans.png' })

    // Retour vue grande nef puis bascule 2046 via [X]
    await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(0, 1.85, 13.4, 0, 0)
    })
    await page.waitForTimeout(150)

    // Retour instantané en 2046 via [X]
    await page.keyboard.press('KeyX')
    await expect(page.locator('.hud-sector')).toContainText('MUSÉE DU FUTUR · ÉPOQUE 2046')

    // 3b. GRANDE ARCHE OUVERTE & TRAVERSÉE CONTINUE (ΔZ = +34 m, zéro flash) + TRANSFORMATION MAINS 2046 ↔ HUMAIN 2006
    // Vue 1 : Depuis 2046 regardant à travers la Grande Arche Nord dans la VRAIE Grande Nef 2006 vivante (Beffroi, mezzanine, humains PS3, vitrines)
    await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(0, 1.85, -11.4, 0, 0.02)
    })
    await page.waitForTimeout(500)
    const doorway2046Check = await page.evaluate(() => ({
      stats: window.__CAMERA_DEBUG__.getRenderStats(),
      metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
    }))
    expect(doorway2046Check.stats.calls).toBeLessThan(96)
    expect(doorway2046Check.metrics.hasNorthPortalPreview).toBe(true)
    expect(doorway2046Check.metrics.hasAdjacentVisitors).toBe(true)
    expect(doorway2046Check.metrics.hasAdjacentMonuments).toBe(true)
    expect(doorway2046Check.metrics.adjacentVisitorStyle).toBe('humans-2006')
    expect(doorway2046Check.metrics.playerBodyStyle).toBe('bionic-2046')
    await page.screenshot({ path: 'tests/screenshots/grand-doorway-transition.png' })

    // Traversée directe à pied sans flash ni téléportation (z < -17.35 -> ΔZ = +34 m) + transformation immédiate en humain 2006 !
    const beforeSeamlessCross = await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(0, 1.65, -16.4, 0, 0)
      const s = window.__ARCHIVE_STORE__.getState()
      return { chronoShiftAt: s.chronoShiftAt, seamlessPortalNonce: s.seamlessPortalNonce }
    })
    await page.keyboard.down('KeyW')
    try {
      await expect
        .poll(
          () =>
            page.evaluate(() => ({
              era: window.__ARCHIVE_STORE__.getState().eraMode,
              z: window.__CAMERA_DEBUG__.getState().pos[2],
            })),
          { timeout: 8_000 },
        )
        .toEqual(expect.objectContaining({ era: '2006' }))
    } finally {
      await page.keyboard.up('KeyW')
    }
    const postPortalCheck = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return {
        pos: window.__CAMERA_DEBUG__.getState().pos,
        chronoShiftAt: s.chronoShiftAt,
        seamlessPortalNonce: s.seamlessPortalNonce,
        calls: window.__CAMERA_DEBUG__.getRenderStats().calls,
        metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
      }
    })
    expect(postPortalCheck.pos[2]).toBeGreaterThan(13.5)
    expect(postPortalCheck.pos[2]).toBeLessThan(17.2)
    expect(postPortalCheck.chronoShiftAt).toBe(beforeSeamlessCross.chronoShiftAt)
    expect(postPortalCheck.seamlessPortalNonce).toBe(beforeSeamlessCross.seamlessPortalNonce + 1)
    expect(postPortalCheck.calls).toBeLessThan(96)
    expect(postPortalCheck.metrics.playerBodyStyle).toBe('human-2006')

    // Vue 2 : Depuis 2006 regardant à travers la Grande Arche Nord dans la VRAIE Grande Nef 2046 (Globe Holographique, passerelles, robots) + MAINS HUMAINES 2006 !
    await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(0, 1.85, -11.4, 0, 0.02)
    })
    await page.waitForTimeout(500)
    const doorway2006Check = await page.evaluate(() => ({
      stats: window.__CAMERA_DEBUG__.getRenderStats(),
      metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
    }))
    expect(doorway2006Check.stats.calls).toBeLessThan(96)
    expect(doorway2006Check.metrics.hasNorthPortalPreview).toBe(true)
    expect(doorway2006Check.metrics.hasAdjacentVisitors).toBe(true)
    expect(doorway2006Check.metrics.hasAdjacentMonuments).toBe(true)
    expect(doorway2006Check.metrics.adjacentVisitorStyle).toBe('robots-2046')
    expect(doorway2006Check.metrics.playerBodyStyle).toBe('human-2006')
    await page.screenshot({ path: 'tests/screenshots/doorway-2006-looking-into-2046.png' })

    // En se retournant après avoir franchi la porte : l'ancien musée a disparu derrière soi, remplacé par la grande sortie vers l'extérieur (z = +17) !
    await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(0, 1.72, 15.6, Math.PI, 0.02)
    })
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'tests/screenshots/portal-turned-around-exit.png' })

    // 3c. GRAND EXTÉRIEUR MONUMENTAL (Sortie Sud ouverte, décalée +7 m -> z = +22.8) dans les 2 époques (< 96 draw calls)
    await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(-3.2, 2.05, 22.8, Math.PI - 0.13, 0.12)
    })
    await page.waitForTimeout(550)
    const ext2006Check = await page.evaluate(() => ({
      stats: window.__CAMERA_DEBUG__.getRenderStats(),
      metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
    }))
    expect(ext2006Check.stats.calls).toBeLessThan(96)
    expect(ext2006Check.metrics.hasExteriorWorld).toBe(true)
    expect(ext2006Check.metrics.exteriorEra).toBe('2006')
    await page.screenshot({ path: 'tests/screenshots/exterior-2006-plaza.png' })

    // Bascule en 2046 sur l'esplanade extérieure -> Mégalopole Solaire (fontaine cinétique, bassins + passerelles, monorail sur viaduc, arche solaire, 52 tours sculptées, 24 aérocars)
    await page.keyboard.press('KeyX')
    await expect(page.locator('.hud-sector')).toContainText('MUSÉE DU FUTUR · ÉPOQUE 2046')
    await page.waitForTimeout(600)
    const ext2046Check = await page.evaluate(() => ({
      stats: window.__CAMERA_DEBUG__.getRenderStats(),
      metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
    }))
    expect(ext2046Check.stats.calls).toBeLessThan(96)
    expect(ext2046Check.metrics.hasExteriorWorld).toBe(true)
    expect(ext2046Check.metrics.exteriorEra).toBe('2046')
    await page.screenshot({ path: 'tests/screenshots/exterior-2046-plaza.png' })

    // 4. PARCOURS MODE HISTOIRE COMPLET : Landing -> btn-start-story -> Intro 3D -> Skip -> QCM 1 (2046) -> Trou Noir -> 2006 -> QCM 2 (2006) -> Retour 2026
    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.getState().returnToLanding()
    })
    await expect(landing).toBeVisible()
    await page.getByTestId('btn-start-story').click()

    await expect(page.locator('.cinema-intro')).toBeVisible()
    await expect(page.locator('.cinematic-act-code')).toHaveText(/^TEMPS (I|II|III|IV|V) \/ V$/)
    await page.keyboard.press('Space')
    await expect(page.locator('.cinema-intro')).toHaveCount(0)

    const storyStart = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return {
        introDone: s.introDone,
        gameMode: s.gameMode,
        eraMode: s.eraMode,
        portalUnlocked: s.portalUnlocked,
      }
    })
    expect(storyStart).toEqual({
      introDone: true,
      gameMode: 'story',
      eraMode: '2046',
      portalUnlocked: false,
    })

    // Vérifie le suivi de tâches guidées + boussole directionnelle temps réel en Mode Histoire
    const questTracker = page.getByTestId('quest-tracker')
    const compass = page.getByTestId('temporal-compass')
    await expect(questTracker).toBeVisible()
    await expect(questTracker).toContainText('CHAPITRE 1 — 2046')
    await expect(questTracker).toContainText('Explorer 3 œuvres du Futur (0/3)')
    await expect(compass).toBeVisible()
    // Ferme le mini-bandeau d'accueil pour une capture nette du suivi de quêtes + boussole
    await page.evaluate(() => window.__ARCHIVE_STORE__.getState().dismissTutorialHint())
    await page.waitForTimeout(300)
    await page.screenshot({ path: 'tests/screenshots/quest-compass-hud.png' })

    // Vérifie qu'en 2046 les infos s'affichent EN 3D DIRECTEMENT AU-DESSUS DU MODÈLE (zéro modale 2D bloquante)
    await page.evaluate(async () => {
      const { EXHIBITS } = await import('/src/data/exhibitData.js')
      window.__ARCHIVE_STORE__.getState().selectExhibit(EXHIBITS[1]) // Fusion Compacte [7.2, 0, 10.6]
      const px = 3.45
      const py = 1.82
      const pz = 11.35
      const dx = 6.98 - px
      const dy = 2.42 - py
      const dz = 10.6 - pz
      const yaw = Math.atan2(-dx, -dz)
      const pitch = Math.atan2(dy, Math.hypot(dx, dz))
      window.__CAMERA_DEBUG__.setDebugPose(px, py, pz, yaw, pitch)
    })
    await expect(page.locator('dialog.archive-dialog[open]')).toHaveCount(0)
    await expect(page.getByTestId('holo-3d-bar')).toBeVisible()
    await expect(page.getByTestId('holo-3d-bar')).toContainText('FUSION COMPACTE CIVILE')
    await page.waitForTimeout(550)
    const holo3DCheck = await page.evaluate(() => ({
      stats: window.__CAMERA_DEBUG__.getRenderStats(),
      metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
    }))
    expect(holo3DCheck.stats.calls).toBeLessThan(96)
    expect(holo3DCheck.metrics.hasActiveHolo3D).toBe(true)
    expect(holo3DCheck.metrics.holo3DExhibitId).toBe('ARC-2035-002')
    await page.screenshot({ path: 'tests/screenshots/article-holo-2046.png' })

    // Ferme la projection 3D avec Échap et vérifie l'incrément de quête (1/3)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('holo-3d-bar')).toHaveCount(0)
    const afterHoloClose = await page.evaluate(() => window.__CAMERA_DEBUG__.getSceneMetrics())
    expect(afterHoloClose.hasActiveHolo3D).toBe(false)
    await expect(questTracker).toContainText('Explorer 3 œuvres du Futur (1/3)')
    await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(0, 1.65, 14.2, 0, 0)
    })

    // Vérifie que les 20 pistes MP3 offline répondent en 200 OK
    const audioStatuses = await page.evaluate(async () => {
      const files = [
        './audio/cinematic-drone.mp3',
        './audio/typing-glitch.mp3',
        './audio/time-warp.mp3',
        './audio/holo-open.mp3',
        './audio/footstep.mp3',
        './audio/heartbeat-riser.mp3',
        './audio/cinema-braam.mp3',
        './audio/solar-swell.mp3',
        './audio/glass-shatter.mp3',
        './audio/awakening-chime.mp3',
        './audio/bed-sheets-rustle.mp3',
        './audio/alarm-2046.mp3',
        './audio/shock-tinnitus.mp3',
        './audio/faint-thud.mp3',
        './audio/rewind-2006.mp3',
        './audio/lofi-2006-room.mp3',
        './audio/city-2046-ambience.mp3',
        './audio/voice-wakeup.mp3',
        './audio/voice-shock-2046.mp3',
        './audio/voice-faint.mp3',
      ]
      return Promise.all(
        files.map(async (url) => {
          const res = await fetch(url)
          return { url, status: res.status, size: (await res.arrayBuffer()).byteLength }
        }),
      )
    })
    for (const item of audioStatuses) {
      expect(item.status).toBe(200)
      expect(item.size).toBeGreaterThan(2000)
    }

    // 4a. QCM 1 — MUSÉE DU FUTUR 2046 (échec < 80 % puis réussite 100 % -> déverrouillage Porte Nord)
    await page.keyboard.press('KeyQ')
    const quizDialog = page.locator('dialog.portal-quiz-dialog[open]')
    await expect(quizDialog).toBeVisible()
    await expect(quizDialog).toHaveAttribute('data-quiz-stage', '2046')
    await expect(quizDialog.locator('.portal-quiz-threshold')).toContainText('80 %')

    for (const wrongIdx of [1, 0, 0, 0, 0]) {
      await quizDialog.locator(`.portal-quiz-option[data-option-index="${wrongIdx}"]`).click()
    }
    await expect(quizDialog.locator('.portal-quiz-status')).toContainText('SEUIL NON ATTEINT')
    const afterQ1Fail = await page.evaluate(() => window.__ARCHIVE_STORE__.getState().portalUnlocked)
    expect(afterQ1Fail).toBe(false)

    // Retente QCM 1 : 5/5 bonnes réponses (2028, 2035, 2039, 2042, 2044)
    await quizDialog.getByRole('button', { name: /RETENTER LE QCM/i }).click()
    for (const rightIdx of [0, 3, 1, 2, 1]) {
      await quizDialog.locator(`.portal-quiz-option[data-option-index="${rightIdx}"]`).click()
    }
    await expect(quizDialog.locator('.portal-quiz-status')).toContainText(
      'ACCÈS ACCORDÉ — PORTE NORD DÉVERROUILLÉE',
    )
    const afterQ1Pass = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return { portalUnlocked: s.portalUnlocked, quiz1Passed: s.quiz1Passed, quiz1BestScore: s.quiz1BestScore }
    })
    expect(afterQ1Pass).toEqual({ portalUnlocked: true, quiz1Passed: true, quiz1BestScore: 100 })
    await quizDialog.getByRole('button', { name: /RETOURNER AU MUSÉE/i }).click()
    await expect(quizDialog).toHaveCount(0)

    // 4b. EFFONDREMENT SALLE 2 -> TROU NOIR GARGANTUA -> VORTEX -> ARRIVÉE AU MUSÉE ANCIEN (2006)
    const collapseTriggered = await page.evaluate(() =>
      window.__ARCHIVE_STORE__.getState().triggerRoom2Collapse(),
    )
    expect(collapseTriggered).toBe(true)

    const blackholeOverlay = page.locator('.blackhole-overlay')
    await expect(blackholeOverlay).toBeVisible()
    await expect(blackholeOverlay).toHaveAttribute('data-phase', 'alert')

    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.setState({ collapseStartedAt: performance.now() - 3400 })
    })
    await expect(blackholeOverlay).toHaveAttribute('data-phase', 'blackhole', { timeout: 5_000 })
    const bhStats = await page.evaluate(() => window.__CAMERA_DEBUG__.getRenderStats())
    expect(bhStats.calls).toBeLessThan(96)

    // Skip rapide de fin de vortex via Échap -> atterrissage propre dans le Musée Ancien 2006
    await page.keyboard.press('Escape')
    await expect(blackholeOverlay).toHaveCount(0, { timeout: 5_000 })

    const postBlackhole = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return {
        eraMode: s.eraMode,
        quizStage: s.quizStage,
        collapsePhase: s.collapsePhase,
      }
    })
    expect(postBlackhole).toEqual({
      eraMode: '2006',
      quizStage: '2006',
      collapsePhase: 'idle',
    })
    await expect(page.locator('.hud-sector')).toContainText('MUSÉE ANCIEN · ÉPOQUE 2006')
    await expect(page.locator('.hud-quest-banner')).toContainText('QCM 2 [Q]')
    await expect(page.getByTestId('quest-tracker')).toContainText('CHAPITRE 2 — 2006')

    // Vérifie l'article 2006 en fenêtre Windows XP / Encarta 2006 + portrait pionnier sépia + « Le saviez-vous en 2006 ? »
    await page.evaluate(async () => {
      const { RETRO_EXHIBITS } = await import('/src/data/retroExhibitsData.js')
      window.__ARCHIVE_STORE__.getState().selectExhibit(RETRO_EXHIBITS[3])
    })
    const xpArticleDialog = page.locator('dialog.archive-dialog--xp2006[open]')
    await expect(xpArticleDialog).toBeVisible()
    await expect(xpArticleDialog).toHaveAttribute('data-article-theme', 'retro-xp-2006')
    await expect(xpArticleDialog).toContainText('Archive_2006.exe — Encyclopédie Numérique')
    await expect(xpArticleDialog).toContainText('C:\\Archives\\2006\\Internet\\Web20_Forums.htm')
    await expect(xpArticleDialog.getByTestId('pioneer-portrait')).toContainText('Tim Berners-Lee')
    await expect(xpArticleDialog.getByTestId('xp-did-you-know')).toContainText('Le saviez-vous en 2006 ?')
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'tests/screenshots/article-retro-2006.png' })
    await xpArticleDialog.locator('.archive-close-btn').click()
    await expect(xpArticleDialog).toHaveCount(0)

    // 4c. QCM 2 — MUSÉE ANCIEN (2006, 5 questions, >= 80 %) -> ÉCRAN FINAL « RETOUR EN 2026 SOULAGÉ »
    await page.keyboard.press('KeyQ')
    await expect(quizDialog).toBeVisible()
    await expect(quizDialog).toHaveAttribute('data-quiz-stage', '2006')
    await expect(quizDialog.locator('.archive-sheet__title')).toContainText('QCM 2 — Archives de 2006')

    // 5/5 bonnes réponses (CRT, Clapet T9, MP3/CD-R, Web 2.0, Clé USB 256 Mo)
    for (const rightIdx of [1, 2, 0, 3, 1]) {
      await quizDialog.locator(`.portal-quiz-option[data-option-index="${rightIdx}"]`).click()
    }
    await expect(quizDialog).toHaveCount(0)

    const reliefOverlay = page.getByTestId('relief-2026-overlay')
    await expect(reliefOverlay).toBeVisible({ timeout: 5_000 })
    await expect(reliefOverlay).toContainText('3 DÉCEMBRE 2026 — DE RETOUR CHEZ VOUS')
    await expect(reliefOverlay).toContainText("Vous ouvrez les yeux en 2026, sain et sauf.")
    const reliefState = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return {
        eraMode: s.eraMode,
        storyCompleted: s.storyCompleted,
        quiz1Passed: s.quiz1Passed,
        quiz2Passed: s.quiz2Passed,
      }
    })
    expect(reliefState).toEqual({
      eraMode: '2026',
      storyCompleted: true,
      quiz1Passed: true,
      quiz2Passed: true,
    })
    // Vérifie le bouton « TÉLÉCHARGER MON CERTIFICAT 2026 (.PNG) » et le téléchargement PNG
    const downloadPromise = page.waitForEvent('download')
    await page.getByTestId('btn-download-certificate').click()
    const certDownload = await downloadPromise
    expect(certDownload.suggestedFilename()).toBe('the-last-archive-certificat-2026.png')
    await expect(page.getByTestId('certificate-status')).toContainText('Certificat 2026 (.PNG) généré')
    await page.waitForTimeout(300)
    await page.screenshot({ path: 'tests/screenshots/ending-2026-relief.png' })

    // Clic sur « VISITER LES DEUX MUSÉES LIBREMENT (SANS QUÊTE) »
    await page.getByTestId('btn-ending-free-visit').click()
    await expect(reliefOverlay).toHaveCount(0)
    const afterFreeVisit = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return {
        gameMode: s.gameMode,
        portalUnlocked: s.portalUnlocked,
        eraMode: s.eraMode,
        calls: window.__CAMERA_DEBUG__.getRenderStats().calls,
      }
    })
    expect(afterFreeVisit.gameMode).toBe('free')
    expect(afterFreeVisit.portalUnlocked).toBe(true)
    expect(afterFreeVisit.eraMode).toBe('2046')
    expect(afterFreeVisit.calls).toBeLessThan(96)

    // 5. VÉRIFICATION CAMÉRA YXZ + MODULES (Forge, Guide IA, Index 8/6 archives) + 0 ERREUR CONSOLE/RÉSEAU
    const camCheck = await page.evaluate(() => {
      const dbg = window.__CAMERA_DEBUG__
      const initial = dbg.getState()
      for (let i = 0; i < 20; i += 1) dbg.applyLookDelta(0, -80)
      const afterUp = dbg.getState()
      for (let i = 0; i < 40; i += 1) dbg.applyLookDelta(0, 80)
      const afterDown = dbg.getState()
      dbg.applyLookDelta(420, -380)
      const afterSpike = dbg.getState()
      return { initial, afterUp, afterDown, afterSpike }
    })
    expect(camCheck.initial.order).toBe('YXZ')
    expect(camCheck.initial.fov).toBeCloseTo(60, 1)
    expect(camCheck.afterUp.pitch).toBeCloseTo(1.35, 4)
    expect(camCheck.afterDown.pitch).toBeCloseTo(-1.35, 4)
    expect(camCheck.afterSpike.yaw).toBe(camCheck.afterDown.yaw)

    // 5b. PACK POLISH FINAL AAA : Caméra clic-glissé (jury trackpad), Badge Éco-Tech [G], Konami Code (RIP TIAGO)
    await page.evaluate(() => {
      window.__CAMERA_DEBUG__.setDebugPose(0, 1.72, 13.8, 0, 0)
    })
    const beforeDrag = await page.evaluate(() => window.__CAMERA_DEBUG__.getState())
    await page.mouse.move(520, 360)
    await page.mouse.down({ button: 'left' })
    await page.mouse.move(610, 330, { steps: 6 })
    await page.mouse.up({ button: 'left' })
    const afterDrag = await page.evaluate(() => window.__CAMERA_DEBUG__.getState())
    expect(afterDrag.yaw).not.toBeCloseTo(beforeDrag.yaw, 2)
    expect(afterDrag.pitch).not.toBeCloseTo(beforeDrag.pitch, 2)
    // Vérifie que le drag n'a ouvert aucune modale par accident
    await expect(page.locator('dialog[open]')).toHaveCount(0)

    // Badge Technique & Éco-Conception [G] : caché par défaut, activable via KeyG et via l'Index [Tab]
    const techBadge = page.getByTestId('tech-eco-overlay')
    await expect(techBadge).toHaveCount(0)
    await page.keyboard.press('KeyG')
    await expect(techBadge).toBeVisible()
    await page.waitForTimeout(320)
    await expect(techBadge).toContainText('WEBGL DRAW CALLS :')
    await expect(techBadge).toContainText(/[1-9]\d?\s*\/\s*96/)
    await expect(techBadge).toContainText('FPS :')
    await expect(techBadge).toContainText('MODE : 100 % OFFLINE PWA · BUDGET 0 € · 0 ALLOC/FRAME')

    // Easter Egg Konami Code : jingle 8-bit Web Audio + toast doré non bloquant RIP TIAGO
    const konamiToast = page.getByTestId('konami-easter-egg-toast')
    await expect(konamiToast).toBeHidden()
    const konamiKeys = [
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
      'KeyB',
      'KeyA',
    ]
    for (const k of konamiKeys) {
      await page.keyboard.press(k)
    }
    await expect(konamiToast).toBeVisible({ timeout: 3_000 })
    await expect(konamiToast).toContainText("ARCHIVE SECRÈTE DÉBLOQUÉE — NUIT DE L'INFO 2026 · ÉQUIPE RIP TIAGO (LILLE)")
    await expect(konamiToast).toContainText('20 ans de code, 0 € de budget, < 96 draw calls. Merci au jury !')
    const polishStats = await page.evaluate(() => window.__CAMERA_DEBUG__.getRenderStats())
    expect(polishStats.calls).toBeLessThan(96)
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'tests/screenshots/polish-eco-konami.png' })

    // Ferme le toast doré & masque le badge [G] proprement
    await konamiToast.locator('.konami-toast__close').click()
    await expect(konamiToast).toBeHidden()
    await page.keyboard.press('KeyG')
    await expect(techBadge).toHaveCount(0)

    // Vérifie aussi le bouton discret de bascule du badge Éco-Tech dans ArchiveIndex [Tab]
    await page.keyboard.press('Tab')
    const indexDialog = page.locator('dialog.archive-index-dialog[open]')
    await expect(indexDialog).toBeVisible()
    await indexDialog.getByTestId('btn-toggle-tech-overlay').click()
    await expect(indexDialog.getByTestId('btn-toggle-tech-overlay')).toContainText('ON')
    await indexDialog.getByTestId('btn-toggle-tech-overlay').click()
    await indexDialog.locator('.archive-close-btn').click()
    await expect(indexDialog).toHaveCount(0)

    // Forge d'Avenir 2046 (touche F) : IA Frugale (0) + Médecine Cellulaire (4) -> Médecine Préventive de Poche
    await page.keyboard.press('KeyF')
    const forgeDialog = page.locator('dialog.forge-dialog[open]')
    await expect(forgeDialog).toBeVisible()
    await forgeDialog.locator('.forge-exhibit-btn').nth(0).click()
    await forgeDialog.locator('.forge-exhibit-btn').nth(4).click()
    await forgeDialog.locator('.forge-synth-btn').click()
    await expect(forgeDialog.locator('.forge-result__title')).toHaveText(
      'Médecine Préventive de Poche',
      { timeout: 3_000 },
    )
    await forgeDialog.locator('.archive-close-btn').last().click()
    await expect(forgeDialog).toHaveCount(0)

    // Guide IA Frugal FST-UN (touche I) : 4 langues (FR/EN/AR/Hassaniya), mode hors-ligne simulé, confiance %, hors-corpus 3 suggestions
    await page.keyboard.press('KeyI')
    const guideDialog = page.locator('dialog.frugal-dialog[open]')
    await expect(guideDialog).toBeVisible()
    await guideDialog.getByTestId('btn-simulate-offline').click()
    await expect(guideDialog.getByTestId('frugal-network-status')).toContainText('HORS-LIGNE ACTIF')
    await guideDialog.locator('.frugal-input').fill('Fusion Compacte')
    await guideDialog.locator('.frugal-input-form button[type="submit"]').click()
    await expect(guideDialog.locator('.frugal-thread')).toContainText('[ARC-2035-002]')
    await expect(guideDialog.locator('.frugal-thread')).toContainText('Confiance :')
    await guideDialog.locator('.frugal-input').fill('Recette de tarte aux pommes normande')
    await guideDialog.locator('.frugal-input-form button[type="submit"]').click()
    await expect(guideDialog.getByTestId('frugal-oos-suggestions')).toBeVisible()
    await guideDialog.getByTestId('btn-frugal-lang-has').click()
    await expect(guideDialog.locator('.archive-sheet')).toHaveAttribute('dir', 'rtl')
    await expect(guideDialog.locator('.frugal-thread')).toContainText('مرحبا بيك في الأرشيف الأخير')
    await page.screenshot({ path: 'tests/screenshots/fst-frugal-hassaniya.png' })
    await guideDialog.locator('.archive-close-btn').click()
    await expect(guideDialog).toHaveCount(0)

    // Consultation d'une pièce rétro 2006 (CRT & PC Beige) puis d'une pièce 2046
    await page.evaluate(async () => {
      const { RETRO_EXHIBITS } = await import('/src/data/retroExhibitsData.js')
      window.__ARCHIVE_STORE__.getState().selectExhibit(RETRO_EXHIBITS[0])
    })
    const archiveDialog = page.locator(
      'dialog.archive-dialog[open]:not(.archive-index-dialog):not(.epilogue-dialog):not(.frugal-dialog):not(.iot-dialog):not(.casino-dialog):not(.dedale-dialog):not(.forge-dialog):not(.mode-select-dialog):not(.portal-quiz-dialog):not(.tutorial-dialog)',
    )
    await expect(archiveDialog).toBeVisible()
    await expect(archiveDialog.locator('.archive-sheet__title')).toHaveText(
      'Écran Cathodique CRT & PC Beige',
    )
    await archiveDialog.locator('.archive-close-btn').click()
    await expect(archiveDialog).toHaveCount(0)

    // 6. Zéro erreur console et zéro erreur réseau (404/500)
    expect(consoleErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })
})
