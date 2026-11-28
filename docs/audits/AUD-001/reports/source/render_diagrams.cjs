// Renders each figure in reports/source/diagrams/diagrams.html to PNG (offline, file://).
// Run from docs/audits/AUD-001: NODE_PATH=<global node_modules> node reports/source/render_diagrams.cjs
const { chromium } = require('playwright'); const path = require('path')
;(async () => {
  const dir = path.resolve('reports/source/diagrams')
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND'] })
  const p = await b.newPage({ deviceScaleFactor: 1.5 })
  await p.goto('file://' + path.join(dir, 'diagrams.html'))
  for (const id of ['arch', 'journey', 'coverage', 'gates', 'severity']) await p.locator('#' + id).screenshot({ path: path.join(dir, id + '.png') })
  await b.close(); console.log('rendered')
})()
