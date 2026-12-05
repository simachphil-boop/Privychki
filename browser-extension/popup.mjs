const ru = chrome.i18n.getUILanguage().startsWith('ru')
const copy = ru ? {
  intro: 'На время фокуса браузер будет блокировать переходы на выбранные сайты.',
  domains: 'Сайты через пробел или с новой строки',
  minutes: 'Длительность в минутах',
  start: 'Начать блокировку',
  stop: 'Остановить блокировку',
  invalidDomain: 'Проверь адреса сайтов. Пример: example.com.',
  domainCount: 'Укажи от 1 до 100 сайтов.',
  duration: 'Выбери длительность от 1 до 180 минут.',
  unexpected: 'Не удалось обновить блокировку. Попробуй ещё раз.',
} : {
  intro: 'During focus time, the browser blocks navigation to the sites you choose.',
  domains: 'Sites separated by spaces or new lines',
  minutes: 'Duration in minutes',
  start: 'Start blocking',
  stop: 'Stop blocking',
  invalidDomain: 'Check the website addresses. Example: example.com.',
  domainCount: 'Enter 1 to 100 sites.',
  duration: 'Choose a duration from 1 to 180 minutes.',
  unexpected: 'Could not change blocking. Try again.',
}
document.documentElement.lang = ru ? 'ru' : 'en'
const byId = id => document.getElementById(id)
for (const [id, key] of Object.entries({
  intro: 'intro', 'domains-label': 'domains', 'minutes-label': 'minutes', start: 'start', stop: 'stop',
})) byId(id).textContent = copy[key]

const form = document.querySelector('form')
const start = byId('start')
const stop = byId('stop')
const domains = byId('domains')
const minutes = byId('minutes')
const countdown = byId('countdown')
const status = byId('status')
let endsAt = null
let loading = false
let ready = false

function updateCountdown() {
  const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
  const seconds = String(remaining % 60).padStart(2, '0')
  countdown.textContent = Math.floor(remaining / 60) + ':' + seconds
  return remaining
}

function render(state) {
  endsAt = state.endsAt
  form.hidden = Boolean(endsAt)
  stop.hidden = countdown.hidden = !endsAt
  domains.value = state.domains.join('\n')
  minutes.value = state.minutes
  updateCountdown()
}

async function request(message) {
  if (loading) return
  loading = start.disabled = stop.disabled = true
  status.textContent = ''
  try {
    const reply = await chrome.runtime.sendMessage(message)
    if (reply?.state) {
      render(reply.state)
      ready = true
    } else status.textContent = copy[reply?.error] ?? copy.unexpected
  } catch {
    status.textContent = copy.unexpected
  } finally {
    loading = stop.disabled = false
    start.disabled = !ready
  }
}

form.addEventListener('submit', event => {
  event.preventDefault()
  void request({ type: 'start', input: domains.value, minutes: minutes.valueAsNumber })
})
stop.addEventListener('click', () => { void request({ type: 'stop' }) })
void request({ type: 'status' })
setInterval(() => {
  if ((!ready || (endsAt && !updateCountdown())) && !loading) void request({ type: 'status' })
}, 1000)
