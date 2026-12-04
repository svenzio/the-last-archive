#!/usr/bin/env node
// GreenSkill CLI Auditor — Zéro dépendance (Défi Salvia Développement · Nuit de l'Info 2026)
// Usage : node .claude/skills/greenskill-analyser/scripts/audit-greenskill.mjs [chemin]

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const TARGET_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cs'])
const IGNORE_DIRS = new Set(['node_modules', 'dist', '.git', 'tests', 'playwright-report', 'test-results'])

function collectFiles(targetPath, acc = []) {
  if (!fs.existsSync(targetPath)) return acc
  const stat = fs.statSync(targetPath)
  if (stat.isFile()) {
    if (TARGET_EXTENSIONS.has(path.extname(targetPath).toLowerCase())) {
      acc.push(targetPath)
    }
    return acc
  }
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue
    const full = path.join(targetPath, entry.name)
    if (entry.isDirectory()) {
      collectFiles(full, acc)
    } else if (TARGET_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      acc.push(full)
    }
  }
  return acc
}

function findLineNumber(source, index) {
  let line = 1
  for (let i = 0; i < index; i += 1) {
    if (source.charCodeAt(i) === 10) line += 1
  }
  return line
}

function extractBlock(source, startIdx) {
  const openIdx = source.indexOf('{', startIdx)
  if (openIdx === -1) return ''
  let depth = 0
  for (let i = openIdx; i < source.length; i += 1) {
    const ch = source[i]
    if (ch === '{') depth += 1
    else if (ch === '}') {
      depth -= 1
      if (depth === 0) return source.slice(openIdx, i + 1)
    }
  }
  return source.slice(openIdx)
}

