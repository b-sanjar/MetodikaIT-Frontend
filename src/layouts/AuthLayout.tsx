import { Outlet } from 'react-router-dom'
import Brand from '../components/Brand'

/** The front cover of an exercise book: cloth spine on the left, the name label in the middle. */
export default function AuthLayout() {
  return (
    <div className="cover relative flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 hidden w-14 border-r border-cover-edge bg-cover-2 sm:block"
      />
      <div className="relative w-full max-w-md">
        <div className="mb-7 flex justify-center text-white">
          <Brand />
        </div>
        <Outlet />
      </div>
    </div>
  )
}
