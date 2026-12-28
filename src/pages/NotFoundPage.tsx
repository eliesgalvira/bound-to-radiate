import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'

function NotFoundPage() {
  const { t } = useLocale()
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-24 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold">
        {t('Page not found', 'Pàgina no trobada')}
      </h1>
      <p className="mt-3 text-[17px]">
        <Link to="/" className="underline underline-offset-4">
          {t('Back to the home page', "Torna a l'inici")}
        </Link>
      </p>
    </div>
  )
}

export { NotFoundPage }
