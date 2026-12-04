import { buildRules, minMinutes, maxMinutes, parseDomains } from './model.mjs'

const expiryAlarm = 'dayflow-focus-expiry'
const storageKey = 'focus'
const defaults = { domains: [], minutes: 25, endsAt: null }

const load = async () => ({ ...defaults, ...(await chrome.storage.local.get(storageKey))[storageKey] })
const save = state => chrome.storage.local.set({ [storageKey]: state })

async function applyRules(state) {
  const active = state.endsAt > Date.now()
  const previous = await chrome.declarativeNetRequest.getSessionRules()
  const next = active ? buildRules(state.domains) : []
  if (active) await chrome.alarms.create(expiryAlarm, { when: state.endsAt })
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: previous.map(rule => rule.id),
    addRules: next,
  })
  if (!active) await chrome.alarms.clear(expiryAlarm)
}

async function stop(state) {
  const next = { ...state, endsAt: null }
  await applyRules(next)
  await save(next)
  return next
}

async function reconcile() {
  const state = await load()
  if (state.endsAt && state.endsAt <= Date.now()) return stop(state)
  await applyRules(state)
  return state
}

async function handle(message) {
  const state = await load()
  if (message.type === 'status') return { state: await reconcile() }
  if (message.type === 'stop') return { state: await stop(state) }
  if (message.type !== 'start') return { error: 'unexpected' }
  if (state.endsAt > Date.now()) return { state }
  const { minutes, input } = message
  if (typeof input !== 'string' || input.length > 30000) return { error: 'domainCount' }
  const parsed = parseDomains(input)
  if (parsed.error) return { error: parsed.error }
  if (!Number.isInteger(minutes) || minutes < minMinutes || minutes > maxMinutes) return { error: 'duration' }
  const next = { domains: parsed.domains, minutes, endsAt: Date.now() + minutes * 60_000 }
  await save(next)
  try {
    await applyRules(next)
  } catch (error) {
    await stop(next)
    throw error
  }
  return { state: next }
}

// Serialize state, timer and browser-rule changes across popups and alarm events.
let pending = Promise.resolve()
function enqueue(action) {
  const result = pending.then(action)
  pending = result.catch(error => console.error(error))
  return result
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !message || typeof message !== 'object') return
  enqueue(() => handle(message)).then(respond, () => respond({ error: 'unexpected' }))
  return true
})

chrome.runtime.onInstalled.addListener(() => { void enqueue(reconcile) })
chrome.runtime.onStartup.addListener(() => { void enqueue(reconcile) })
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === expiryAlarm) void enqueue(reconcile)
})
