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
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'tests/screenshots/landing-screen.png' })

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

    // Capture du Musée du Futur 2046 (8 œuvres + 10 visiteurs 3D) + vérification < 96 draw calls
    await page.screenshot({ path: 'tests/screenshots/museum-2046-visitors.png' })
    const future2046Check = await page.evaluate(() => ({
      stats: window.__CAMERA_DEBUG__.getRenderStats(),
      metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
    }))
    expect(future2046Check.stats.calls).toBeLessThan(96)
    expect(future2046Check.metrics.hasVisitors).toBe(true)
    expect(future2046Check.metrics.visitorMeshCount).toBe(3)
    expect(future2046Check.metrics.sciFiConesVisible).toBe(true)

    // Vérification du Tutoriel complet [H]
    await page.keyboard.press('KeyH')
    const tutorialDialog = page.locator('dialog.tutorial-dialog[open]')
    await expect(tutorialDialog).toBeVisible()
    await page.screenshot({ path: 'tests/screenshots/tutorial-modal.png' })
    await page.getByTestId('btn-close-tutorial').click()
    await expect(tutorialDialog).toHaveCount(0)

    // 3. BASCULE INSTANTANÉE VERS LE MUSÉE ANCIEN 2006 (touche X) : 0 sci-fi, vitrines rétro, < 96 draw calls
    await page.keyboard.press('KeyX')
    await expect(page.locator('.hud-layer')).toHaveAttribute('data-era-mode', '2006')
    await expect(page.locator('.hud-sector')).toContainText('MUSÉE ANCIEN · ÉPOQUE 2006')
    await expect(page.locator('.hud-layer--retro2006')).toBeVisible()
    await page.waitForTimeout(650)

    await page.screenshot({ path: 'tests/screenshots/museum-2006-retro.png' })
    const retro2006Check = await page.evaluate(() => ({
      stats: window.__CAMERA_DEBUG__.getRenderStats(),
      metrics: window.__CAMERA_DEBUG__.getSceneMetrics(),
    }))
    expect(retro2006Check.stats.calls).toBeLessThan(96)
    expect(retro2006Check.metrics.hasVisitors).toBe(true)
    expect(retro2006Check.metrics.hasRetroExhibits).toBe(true)
    expect(retro2006Check.metrics.sciFiConesVisible).toBe(false)
    expect(retro2006Check.metrics.sciFiRingsVisible).toBe(false)

    // Retour instantané en 2046 via [X]
    await page.keyboard.press('KeyX')
    await expect(page.locator('.hud-sector')).toContainText('MUSÉE DU FUTUR · ÉPOQUE 2046')

    // 4. PARCOURS MODE HISTOIRE COMPLET : Landing -> btn-start-story -> Intro 3D -> Skip -> QCM 1 (2046) -> Trou Noir -> 2006 -> QCM 2 (2006) -> Retour 2026
    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.getState().returnToLanding()
    })
    await expect(landing).toBeVisible()
    await page.getByTestId('btn-start-story').click()

    await expect(page.locator('.cinema-intro')).toBeVisible()
    await expect(page.locator('.cinematic-act-code')).toHaveText('TEMPS I / V')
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
    await page.waitForTimeout(350)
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

    // Guide IA Frugal (touche I) : question sur la Fusion Compacte 2035
    await page.keyboard.press('KeyI')
    const guideDialog = page.locator('dialog.frugal-dialog[open]')
    await expect(guideDialog).toBeVisible()
    await guideDialog.locator('.frugal-input').fill('Fusion Compacte')
    await guideDialog.locator('.frugal-input-form button[type="submit"]').click()
    await expect(guideDialog.locator('.frugal-thread')).toContainText('[ARC-2035-002]')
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
