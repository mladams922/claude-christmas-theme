import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { LIGHTS, SNOW_FAR, SNOW_MID, SNOW_NEAR, TREE } from './scene-data'

// How full the context window is, in steps of 2%: the snow pile's height.
const depth = atom({ plugin: 'christmas', key: 'depth' } as const, 0)

// ---------- colors: cream and cranberry by day, evergreen by night ----------
const { theme, problems } = makeColors({
  label: 'Christmas',
  roles: { accent: '#a8233a', danger: '#cc3b22', success: '#2e7d4f', warning: '#c38d1c', pro: '#5b6fb0' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#efe7d6',
        'surface-1': '#f5eee0',
        'surface-2': '#fbf7ee',
        'text-primary': '#1f2a22',
        'text-secondary': '#3d4a40',
        'text-muted': '#5a665c',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0f1a15',
        'surface-1': '#15221b',
        'surface-2': '#1b2a22',
        'surface-3': '#1f2f26',
        'text-primary': '#f1ece0',
        'text-secondary': '#cfd6cc',
        'text-muted': '#a6b2a8',
      },
    },
  },
})

// ---------- messages: gift tags for you, a card for Claude ----------
const tag = { color: '#fffaf0', radius: 14, padding: 14, shadow: { y: 3, blur: 10, color: '#0004' } } as const
const STYLE: ThemeStyle = {
  Text: { fontFamily: ['serif'] },
  Heading: { fontFamily: ['cursive'] },
  UserMessage: [
    { ...tag, backgroundColor: '#9e1f33', rotate: -0.8 },
    { ...tag, backgroundColor: '#1d5e3c', rotate: 0.8 },
  ],
  AssistantMessage: {
    backgroundColor: 'surface-1',
    color: 'text-primary',
    borderColor: '#c9a227',
    borderWidth: 1,
    radius: 12,
    padding: 16,
  },
  ToolUse: { backgroundColor: 'surface-2', color: 'text-primary', radius: 8, paddingX: 8 },
}

// ---------- sound: wind, a crackling fire, the odd far-off bell ----------
const SOUND: ThemeSound = {
  ambience: {
    reverb: 0.4,
    layers: [
      { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 500, to: 900 } },
      { wave: 'crackle', drone: true, gain: 0.05 },
      { wave: 'bell', notes: ['E6', 'G6', 'B6', 'D7'], scatter: 0.06, gain: 0.12, release: 2.5 },
    ],
  },
  cues: {
    send: { reverb: 0.3, layers: [{ wave: 'bell', notes: ['E6', 'B6'], step: 0.08, gain: 0.25, release: 1 }] },
    tool: { layers: [{ wave: 'bell', notes: ['A6'], gain: 0.08, release: 0.3 }] },
    done: { reverb: 0.4, layers: [{ wave: 'bell', notes: ['G5', 'B5', 'D6'], step: 0.12, gain: 0.25, release: 1.5 }] },
    compact: { reverb: 0.4, layers: [{ wave: 'bell', notes: ['D6', 'B5', 'G5', 'D5'], step: 0.15, gain: 0.2, release: 1.2 }] },
    ask: { layers: [{ wave: 'bell', notes: ['E5', 'A5'], step: 0.1, gain: 0.22, release: 1 }] },
    error: { layers: [{ wave: 'triangle', notes: ['D4', 'A3'], step: 0.15, gain: 0.2, release: 0.6 }] },
    click: { reverb: 0.3, layers: [{ wave: 'bell', notes: ['C6', 'D6', 'E6', 'G6', 'A6'], gain: 0.2, release: 1.2 }] },
  },
}

const BASE: ThemeSetArgs = { colors: theme, backdrop: { scene: 'snowfall' } }

// ---------- the scene ----------
const CSS = `
.s1{stop-color:#b9cad6}.s2{stop-color:#e6edf0}
.pile{fill:#ffffff}.shade{fill:#c9d8e4}
@media (prefers-color-scheme: dark){.s1{stop-color:#07110d}.s2{stop-color:#142a20}.pile{fill:#dde6ee}.shade{fill:#9fb2c2}}
.fall{animation:fall linear infinite}
.far{animation-duration:46s}.mid{animation-duration:30s}.near{animation-duration:18s}
@keyframes fall{from{transform:translateY(0)}to{transform:translateY(1000px)}}
.sway{animation:sway ease-in-out infinite alternate}
.fars{animation-duration:9s}.mids{animation-duration:7s}.nears{animation-duration:5s}
@keyframes sway{from{transform:translateX(-14px)}to{transform:translateX(14px)}}
.tw0,.tw1,.tw2,.tw3,.star{animation:tw ease-in-out infinite alternate}
.tw0{animation-duration:3.2s}.tw1{animation-duration:2.6s;animation-delay:-1s}
.tw2{animation-duration:3.8s;animation-delay:-2s}.tw3{animation-duration:2.9s;animation-delay:-0.5s}
.star{animation-duration:4s}
@keyframes tw{from{opacity:0.55}to{opacity:1}}
`

