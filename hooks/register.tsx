import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit } from '../types'

const PANE = 'usage-limits'
const TITLE = 'Usage limits'
const limits = atom({ plugin: 'usage-limits', key: 'limits' } as const, [], { shape: 'limits-1' })
const now = atom({ plugin: 'usage-limits', key: 'now' } as const, 0, { shape: 'now-1' })

const LABELS: Record<string, string> = {
  five_hour: '5-hour limit',
  seven_day: 'Weekly · all models',
  spend_limit: 'Spend limit',
}

function label(kind: string): string {
  return LABELS[kind] ?? kind.replace(/_/g, ' ')
}

function resetsIn(iso: string | undefined, at: number): string {
  if (!iso) return ''
  const ms = Date.parse(iso) - at
  if (!Number.isFinite(ms) || ms <= 0) return 'resetting now'
  const mins = Math.round(ms / 60000)
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  if (d > 0) return `resets in ${d}d ${h}h`
  if (h > 0) return `resets in ${h}h ${m}m`
  return `resets in ${m}m`
}

function color(pct: number): string {
  return pct >= 90 ? 'error' : pct >= 70 ? 'warning' : 'success'
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'usage-limits', description: 'Show plan usage limits in a side pane' })
    // Earlier versions opened the pane on their own: close any left open.
    void $.ui.close({ id: PANE }).catch(() => {})
    const u = await $.session.usage()
    await update($, limits, () => u.rateLimits.map(r => ({ ...r })))
    await update($, now, () => Date.now())
    $.clock.every(60_000, async () => {
      const fresh = await $.session.usage()
      if (fresh.rateLimits.length > 0) await update($, limits, () => fresh.rateLimits.map(r => ({ ...r })))
      await update($, now, () => Date.now())
    })
    return next(e)
  })

  on('command.run', { command: 'usage-limits' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })

    return { text: 'Usage limits pane opened.' }
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) {
      await update($, limits, () => e.rateLimits.map(r => ({ ...r })))
    }

    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const closeButton = <Button key="close" label="Close" onPress={() => $.ui.close({ id: PANE })} />
    const list: Limit[] = await read($, limits)
    const at = (await read($, now)) || Date.now()

    if (list.length === 0) {
      return (
        <Box flexDirection="column">
          <Text dimColor>No limit readings yet. They appear after the next reply.</Text>
          {closeButton}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap={1}>
        {list.map(l => {
          const pct = Math.max(0, Math.min(100, l.percentUsed))
          return (
            <Box flexDirection="column">
              <Box flexDirection="row" justifyContent="space-between">
                <Text bold>{label(l.kind)}</Text>
                <Text color={color(l.percentUsed)}>{`${l.percentUsed}%`}</Text>
              </Box>
              <Box flexDirection="row" width="100%" height={1} backgroundColor="subtle">
                {pct > 0 && <Box width={`${pct}%`} height={1} backgroundColor={color(l.percentUsed)} />}
              </Box>
              <Text dimColor>{resetsIn(l.resetsAt, at)}</Text>
            </Box>
          )
        })}
        {closeButton}
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const list: Limit[] = await read($, limits)
    if (list.length === 0) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const at = (await read($, now)) || Date.now()

    return (
      <Box flexDirection="row">
        {list.map((l, i) => (
          <Box flexDirection="row">
            {i > 0 && <Text dimColor>{'   ·   '}</Text>}
            <Text dimColor>{`${label(l.kind)} `}</Text>
            <Text color={color(l.percentUsed)}>{`${Math.round(l.percentUsed)}%`}</Text>
            <Text dimColor>{l.resetsAt ? ` (${resetsIn(l.resetsAt, at)})` : ''}</Text>
          </Box>
        ))}
      </Box>
    )
  })
}
