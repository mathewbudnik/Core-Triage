import { bandColor } from '../../lib/readiness'
import { COLORS } from '../../styles/tokens'

function bandOf(score) {
  if (score >= 80) return 'push'
  if (score >= 60) return 'train'
  if (score >= 40) return 'easy'
  return 'rest'
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function parts(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return { day: DAYS[new Date(y, m - 1, d).getDay()], d, month: MONTHS[m - 1] }
}

export default function HistoryBars({ history, today }) {
  return (
    <div className="flex items-end gap-2" role="group" aria-label="Readiness, last 7 days">
      {history.map(({ date, score }) => {
        const isToday = date === today
        const empty = score == null
        const { day, d, month } = parts(date)
        const name = `${day} ${d} ${month}${isToday ? ' (today)' : ''}`
        return (
          <div key={date} className="flex-1 flex flex-col justify-end gap-1">
            <div className="h-20 flex items-end">
            <div
              role="img"
              aria-label={`${name}: ${empty ? 'no check-in' : score}`}
              data-testid="history-bar"
              data-today={isToday ? 'true' : 'false'}
              data-empty={empty ? 'true' : 'false'}
              className="w-full rounded-md"
              style={empty
                ? { height: '8%', border: `1px solid ${COLORS.line}`, opacity: 0.6 }
                : { height: `${score}%`, backgroundColor: bandColor(bandOf(score)), opacity: isToday ? 1 : 0.6 }}
            />
            </div>
            <span className={`text-center text-xs ${isToday ? 'text-ink font-semibold' : 'ct-meta text-muted'}`}>{day}</span>
          </div>
        )
      })}
    </div>
  )
}
