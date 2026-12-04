import { expect, test } from '@playwright/test'

test.describe('THE LAST ARCHIVE — Parcours critique + Défis FST, myDiL & CGI', () => {
  test('intro, cinématique 5s, caméra YXZ, Guide IA, IoT Chrono-Pulse, Chrono-Bluff 3 cartes, 404 et épilogue', async ({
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

    // 1. Chargement et présence du canvas WebGL Three.js principal
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const canvas = page.locator('#museum-canvas-container canvas').first()
    await expect(canvas).toBeVisible({ timeout: 15_000 })

    // 2. Écran d'accueil -> Intro 3D temps réel Chambre 2046 (24 s, 5 temps) -> Captures + 20 MP3 + skip Espace
    await expect(page.locator('#intro-title')).toHaveText('THE LAST ARCHIVE')
    await page.locator('.intro-enter-btn').click()

    await expect(page.locator('.cinema-intro')).toBeVisible()
    await expect(page.locator('.cinema-canvas')).toBeVisible()
    await expect(page.locator('.cinema-timeline__tick')).toHaveCount(5)
    await expect(page.locator('.cinematic-act-code')).toHaveText('TEMPS I / V')
    await expect(page.locator('.cinematic-act-title')).toHaveText('LILLE, 3 DÉCEMBRE 2026 — 02H14')

    // Temps 2 (t = 7.4 s) : Réveil 2046, lampe en lévitation, Smart Glass, trafic volant & écran holo bureau
    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.setState({ cinematicStartedAt: performance.now() - 7400 })
    })
    await expect(page.locator('.cinematic-act-code')).toHaveText('TEMPS II / V')
    await page.waitForTimeout(420)
    await page.screenshot({ path: 'tests/screenshots/bedroom-intro-2046.png' })

    // Temps 3 (t = 13.6 s) : Devant la baie Smart Glass (navettes volantes) + zoom choc sur 03 DÉC. 2046
    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.setState({ cinematicStartedAt: performance.now() - 13600 })
    })
    await expect(page.locator('.cinematic-act-code')).toHaveText('TEMPS III / V')
    await expect(page.locator('.cinematic-bar__subtitle')).toContainText('2046... Vingt ans ont disparu en une nuit.')
    await page.waitForTimeout(420)
    await page.screenshot({ path: 'tests/screenshots/bedroom-shock-2046.png' })
    const bedroomStats = await page.evaluate(() => window.__CAMERA_DEBUG__.getRenderStats())
    expect(bedroomStats.calls).toBeLessThan(96)

    // Temps 5 (t = 22.0 s) : Réveil dans THE LAST ARCHIVE Salle 1 (paupières + flou + Chrono-Scanner)
    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.setState({ cinematicStartedAt: performance.now() - 22000 })
    })
    await expect(page.locator('.cinematic-act-code')).toHaveText('TEMPS V / V')
    await expect(page.locator('.cinema-intro--wakeup')).toBeVisible()
    await expect(page.locator('.cinematic-bar__subtitle')).toContainText(
      '2046 — Vous vous réveillez dans la Salle 1 de The Last Archive',
    )
    await page.waitForTimeout(420)
    await page.screenshot({ path: 'tests/screenshots/cinema-act6-awakening.png' })

    // Skip instantané par Espace (démontage complet de BedroomIntro3D)
    await page.keyboard.press('Space')
    await expect(page.locator('.cinema-intro')).toHaveCount(0)
    await expect(page.locator('.cinematic-act-code')).toHaveCount(0)
    const introSkipped = await page.evaluate(() => window.__ARCHIVE_STORE__.getState().introDone)
    expect(introSkipped).toBe(true)

    // Vérifie que les 20 pistes audio MP3 (dont city-2046-ambience, faint-thud et les 3 voice-*.mp3) répondent en 200 OK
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

    // 3. Vérification du correctif caméra + vue corps 3D Full-Body FPS en baissant les yeux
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
    expect(camCheck.afterSpike.pitch).toBe(camCheck.afterDown.pitch)

    // Capture en regardant vers le bas (-1.35 rad) pour valider le corps 3D complet + < 98 draw calls
    await page.waitForTimeout(750)
    await page.screenshot({ path: 'tests/screenshots/fullbody-fps-lookdown.png' })

    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.getState().requestRecenter()
    })
    await expect
      .poll(() => page.evaluate(() => window.__CAMERA_DEBUG__.getState().pos[2]), {
        timeout: 5_000,
      })
      .toBeGreaterThan(7.5)

    // Avance librement SANS Pointer Lock (ZQSD actif dès introDone === true) + capture 2046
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
    await page.waitForTimeout(200)
    await page.screenshot({ path: 'tests/screenshots/luminous-museum-fps.png' })
    const renderStats = await page.evaluate(() => window.__CAMERA_DEBUG__.getRenderStats())
    expect(renderStats.calls).toBeLessThan(96)

    // 3b. MÉCANIQUE SIGNATURE : CHRONO-SHIFT 2046 <-> 2026 en temps réel (touche X)
    await expect(page.locator('.hud-sector')).toContainText('ÉPOQUE 2046')
    await page.keyboard.press('KeyX')
    await expect(page.locator('.hud-sector')).toContainText('ÉPOQUE 2026')
    await page.waitForTimeout(850)
    await page.screenshot({ path: 'tests/screenshots/chrono-shift-2026.png' })
    await page.keyboard.press('KeyX')
    await expect(page.locator('.hud-sector')).toContainText('ÉPOQUE 2046')
    await page.waitForTimeout(450)

    // 3c. SYSTÈME 2 MODES DE JEU (ModeSelectOverlay) + QCM PORTE NORD 80 % MINIMUM (touche Q)
    await expect(page.locator('.hud-quest-banner')).toContainText('OBJECTIF : EXPLOREZ LES ARCHIVES DE 2046')
    await page.getByRole('button', { name: /Choisir le mode de jeu/i }).click()
    const modeDialog = page.locator('dialog.mode-select-dialog[open]')
    await expect(modeDialog).toBeVisible()
    await page.screenshot({ path: 'tests/screenshots/mode-select.png' })

    // Bascule en Mode Visite Libre -> vérifie portalUnlocked === true
    await modeDialog.locator('.mode-card--free').click()
    await expect(modeDialog).toHaveCount(0)
    const freeState = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return { gameMode: s.gameMode, portalUnlocked: s.portalUnlocked }
    })
    expect(freeState).toEqual({ gameMode: 'free', portalUnlocked: true })
    await expect(page.locator('.hud-quest-banner')).toContainText('VISITE LIBRE — SALLE 1 & SALLE 2 OUVERTES')

    // Retour en Mode Histoire -> portalUnlocked redevient false tant que QCM non validé
    await page.getByRole('button', { name: /Choisir le mode de jeu/i }).click()
    await expect(modeDialog).toBeVisible()
    await modeDialog.locator('.mode-card--story').click()
    await expect(modeDialog).toHaveCount(0)
    const storyLockedState = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return { gameMode: s.gameMode, portalUnlocked: s.portalUnlocked, eraMode: s.eraMode }
    })
    expect(storyLockedState).toEqual({ gameMode: 'story', portalUnlocked: false, eraMode: '2046' })

    // Ouverture du QCM via KeyQ -> test d'échec (< 80 % : 1/5 = 20 %) -> porte reste verrouillée
    await page.keyboard.press('KeyQ')
    const quizDialog = page.locator('dialog.portal-quiz-dialog[open]')
    await expect(quizDialog).toBeVisible()
    await expect(quizDialog.locator('.portal-quiz-threshold')).toContainText('80 %')
    for (const wrongIdx of [0, 0, 1, 0, 0]) {
      await quizDialog.locator(`.portal-quiz-option[data-option-index="${wrongIdx}"]`).click()
    }
    await expect(quizDialog.locator('.portal-quiz-status')).toContainText('SEUIL NON ATTEINT')
    const afterFail = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return { portalUnlocked: s.portalUnlocked, quizPassed: s.quizPassed }
    })
    expect(afterFail).toEqual({ portalUnlocked: false, quizPassed: false })

    // Retenter le QCM -> réussite >= 80 % (5/5 = 100 %) -> ACCÈS ACCORDÉ + portalUnlocked === true
    await quizDialog.getByRole('button', { name: /RETENTER LE QCM/i }).click()
    for (const rightIdx of [1, 2, 0, 3, 1]) {
      await quizDialog.locator(`.portal-quiz-option[data-option-index="${rightIdx}"]`).click()
    }
    await expect(quizDialog.locator('.portal-quiz-status')).toContainText(
      'ACCÈS ACCORDÉ — PORTE NORD DÉVERROUILLÉE',
    )
    await page.screenshot({ path: 'tests/screenshots/portal-quiz-modal.png' })
    const afterPass = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      return { portalUnlocked: s.portalUnlocked, quizPassed: s.quizPassed, quizBestScore: s.quizBestScore }
    })
    expect(afterPass).toEqual({ portalUnlocked: true, quizPassed: true, quizBestScore: 100 })
    await quizDialog.getByRole('button', { name: /RETOURNER AU MUSÉE/i }).click()
    await expect(quizDialog).toHaveCount(0)
    await expect(page.locator('.hud-quest-banner')).toContainText(
      'PORTE NORD DÉVERROUILLÉE — FRANCHISSEZ LE PORTAIL NORD',
    )

    // 3d. SÉQUENCE CATASTROPHE SALLE 2 : EFFONDREMENT -> TROU NOIR -> VORTEX -> RESPAWN EN 2026
    const collapseTriggered = await page.evaluate(() =>
      window.__ARCHIVE_STORE__.getState().triggerRoom2Collapse(),
    )
    expect(collapseTriggered).toBe(true)

    const blackholeOverlay = page.locator('.blackhole-overlay')
    await expect(blackholeOverlay).toBeVisible()
    await expect(blackholeOverlay).toHaveAttribute('data-phase', 'alert')
    await expect(blackholeOverlay).toContainText('ALERTE CRITIQUE — EFFONDREMENT TEMPOREL DE LA SALLE 2')

    // Phase Trou Noir 3D en Salle 2 (aspiration + 56 débris + Gargantua shader + budget < 96 draw calls)
    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.setState({
        collapseStartedAt: performance.now() - 3350,
      })
    })
    await expect(blackholeOverlay).toHaveAttribute('data-phase', 'blackhole', { timeout: 5_000 })
    await expect(blackholeOverlay).toContainText('RUPTURE GRAVITATIONNELLE — FUITE IMPOSSIBLE')
    await page.evaluate(() => {
      // Cale précisément à mi-phase blackhole (4,6 s) pour une capture représentative sous SwiftShader
      window.__ARCHIVE_STORE__.setState({
        collapseStartedAt: performance.now() - 4600,
      })
    })
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'tests/screenshots/room2-blackhole.png' })
    const bhStats = await page.evaluate(() => window.__CAMERA_DEBUG__.getRenderStats())
    expect(bhStats.calls).toBeLessThan(96)

    // Phase Vortex 2D (plongée singularité 2046 -> 2026)
    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.setState({
        collapseStartedAt: performance.now() - 7800,
      })
    })
    await expect(blackholeOverlay).toHaveAttribute('data-phase', 'vortex', { timeout: 5_000 })
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'tests/screenshots/blackhole-vortex-2026.png' })

    // Phase Respawn 2026 -> fin automatique -> retour Galerie en ÉPOQUE 2026 + storyCompleted === true
    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.setState({
        collapseStartedAt: performance.now() - 10400,
      })
    })
    await expect(blackholeOverlay).toHaveAttribute('data-phase', 'respawn', { timeout: 5_000 })
    await expect(blackholeOverlay).toHaveCount(0, { timeout: 8_000 })

    const postRespawn = await page.evaluate(() => {
      const s = window.__ARCHIVE_STORE__.getState()
      const cam = window.__CAMERA_DEBUG__.getState()
      return {
        eraMode: s.eraMode,
        storyCompleted: s.storyCompleted,
        portalUnlocked: s.portalUnlocked,
        collapsePhase: s.collapsePhase,
        posZ: cam.pos[2],
      }
    })
    expect(postRespawn.eraMode).toBe('2026')
    expect(postRespawn.storyCompleted).toBe(true)
    expect(postRespawn.portalUnlocked).toBe(true)
    expect(postRespawn.collapsePhase).toBe('idle')
    expect(postRespawn.posZ).toBeGreaterThan(6.0)
    await expect(page.locator('.hud-sector')).toContainText('ÉPOQUE 2026')
    await expect(page.locator('.hud-quest-banner')).toContainText('RETOUR EN 2026 — PARADOXE SURVÉCU')
    await page.waitForTimeout(450)
    await page.screenshot({ path: 'tests/screenshots/respawn-2026.png' })

    // Vérifie la réactivité immédiate des contrôles après Respawn 2026 + Chrono-Shift [X]
    const zAfterRespawn = await page.evaluate(() => window.__CAMERA_DEBUG__.getState().pos[2])
    await page.keyboard.down('KeyW')
    try {
      await expect
        .poll(() => page.evaluate(() => window.__CAMERA_DEBUG__.getState().pos[2]), {
          timeout: 6_000,
        })
        .toBeLessThan(zAfterRespawn - 0.12)
    } finally {
      await page.keyboard.up('KeyW')
    }
    await page.keyboard.press('KeyX')
    await expect(page.locator('.hud-sector')).toContainText('ÉPOQUE 2046')

    // 4. DÉFI CGI — CHRONO-BLUFF 2046 (touche C) : manche complète de 3 cartes + Roue du Destin
    await page.keyboard.press('KeyC')
    const casinoDialog = page.locator('dialog.casino-dialog[open]')
    await expect(casinoDialog).toBeVisible()
    await expect(casinoDialog.locator('.archive-sheet__title')).toHaveText('CHRONO-BLUFF 2046')
    await expect(casinoDialog.locator('.casino-card')).toHaveCount(3)
    await expect(casinoDialog.locator('.casino-ai-hint')).toContainText('Indice IA :')

    // Jouer les 3 cartes de la manche
    for (let i = 0; i < 3; i += 1) {
      await casinoDialog.locator('.casino-card').nth(i).click()
      await casinoDialog.locator('.casino-bet-btn').first().click()
      await casinoDialog.locator('.casino-verdict-btn--truth').click()
      await expect(casinoDialog.locator('.casino-reveal-box')).toBeVisible()
    }
    await expect(casinoDialog.locator('.casino-card--flipped')).toHaveCount(3)
    await expect(casinoDialog.getByRole('button', { name: /Nouvelle donne/i })).toBeVisible()

    // Tester la Roue du Destin (Mode Aléatoire)
    await casinoDialog.getByRole('button', { name: /Roue du Destin/i }).click()
    await expect(casinoDialog.locator('.casino-wheel-svg')).toBeVisible()
    await page.waitForTimeout(1650)
    await expect(casinoDialog.getByRole('button', { name: /Me guider vers cette archive/i })).toBeVisible()
    await page.screenshot({ path: 'tests/screenshots/chrono-bluff.png' })
    await casinoDialog.locator('.archive-close-btn').last().click()
    await expect(casinoDialog).toHaveCount(0)

    // 5. DÉFI FST NOUAKCHOTT — Guide IA Frugal + Dialogue Vocal Bidirectionnel (touche V)
    await expect(page.getByRole('button', { name: /Parler à l'Archive/i })).toBeVisible()
    await page.keyboard.press('KeyV')
    const guideDialog = page.locator('dialog.frugal-dialog[open]')
    await expect(guideDialog).toBeVisible()
    await expect(guideDialog.locator('.frugal-telemetry')).toContainText('OFFLINE READY')
    await expect(guideDialog.locator('.frugal-voice-bar')).toBeVisible()
    await expect(guideDialog.locator('.frugal-wave-canvas')).toBeVisible()
    await expect(guideDialog.locator('.frugal-mic-btn')).toBeVisible()

    // Vérifie le toggle optionnel VOIX OS : OFF (par défaut) -> ON -> OFF
    const voiceToggle = guideDialog.locator('.frugal-voice-toggle')
    await expect(voiceToggle).toContainText('VOIX OS : OFF')
    await expect(voiceToggle).toHaveAttribute('aria-pressed', 'false')
    await voiceToggle.click()
    await expect(voiceToggle).toContainText('VOIX OS : ON')
    await expect(voiceToggle).toHaveAttribute('aria-pressed', 'true')
    await voiceToggle.click()
    await expect(voiceToggle).toContainText('VOIX OS : OFF')

    await guideDialog.locator('.frugal-input').fill('CRISPR-Cas9')
    await guideDialog.locator('.frugal-input-form button[type="submit"]').click()
    await expect(guideDialog.locator('.frugal-thread')).toContainText('[ARC-2012-001]')
    await page.waitForTimeout(220)
    await page.screenshot({ path: 'tests/screenshots/frugal-voice-dialogue.png' })

    await guideDialog.getByRole('button', { name: 'AR', exact: true }).click()
    await expect(guideDialog.locator('.archive-sheet')).toHaveAttribute('dir', 'rtl')
    await guideDialog.locator('.archive-close-btn').click()
    await expect(guideDialog).toHaveCount(0)

    // 6. DÉFI myDiL LILLE — Jumeau Numérique IoT CHRONO-PULSE 2046 (touche T)
    await page.keyboard.press('KeyT')
    const iotDialog = page.locator('dialog.iot-dialog[open]')
    await expect(iotDialog).toBeVisible()
    await expect(iotDialog.locator('.archive-sheet__title')).toHaveText('CHRONO-PULSE 2046')
    await iotDialog.locator('.archive-close-btn').click()
    await expect(iotDialog).toHaveCount(0)

    // 6b. DÉFI LASERGAME-EVOLUTION — DÉDALE TEMPOREL (touche L) : lancement, tir laser & tri classement
    await page.keyboard.press('KeyL')
    const dedaleDialog = page.locator('dialog.dedale-dialog[open]')
    await expect(dedaleDialog).toBeVisible()
    await expect(dedaleDialog.locator('.archive-sheet__title')).toHaveText('DÉDALE TEMPOREL')
    await expect(dedaleDialog.locator('#dedale-pseudo')).toHaveValue('RIP Tiago')
    await dedaleDialog.locator('.dedale-canvas-overlay button').click()
    await expect(dedaleDialog.locator('.dedale-canvas-overlay')).toHaveCount(0)

    // Déplacement droite + tir laser via Espace -> compteur TIRS >= 1
    await page.keyboard.down('KeyD')
    await page.waitForTimeout(250)
    await page.keyboard.up('KeyD')
    await page.keyboard.press('Space')
    await expect(dedaleDialog.locator('.dedale-hud-strip')).toContainText('TIRS : 1')

    // Tri du classement multi-critères (Temps) + capture
    await dedaleDialog.getByRole('button', { name: 'Temps', exact: true }).click()
    await page.screenshot({ path: 'tests/screenshots/dedale-lasergame.png' })
    await dedaleDialog.locator('.archive-sheet__footer .archive-close-btn').click()
    await expect(dedaleDialog).toHaveCount(0)

    // 6c. MÉCANIQUE SIGNATURE : FORGE D'AVENIR 2046 (touche F) — synthèse combinatoire + envoi au Guide IA
    await page.keyboard.press('KeyF')
    const forgeDialog = page.locator('dialog.forge-dialog[open]')
    await expect(forgeDialog).toBeVisible()
    await expect(forgeDialog.locator('.archive-sheet__title')).toHaveText("FORGE D'AVENIR 2046")
    await forgeDialog.locator('.forge-exhibit-btn').nth(0).click() // CRISPR-Cas9
    await forgeDialog.locator('.forge-exhibit-btn').nth(2).click() // IA Frugale & Open-Source
    await forgeDialog.locator('.forge-synth-btn').click()

    await expect(forgeDialog.locator('.forge-result__title')).toHaveText(
      'Médecine Préventive de Poche',
      { timeout: 3_000 },
    )
    await expect(forgeDialog.locator('.forge-result__code')).toHaveText('[SYN-2046-02]')
    await expect(forgeDialog.locator('.forge-counter')).toContainText('1 / 10')
    await page.screenshot({ path: 'tests/screenshots/future-forge-2046.png' })

    // Envoi direct vers le Guide IA hors ligne
    await forgeDialog.locator('.forge-guide-btn').click()
    await expect(forgeDialog).toHaveCount(0)
    await expect(guideDialog).toBeVisible()
    await expect(guideDialog.locator('.frugal-thread')).toContainText('[SYN-2046-02]')
    await guideDialog.locator('.archive-close-btn').click()
    await expect(guideDialog).toHaveCount(0)

    // 7. Index -> Contrôles de session Jury + Rejeu intro 3D + Démo Trou Noir + Finale 2006 + Hyper-Saut + 404
    await page.keyboard.press('Tab')
    const indexDialog = page.locator('dialog.archive-index-dialog[open]')
    await expect(indexDialog).toBeVisible()
    const btnReplayIntro = indexDialog.getByTestId('btn-demo-replay-intro')
    const btnModeSelect = indexDialog.getByTestId('btn-demo-mode-select')
    const btnDemoBlackhole = indexDialog.getByTestId('btn-demo-blackhole')
    const btnDemoEnding2006 = indexDialog.getByTestId('btn-demo-ending-2006')
    await expect(btnReplayIntro).toBeVisible()
    await expect(btnModeSelect).toBeVisible()
    await expect(btnDemoBlackhole).toBeVisible()
    await expect(btnDemoEnding2006).toBeVisible()
    await page.screenshot({ path: 'tests/screenshots/archive-index-demo-controls.png' })

    // Rejouer l'intro 3D depuis l'Index -> .intro-overlay réapparaît -> Space skip immédiat
    await btnReplayIntro.click()
    await expect(page.locator('.intro-overlay')).toBeVisible()
    await expect(page.locator('.cinematic-act-code')).toHaveText('TEMPS I / V')
    await page.keyboard.press('Space')
    await expect(page.locator('.intro-overlay')).toHaveCount(0)
    const resumedAfterReplay = await page.evaluate(() => ({
      introDone: window.__ARCHIVE_STORE__.getState().introDone,
      calls: window.__CAMERA_DEBUG__.getRenderStats().calls,
    }))
    expect(resumedAfterReplay.introDone).toBe(true)
    expect(resumedAfterReplay.calls).toBeLessThan(96)

    // Démo Trou Noir forcée (même après storyCompleted) -> placement Salle 2 [-17.5] -> Échap skip
    await page.keyboard.press('Tab')
    await expect(indexDialog).toBeVisible()
    await btnDemoBlackhole.click()
    await expect(page.locator('.blackhole-overlay')).toBeVisible({ timeout: 4_000 })
    const demoBhPos = await page.evaluate(() => window.__CAMERA_DEBUG__.getState().pos[2])
    expect(demoBhPos).toBeLessThan(-15.0)
    await page.keyboard.press('Escape')
    await expect(page.locator('.blackhole-overlay')).toHaveCount(0, { timeout: 4_000 })

    // Finale narrative : Retour en 2006 (-20 ans) depuis Tab -> rembobinage -> écran CRT 2006 -> retour musée
    await page.keyboard.press('Tab')
    await expect(indexDialog).toBeVisible()
    await btnDemoEnding2006.click()
    const endingOverlay = page.locator('.ending-2006-overlay')
    await expect(endingOverlay).toBeVisible({ timeout: 4_000 })
    await page.keyboard.press('Space')
    await expect(endingOverlay).toHaveAttribute('data-stage', 'crt-2006', { timeout: 4_000 })
    await expect(endingOverlay).toContainText('3 DÉCEMBRE 2006 — LÀ OÙ TOUT A COMMENCÉ')
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'tests/screenshots/ending-2006.png' })
    await endingOverlay.getByTestId('btn-ending-continue').click()
    await expect(endingOverlay).toHaveCount(0, { timeout: 4_000 })
    const postEndingStats = await page.evaluate(() => window.__CAMERA_DEBUG__.getRenderStats())
    expect(postEndingStats.calls).toBeLessThan(96)

    // Rouvre l'Index et déclenche un Hyper-Saut Temporel vers l'Archive 2 (Vaccins à ARNm)
    await page.keyboard.press('Tab')
    await expect(indexDialog).toBeVisible()
    await indexDialog.locator('.index-warp-btn').nth(1).click()
    const teleportOverlay = page.locator('.teleport-overlay')
    await expect(teleportOverlay).toBeVisible({ timeout: 2_000 })
    await expect(teleportOverlay).toContainText('SAUT TEMPOREL — DESTINATION :')
    await page.waitForTimeout(380)
    await page.screenshot({ path: 'tests/screenshots/hyper-jump-teleport.png' })
    await expect(teleportOverlay).toHaveCount(0, { timeout: 5_000 })

    // Vérifie que la caméra s'est déplacée, que le FOV est revenu à 60° et que les contrôles répondent
    const postWarp = await page.evaluate(() => window.__CAMERA_DEBUG__.getState())
    expect(postWarp.fov).toBeCloseTo(60, 1)
    expect(postWarp.pos[2]).toBeLessThan(2)

    await page.keyboard.press('Tab')
    await expect(indexDialog).toBeVisible()
    await indexDialog.getByRole('button', { name: /Salle 404/i }).click()
    const notFound = page.locator('.notfound-overlay')
    await expect(notFound).toBeVisible()
    await expect(notFound).toContainText("ERREUR 404 — LES JEUX SONT FAITS, CETTE ARCHIVE N'EXISTE PAS")
    await page.screenshot({ path: 'tests/screenshots/easter-egg-404.png' })
    await notFound.getByRole('button', { name: /RETOUR AU MUSÉE/i }).click()
    await expect(notFound).toHaveCount(0)

    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.getState().requestRecenter()
    })
    await expect
      .poll(() => page.evaluate(() => window.__CAMERA_DEBUG__.getState().pos[2]), {
        timeout: 5_000,
      })
      .toBeGreaterThan(7.5)

    // 8. Consultation centrale [2012] CRISPR-Cas9 + complétion 5/5 + Épilogue RIP Tiago
    const memoryLabel = page.locator('.hud-memory__label')
    const archiveDialog = page.locator(
      'dialog.archive-dialog[open]:not(.archive-index-dialog):not(.epilogue-dialog):not(.frugal-dialog):not(.iot-dialog):not(.casino-dialog):not(.dedale-dialog):not(.forge-dialog):not(.mode-select-dialog):not(.portal-quiz-dialog)',
    )
    await expect(async () => {
      await page.keyboard.press('KeyE')
      await expect(archiveDialog).toBeVisible({ timeout: 600 })
    }).toPass({ timeout: 15_000 })
    await expect(archiveDialog.locator('.archive-sheet__title')).toHaveText('CRISPR-Cas9')
    await expect(archiveDialog.locator('.archive-sheet__body')).toContainText("L'INVENTION")
    await expect(archiveDialog.locator('.archive-sheet__body')).toContainText("L'IMPACT HUMAIN")
    await expect(archiveDialog.locator('.archive-timeline__item')).toHaveCount(3)

    // Vérifie le lecteur holographique 60 FPS intégré (canvas 16:9, Play/Pause, scrub 18s, Voix-Off)
    const holoPlayer = archiveDialog.locator('.holo-player')
    await expect(holoPlayer).toBeVisible()
    await expect(holoPlayer.locator('.holo-player__canvas')).toBeVisible()
    const playBtn = holoPlayer.locator('.holo-player__btn').first()
    await expect(playBtn).toHaveAttribute('data-playing', 'true')
    await expect(playBtn).toContainText('PAUSE')
    await playBtn.click()
    await expect(playBtn).toHaveAttribute('data-playing', 'false')
    await expect(playBtn).toContainText('LIRE')

    // Scrub interactif à 9.5 s (instant coupure/réparation Cas9) + vérif chrono + voix-off gracieuse
    await holoPlayer.locator('.holo-player__scrubber').fill('9.5')
    await expect(holoPlayer.locator('.holo-player__timecode')).toHaveText('00:09 / 00:18')
    await holoPlayer.locator('.holo-player__btn--voice').click()
    await page.screenshot({ path: 'tests/screenshots/holo-player-crispr.png' })

    await playBtn.click()
    await expect(playBtn).toHaveAttribute('data-playing', 'true')

    await archiveDialog.locator('.archive-close-btn').click()
    await expect(memoryLabel).toHaveText('STABILITÉ MÉMORIELLE : 36 %')

    // Vérification visuelle secondaire + enchaînement "ARCHIVE SUIVANTE ->"
    await page.evaluate(async () => {
      const { EXHIBITS } = await import('/src/data/exhibitData.js')
      window.__ARCHIVE_STORE__.getState().selectExhibit(EXHIBITS[2])
    })
    await expect(archiveDialog).toBeVisible()
    await expect(archiveDialog.locator('.archive-sheet__title')).toHaveText('IA Frugale & Open-Source')
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'tests/screenshots/holo-player-frugal-ai.png' })

    await archiveDialog.locator('.archive-next-btn').click()
    await expect(archiveDialog.locator('.archive-sheet__title')).toHaveText(
      'Fusion Compacte & Stockage Solide',
    )
    await expect(archiveDialog.locator('.archive-timeline__item')).toHaveCount(3)
    await archiveDialog.locator('.archive-close-btn').click()

    await page.evaluate(async () => {
      const { EXHIBITS } = await import('/src/data/exhibitData.js')
      const store = window.__ARCHIVE_STORE__
      for (const exhibit of EXHIBITS) {
        store.getState().selectExhibit(exhibit)
        store.getState().clearSelectedExhibit()
      }
      store.getState().openEpilogue()
    })
    const epilogueDialog = page.locator('dialog.epilogue-dialog[open]')
    await expect(epilogueDialog).toBeVisible()
    await expect(epilogueDialog).toContainText('RIP Tiago')
    await epilogueDialog.getByRole('button', { name: /Recommencer la visite/i }).click()
    await expect(memoryLabel).toHaveText('STABILITÉ MÉMORIELLE : 20 %')

    // 9. Zéro erreur console et zéro erreur réseau (404/500)
    expect(consoleErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })
})
