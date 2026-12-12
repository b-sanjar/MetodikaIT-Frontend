import { Link } from 'react-router-dom'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'

export default function NotFoundPage() {
  return (
    <>
      <PageHeader title="Sahifa topilmadi" />
      <Card className="p-6 sm:p-8">
        <p className="max-w-md text-gray-600 dark:text-gray-300">
          Havola eskirgan yoki manzil noto‘g‘ri yozilgan. Kerakli bo‘limni menyudan tanlang yoki bosh sahifaga qayting.
        </p>
        <Link
          to="/"
          className="mt-4 inline-block font-semibold text-primary-600 underline underline-offset-3 hover:text-primary-700 dark:text-primary-300"
        >
          Bosh sahifaga qaytish
        </Link>
      </Card>
    </>
  )
}
