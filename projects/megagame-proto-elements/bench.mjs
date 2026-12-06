// Same numbers as `dotnet run --project Sandbox -c Release -- --bench all`, from Node:
//   node bench.mjs [scenario] [--ticks N]
import { runBench, SCENARIOS } from './public/scene.js'

const args = process.argv.slice(2)
const ti = args.indexOf('--ticks')
const ticks = ti >= 0 ? Number(args[ti + 1]) : 1000
const names = args[0] && !args[0].startsWith('--') ? [args[0]] : SCENARIOS

for (const name of names) {
  const r = await runBench(name, { ticks, yieldEvery: 0 })
  console.log(`\nscenario: ${name} (scene built + warmed up in ${r.buildMs.toFixed(0)} ms)`)
  console.log('  ticks       avg ms   max ms   cells    heat | active cells  heat cells')
  for (const w of r.rows) {
    console.log(`  ${String(w.from).padStart(5)}-${String(w.to).padEnd(5)} ${w.avg.toFixed(2).padStart(6)} ${w.max.toFixed(2).padStart(8)} ${w.cellsMs.toFixed(2).padStart(7)} ${w.heatMs.toFixed(2).padStart(7)} | ${String(w.activeCells).padStart(12)} ${String(w.activeHeat).padStart(11)}`)
  }
  console.log(`average ${r.avg.toFixed(2)} ms per tick, worst ${r.worst.toFixed(2)} ms (budget at 20 ticks a second: 50 ms)`)
}
