import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { LoaderCircle, Sparkles, WifiOff, X } from 'lucide-react'
import { connection, subscribeConnection } from '../services/connection'
import { applyUpdate, chooseManifest, pwaState, subscribePwa } from '../utils/pwa'
import Button from './Button'

const NOTICE =
  'flex items-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 shadow-(--shadow-sheet) dark:border-edge dark:bg-surface-2 dark:text-gray-100'

/** What the app itself has to say, over any page: no connection, the server waking up, a new version. */
export default function Notices() {
  const { pathname } = useLocation()
  const status = useSyncExternalStore(subscribeConnection, connection)
  const { update } = useSyncExternalStore(subscribePwa, pwaState)
  const [later, setLater] = useState(false)

  useEffect(() => chooseManifest(pathname), [pathname])

  // Nothing over the slides on the projector
  const presenting = pathname.endsWith('/presentation')
  if (presenting || (status === 'online' && (!update || later))) return null

  return (
    <div className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col gap-2 sm:right-4 sm:left-auto sm:max-w-sm lg:bottom-4 print:hidden">
      {status !== 'online' && (
        <div role="status" className={NOTICE}>
          {status === 'waking' ? (
            <>
              <LoaderCircle size={18} className="shrink-0 animate-spin text-primary-600 dark:text-primary-300" aria-hidden />
              <span>Server javobini kutyapmiz. Bu bir daqiqagacha cho‘zilishi mumkin, sahifani yopmang.</span>
            </>
          ) : (
            <>
              <WifiOff size={18} className="shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
              <span>Aloqa yo‘q. Oldin ochilgan sahifalarni ko‘rish mumkin, lekin o‘zgarishlar saqlanmaydi.</span>
            </>
          )}
        </div>
      )}
      {update && !later && (
        <div role="status" className={NOTICE}>
          <Sparkles size={18} className="shrink-0 text-primary-600 dark:text-primary-300" aria-hidden />
          <span className="flex-1">Yangi versiya tayyor</span>
          <Button size="sm" onClick={applyUpdate}>
            Yangilash
          </Button>
          <button type="button" onClick={() => setLater(true)} aria-label="Keyinroq" className="-mr-2 cursor-pointer rounded-lg p-2 text-gray-400 hover:text-gray-700 dark:hover:text-white">
            <X size={16} aria-hidden />
          </button>
        </div>
      )}
    </div>
  )
}
