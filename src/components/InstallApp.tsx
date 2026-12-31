import { useState, useSyncExternalStore } from 'react'
import { EllipsisVertical, MonitorDown, Share, SquarePlus } from 'lucide-react'
import { install, pwaState, subscribePwa } from '../utils/pwa'
import Button from './Button'
import Modal from './Modal'

const STEPS = {
  ios: [
    { icon: Share, text: 'Pastdagi (iPad’da yuqoridagi) «Ulashish» belgisini bosing.' },
    { icon: SquarePlus, text: 'Ro‘yxatni surib, «Bosh ekranga qo‘shish»ni tanlang. Inglizchada «Add to Home Screen», ruschada «На экран „Домой“».' },
    { icon: MonitorDown, text: '«Qo‘shish»ni bosing. Ilova birinchi ochilganda yana bir marta kirasiz.' },
  ],
  android: [
    { icon: EllipsisVertical, text: 'Brauzer menyusini oching (uch nuqta).' },
    { icon: MonitorDown, text: '«Ilovani o‘rnatish» yoki «Bosh ekranga qo‘shish»ni tanlang.' },
  ],
  browser: [
    { icon: EllipsisVertical, text: 'Sahifa boshqa ilova ichida ochilgan. Uning menyusidan «Brauzerda ochish»ni tanlang.' },
    { icon: MonitorDown, text: 'Safari yoki Chrome’da shu tugmani yana bosing.' },
  ],
}

/** What to press where the browser cannot ask by itself */
export function InstallSteps({ way, open, onClose }: { way: keyof typeof STEPS; open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} size="sm" title="Ilovani o‘rnatish" onClose={onClose}>
      <ol className="flex flex-col gap-4">
        {STEPS[way].map(({ icon: Icon, text }, i) => (
          <li key={i} className="flex items-start gap-3.5 text-[15px] text-gray-700 dark:text-gray-200">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-400/20 dark:text-primary-200">
              <Icon size={20} aria-hidden />
            </span>
            <span className="pt-1.5">{text}</span>
          </li>
        ))}
      </ol>
      <Button className="mt-6 w-full" onClick={onClose}>
        Tushunarli
      </Button>
    </Modal>
  )
}

/** Puts the app on the home screen; shows nothing where it is installed already or cannot be. */
export default function InstallApp({ className, label = 'Ilovani o‘rnatish' }: { className: string; label?: string }) {
  const { install: way } = useSyncExternalStore(subscribePwa, pwaState)
  const [open, setOpen] = useState(false)
  if (!way) return null

  return (
    <>
      <button type="button" onClick={() => (way === 'prompt' ? install() : setOpen(true))} title={label} className={className}>
        <MonitorDown size={18} aria-hidden className="shrink-0" /> <span>{label}</span>
      </button>
      {way !== 'prompt' && <InstallSteps way={way} open={open} onClose={() => setOpen(false)} />}
    </>
  )
}