function analyzeFile(filePath, rootDir) {
  const rel = path.relative(rootDir, filePath).replace(/\\/g, '/')
  const ext = path.extname(filePath).toLowerCase()
  const content = fs.readFileSync(filePath, 'utf8')
  const findings = []

  // Ignore l'analyseur embarqué lui-même qui contient volontairement des presets d'exemples fautifs
  if (rel.endsWith('greenSkillAnalyzer.js')) {
    return findings
  }

  if (ext === '.cs') {
    // 1. C# : concaténation string += dans une boucle
    const csLoopRe = /\b(for|foreach|while)\s*\([^)]*\)\s*\{/g
    let m
    while ((m = csLoopRe.exec(content)) !== null) {
      const block = extractBlock(content, m.index)
      if (/\w+\s*\+=\s*[^;]*("|\$|ToString)/.test(block)) {
        findings.push({
          ruleId: 'GS-CS-001',
          severity: 'HAUTE',
          category: 'RAM/GC',
          file: rel,
          line: findLineNumber(content, m.index),
          message: 'Concaténation de string (+=) dans une boucle C# — utiliser StringBuilder.',
          penalty: 8,
        })
      }
      if (/\.(Find|FirstOrDefault|SingleOrDefault|Where|ToList)\s*\(/.test(block) && /(context|db|repository|_db)/i.test(block)) {
        findings.push({
          ruleId: 'GS-CS-002',
          severity: 'CRITIQUE',
          category: 'I/O BDD',
          file: rel,
          line: findLineNumber(content, m.index),
          message: 'Requête LINQ/EF N+1 potentielle dans une boucle — précharger via .Include().',
          penalty: 12,
        })
      }
    }
    const streamRe = /new\s+(StreamReader|StreamWriter|FileStream|SqlConnection)\s*\(/g
    while ((m = streamRe.exec(content)) !== null) {
      const lineStart = content.lastIndexOf('\n', m.index) + 1
      const lineText = content.slice(lineStart, m.index + 60)
      if (!/\busing\b/.test(lineText)) {
        findings.push({
          ruleId: 'GS-CS-003',
          severity: 'HAUTE',
          category: 'RAM/IO',
          file: rel,
          line: findLineNumber(content, m.index),
          message: `Ressource ${m[1]} sans instruction using (fuite de descripteurs).`,
          penalty: 7,
        })
      }
    }
    return findings
  }

  // Remplace les commentaires de ligne par des espaces (préserve les numéros de lignes exacts)
  const codeNoComments = content.replace(/\/\/[^\n]*/g, (m) => ' '.repeat(m.length))

  // 2. JS / TS / React / Three.js : allocations & setState dans useFrame
  const useFrameRe = /\buseFrame\s*\(/g
  let match
  while ((match = useFrameRe.exec(codeNoComments)) !== null) {
    const block = extractBlock(codeNoComments, match.index)
    const allocMatch = block.match(/\bnew\s+THREE\.(Vector[234]|Matrix[34]|Color|Euler|Quaternion|Object3D|Box3|Raycaster)\s*\(/)
    if (allocMatch) {
      findings.push({
        ruleId: 'GS-JS-001',
        severity: 'CRITIQUE',
        category: 'CPU/RAM',
        file: rel,
        line: findLineNumber(content, match.index),
        message: `Allocation ${allocMatch[0]} dans useFrame() — pré-allouer hors boucle.`,
        penalty: 10,
      })
    }
    const lines = block.split('\n')
    const rawReactSetter = lines.find(
      (l) =>
        /(?<![.\w])set[A-Z]\w*\s*\(/.test(l) &&
        !/\b(setHoveredExhibit|setCollapsePhase|setBedroomIntroActive|setTimeout|setInterval)\b/.test(l),
    )
    if (rawReactSetter) {
      findings.push({
        ruleId: 'GS-JS-002',
        severity: 'CRITIQUE',
        category: 'CPU/DOM',
        file: rel,
        line: findLineNumber(content, match.index),
        message: 'Appel setState suspect dans useFrame() — privilégier useRef.',
        penalty: 10,
      })
    }
  }

  // 3. Appels fetch() dans une boucle for / while
  const loopRe = /\b(for|while)\s*\([^)]*\)\s*\{/g
  while ((match = loopRe.exec(content)) !== null) {
    const block = extractBlock(content, match.index)
    if (/\bfetch\s*\(/.test(block)) {
      findings.push({
        ruleId: 'GS-JS-003',
        severity: 'HAUTE',
        category: 'Réseau',
        file: rel,
        line: findLineNumber(content, match.index),
        message: 'Appel réseau fetch() dans une boucle — regrouper en batch ou mettre en cache.',
        penalty: 9,
      })
    }
  }

  // 4. Géométries Three.js créées en useMemo sans .dispose() dans le fichier
  if (/useMemo\s*\(/.test(content) && /new\s+THREE\.(BoxGeometry|SphereGeometry|CylinderGeometry|PlaneGeometry|BufferGeometry|CanvasTexture)\s*\(/.test(content)) {
    if (!/\.dispose\s*\(/.test(content)) {
      findings.push({
        ruleId: 'GS-3D-002',
        severity: 'HAUTE',
        category: 'GPU/VRAM',
        file: rel,
        line: 1,
        message: 'Ressources Three.js créées en useMemo sans .dispose() au démontage.',
        penalty: 7,
      })
    }
  }

  // 5. Polling réseau haute fréquence (< 2000 ms)
  const intervalRe = /setInterval\s*\([^,]+,\s*(\d+)\s*\)/g
  while ((match = intervalRe.exec(content)) !== null) {
    const ms = Number(match[1])
    if (ms < 2000 && /\bfetch\s*\(/.test(match[0])) {
      findings.push({
        ruleId: 'GS-WEB-001',
        severity: 'HAUTE',
        category: 'Réseau/Batterie',
        file: rel,
        line: findLineNumber(content, match.index),
        message: `Polling réseau agressif (${ms} ms) — préférer SSE/WebSocket ou cache local.`,
        penalty: 8,
      })
    }
  }

  return findings
}

function main() {
  const rootDir = process.cwd()
  const argTarget = process.argv[2] || 'src'
  const resolvedTarget = path.resolve(rootDir, argTarget)
  const files = collectFiles(resolvedTarget)

  const allFindings = []
  for (const file of files) {
    allFindings.push(...analyzeFile(file, rootDir))
  }

  // Bonus PWA offline si public/sw.js existe
  const hasServiceWorker = fs.existsSync(path.join(rootDir, 'public', 'sw.js'))
  const totalPenalty = allFindings.reduce((sum, f) => sum + f.penalty, 0)
  const greenScore = Math.max(0, Math.min(100, 100 - totalPenalty - (hasServiceWorker ? 0 : 8)))

  console.log('====================================================================')
  console.log(' GREENSKILL ANALYSER — AUDIT ÉCO-CONCEPTION (DÉFI SALVIA)')
  console.log('====================================================================')
  console.log(` Cible analysée   : ${argTarget} (${files.length} fichiers)`)
  console.log(` Service Worker   : ${hasServiceWorker ? 'PRÉSENT (public/sw.js · PWA offline)' : 'ABSENT (-8 pts)'}`)
  console.log(` Anomalies        : ${allFindings.length}`)
  console.log(` GreenScore       : ${greenScore} / 100`)
  console.log('--------------------------------------------------------------------')

  if (allFindings.length === 0) {
    console.log(' ✓ Aucun anti-pattern énergétique critique détecté !')
  } else {
    for (const item of allFindings) {
      console.log(` [${item.severity}] ${item.ruleId} (${item.category}) ${item.file}:${item.line}`)
      console.log(`   -> ${item.message}`)
    }
  }
  console.log('====================================================================')

  if (process.argv.includes('--strict') && greenScore < 80) {
    process.exitCode = 1
  }
}

main()
