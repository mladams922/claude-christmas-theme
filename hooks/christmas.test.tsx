import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'christmas',
  component: 'Backdrop',
  props: { scene: 'snowfall', plugin: 'christmas', glass: { blur: 16, opacity: 0.6 } },
} as const

test('the look paints, with style and sound, and the snow piles up with the context', async ($, on) => {
  const toasts: string[] = []
  const looks: unknown[] = []
  let percent = 10

  on('ui.toast', (_, e) => {
    toasts.push(JSON.stringify(e))

    return { value: undefined }
  })
  on('theme.set', (_, e) => {
    looks.push(e)

    return { value: { isDrawn: true, requestId: 'look' } }
  })
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 200000, tokens: percent * 2000, percent }, rateLimits: [], cost: { usd: 0 } },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'snow' } }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  // No line that would stop Desktop painting the colors.
  expect(toasts.filter(t => t.includes("won't paint"))).toEqual([])
  // The first set carried the style and the sound, so the fallback never ran.
  expect(looks.length).toBe(1)
  expect(JSON.stringify(looks[0])).toContain('"sound"')
  expect(JSON.stringify(looks[0])).toContain('"style"')

  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })
    const svg = await ui.find({ type: 'Svg' })
    expect(JSON.stringify(svg)).toContain('piled up 10%')
    await ui.unmount()
  }

  // The context fills to 62%: the pile follows in 2% steps.
  percent = 62
  await $.turn.complete({ answer: 'Done.', durationMs: 1000, isAborted: false, turnId: 't1', reason: 'answer' })
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
  expect(JSON.stringify(await ui.find({ type: 'Svg' }))).toContain('piled up 62%')
  await ui.unmount()
})
