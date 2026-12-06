// Phone bench in a worker, so the timing isn't mixed up with rendering or touch handling.
import { runBench } from './scene.js'

self.onmessage = async (e) => {
  const { scenarios, ticks } = e.data
  for (const name of scenarios) {
    const r = await runBench(name, { ticks, yieldEvery: 0, onWindow: row => self.postMessage({ type: 'row', name, row }) })
    self.postMessage({ type: 'done', name, avg: r.avg, worst: r.worst, buildMs: r.buildMs })
  }
  self.postMessage({ type: 'all-done' })
}
