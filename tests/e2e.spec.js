import { expect, test } from '@playwright/test'

test.describe('THE LAST ARCHIVE — Parcours critique E2E', () => {
  test('chargement, intro, consultation, index, épilogue et réinitialisation avec 0 erreur', async ({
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
    await page.goto('/', { waitUntil: 'networkidle' })
    const canvas = page.locator('#museum-canvas-container canvas').first()
    await expect(canvas).toBeVisible()

    // 2. Écran d'accueil sobre -> Entrée dans l'archive
    await expect(page.locator('#intro-title')).toHaveText('THE LAST ARCHIVE')
    await page.locator('.intro-enter-btn').click()
    await expect(page.locator('.intro-overlay')).toHaveCount(0)

    // Vérifier HUD initial et contrôle audio M
    const progressLabel = page.locator('.hud-progress__label')
    await expect(progressLabel).toHaveText('ARCHIVES CONSULTÉES : 0 / 5')

    const audioBtn = page.locator('.hud-audio-btn')
    await expect(audioBtn).toContainText('SON : ON [M]')
    await page.keyboard.press('KeyM')
    await expect(audioBtn).toContainText('SON : OFF [M]')
    await page.keyboard.press('KeyM')
    await expect(audioBtn).toContainText('SON : ON [M]')

    // 3. Consultation de l'archive centrale via touche E (attend l'initialisation WASM Rapier)
    const archiveDialog = page.locator(
      'dialog.archive-dialog[open]:not(.archive-index-dialog):not(.epilogue-dialog)',
    )
    await expect(async () => {
      await page.keyboard.press('KeyE')
      await expect(archiveDialog).toBeVisible({ timeout: 600 })
    }).toPass({ timeout: 15_000 })
    await expect(archiveDialog.locator('.archive-sheet__title')).toHaveText(
      'Noyau Mémoriel Polyédrique',
    )
    await archiveDialog.locator('.archive-close-btn').click()
    await expect(archiveDialog).toHaveCount(0)
    await expect(progressLabel).toHaveText('ARCHIVES CONSULTÉES : 1 / 5')

    // 4. Index rapide jury via Tab + relecture directe
    await page.keyboard.press('Tab')
    const indexDialog = page.locator('dialog.archive-index-dialog[open]')
    await expect(indexDialog).toBeVisible()
    await expect(indexDialog.locator('.index-row')).toHaveCount(5)
    await indexDialog.locator('.index-read-btn').first().click()
    await expect(archiveDialog).toBeVisible()
    await archiveDialog.locator('.archive-close-btn').click()

    // 5. Complétion des 5/5 archives -> synthèse complète + ouverture du portail Nord
    await page.evaluate(async () => {
      const { EXHIBITS } = await import('/src/data/exhibitData.js')
      const store = window.__ARCHIVE_STORE__
      for (const exhibit of EXHIBITS) {
        store.getState().selectExhibit(exhibit)
        store.getState().clearSelectedExhibit()
      }
    })
    await expect(progressLabel).toHaveText('ARCHIVES CONSULTÉES : 5 / 5')
    await expect(page.locator('.hud-complete-banner')).toContainText(
      'SYNTHÈSE COMPLÈTE — 5/5 ARCHIVES RESTAURÉES',
    )

    // 6. Activation du monolithe du Sanctuaire -> modale Épilogue & Crédits
    await page.evaluate(() => {
      window.__ARCHIVE_STORE__.getState().openEpilogue()
    })
    const epilogueDialog = page.locator('dialog.epilogue-dialog[open]')
    await expect(epilogueDialog).toBeVisible()
    await expect(epilogueDialog.locator('.archive-sheet__title')).toHaveText(
      'SYNTHÈSE FINALE — THE LAST ARCHIVE',
    )
    await page.screenshot({ path: 'tests/screenshots/epilogue-modal.png' })

    // 7. Bouton "Recommencer la visite" -> réinitialise la progression à 0 / 5
    await epilogueDialog.getByRole('button', { name: /Recommencer la visite/i }).click()
    await expect(epilogueDialog).toHaveCount(0)
    await expect(progressLabel).toHaveText('ARCHIVES CONSULTÉES : 0 / 5')

    // 8. Zéro erreur console et zéro erreur réseau (404/500)
    expect(consoleErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })
})
