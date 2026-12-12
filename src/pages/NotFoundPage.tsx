import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="py-20">
      <h1 className="font-display text-3xl font-semibold text-gray-900 dark:text-white">Bu varaq yo‘q</h1>
      <p className="mt-2 max-w-md text-gray-600 dark:text-gray-300">
        Havola eskirgan yoki manzil noto‘g‘ri yozilgan. Kerakli bo‘limni menyudan tanlang yoki bosh sahifaga qayting.
      </p>
      <Link
        to="/"
        className="mt-5 inline-block font-medium text-primary-600 underline underline-offset-3 hover:text-primary-700 dark:text-primary-300"
      >
        Bosh sahifaga qaytish
      </Link>
    </div>
  )
}