/** The drift along the bottom, from a light dusting at 0% to about a third of the window at 100%, rising fastest early on. */
function pile(percent: number): string {
  // Square-root growth: the first few percent of context already show, and it still tops out at about a third of the window.
  const h = 18 + 320 * Math.sqrt(percent / 100)
  const wobble = 8 + percent * 0.12
  const ys = [0.2, -0.6, 0.9, -0.3, 0.5, -0.9, 0.4, -0.2, 0.8, -0.5, 0.1].map(k => 1000 - h + k * wobble)
  const y = (i: number) => ys[i] ?? 1000 - h
  let top = `M0 1000 L0 ${y(0).toFixed(0)}`
  let shade = `M0 1000 L0 ${(y(0) + 14).toFixed(0)}`

  for (let i = 1; i < ys.length; i++) {
    const mid = (i - 1) * 100 + 50
    top += ` Q${mid} ${(y(i - 1) - wobble).toFixed(0)} ${i * 100} ${y(i).toFixed(0)}`
    shade += ` Q${mid} ${(y(i - 1) - wobble + 14).toFixed(0)} ${i * 100} ${(y(i) + 14).toFixed(0)}`
  }

  return `<path class="pile" d="${top} L1000 1000 Z"/><path class="shade" opacity="0.5" d="${shade} L1000 1000 Z"/>`
}

function scene(percent: number): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">' +
    `<style>${CSS}</style>` +
    '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient>' +
    '<filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="8"/></filter></defs>' +
    '<rect width="100%" height="100%" fill="url(#sky)"/>' +
    `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${SNOW_FAR}${SNOW_MID}</svg>` +
    `<svg width="100%" height="100%" viewBox="0 0 1000 1000" preserveAspectRatio="xMaxYMin meet">${LIGHTS}</svg>` +
    `<svg width="100%" height="100%" viewBox="0 0 1000 1000" preserveAspectRatio="xMinYMax meet">${TREE}</svg>` +
    `<svg width="100%" height="100%" viewBox="0 0 1000 1000" preserveAspectRatio="none">${pile(percent)}</svg>` +
    `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${SNOW_NEAR}</svg>` +
    '</svg>'
  )
}

/** Reads the context window's fill and moves the pile when it crosses a 2% step; returns a one-line report. */
async function measure($: EngineInterface): Promise<string> {
  try {
    const { context } = await $.session.usage()
    const next = Math.min(100, Math.round((context.percent ?? 0) / 2) * 2)
    const was = await read($, depth)

    if (was !== next) {
      await update($, depth, () => next)
    }

    return (
      `Context: ${context.tokens?.toLocaleString() ?? 'unknown'} of ${context.window.toLocaleString()} tokens ` +
      `(${context.percent ?? 'unknown'}%). Snow pile: ${was}% -> ${next}%.`
    )
  } catch (error) {
    const line = `christmas: could not read the context fill: ${String(error)}`
    $.ui.log(line)

    return line
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set

    try {
      set = await $.theme.set({ ...BASE, style: STYLE, sound: SOUND })
    } catch (error) {
      $.ui.log(String(error))
      set = await $.theme.set(BASE)
    }

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    await $.command.register({ name: 'snow', description: 'Show how full the context is and how high the snow has piled' })
    $.ui.toast(await measure($))

    return next(e)
  })

  on('command.run', { command: 'snow' }, async $ => ({ text: await measure($) }))

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await measure($)

    return result
  })

  // Compacting clears the context, so the pile melts back down.
  on('session.compact', async ($, e, next) => {
    const result = await next(e)
    await measure($)

    return result
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== 'snowfall') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const percent = await read($, depth)

    return (
      <Svg
        source={scene(percent)}
        alt={`Snow falling past a lit Christmas tree and string lights; the snow has piled up ${percent}% of the way`}
        isInteractive
      />
    )
  })
}
