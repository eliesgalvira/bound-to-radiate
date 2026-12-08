import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-24 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold">Page not found</h1>
      <p className="mt-3 text-[17px]">
        <Link to="/" className="underline underline-offset-4">
          Back to the home page
        </Link>
      </p>
    </div>
  )
}

export { NotFoundPage }
