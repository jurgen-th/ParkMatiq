import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getProfile, getActiveSession, getSettings } from '../../../services/storage'
import PlateBadge from '../../../components/common/PlateBadge'
import PurposeToggle from './PurposeToggle'
import VehiclePicker from './VehiclePicker'
import { vehicleList, defaultPlate } from '../../../utils/vehicles'
import { tariffHint, PAY_YOURSELF } from '../../../utils/tariffText'
import { onStartPrompt } from '../hooks/useDriveDetection'
import { startSession } from '../startSession'

// How long the sheet waits before closing itself. Nothing happens at zero —
// no session opens, which is the whole failsafe. It closes so the driver is
// not left with a stale question on screen; the detector asks once more two
// minutes later, and then lets it go.
const ANSWER_S = 60

// The in-app half of "Parkeren gedetecteerd". Mirrors StopPrompt deliberately:
// same sheet, same place on screen, same two buttons. The zone-ambiguity case
// is handled separately by AutoStartPrompt, which has to offer a choice of
// zones rather than a straight yes.
export default function StartPrompt() {
  const navigate = useNavigate()
  const [prompt, setPrompt] = useState(null) // { pos, t, reminder }
  const [purpose, setPurpose] = useState(() => getSettings().sessionPurpose)
  const [vehicles, setVehicles] = useState([])
  const [plate, setPlate] = useState(null)
  const [left, setLeft] = useState(ANSWER_S)

  useEffect(() => onStartPrompt(p => {
    if (!getProfile() || getActiveSession()) return
    setPurpose(getSettings().sessionPurpose)
    setVehicles(vehicleList(getProfile(), getSettings()))
    setPlate(defaultPlate(getProfile(), getSettings()))
    setLeft(ANSWER_S)
    setPrompt(p)
  }), [])

  // Close on timeout, or if a session was started some other way meanwhile.
  useEffect(() => {
    if (!prompt) return
    const id = setInterval(() => {
      if (getActiveSession()) { setPrompt(null); return }
      setLeft(s => s - 1)
    }, 1000)
    return () => clearInterval(id)
  }, [prompt])

  useEffect(() => {
    if (prompt && left <= 0) setPrompt(null)
  }, [left])

  function start() {
    startSession({ plate, purpose, pos: prompt.pos, t: prompt.t, startedBy: 'prompt' })
    setPrompt(null)
    navigate('/session')
  }

  if (!prompt) return null

  return (
    <div className="nav-overlay" onClick={() => setPrompt(null)}>
      <div
        className="nav-sheet"
        role="alertdialog"
        aria-labelledby="start-prompt-title"
        onClick={e => e.stopPropagation()}
      >
        <div className="sheet-handle" />
        <h2 className="nav-sheet-title" id="start-prompt-title">
          {prompt.reminder ? 'Nog steeds geparkeerd?' : 'Timer starten?'}
        </h2>
        <p className="nav-sheet-sub">
          {prompt.reminder
            ? 'Je staat er nog en er loopt geen sessie. Dit is de laatste herinnering — reageer je niet, dan start er niets.'
            : 'Je lijkt geparkeerd. Reageer je niet, dan start er geen timer.'}
        </p>
        <div className="stop-prompt-session">
          <PlateBadge plate={plate} />
          <span>{tariffHint(prompt.t)}</span>
        </div>
        {vehicles.length > 1 && (
          <VehiclePicker vehicles={vehicles} value={plate} onChange={setPlate} />
        )}
        <PurposeToggle value={purpose} onChange={setPurpose} />
        <button className="btn btn-yellow" onClick={start}>Ja, start timer</button>
        <p className="start-hint">{PAY_YOURSELF}</p>
        <button className="btn btn-ghost" onClick={() => setPrompt(null)}>
          Niet nu ({left})
        </button>
      </div>
    </div>
  )
}
