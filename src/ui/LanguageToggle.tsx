import { cn } from '../lib/cn'
import { LANGUAGES, lang, setLanguage, t } from '../i18n'

/**
 * Interfeys tili almashtirgichi: UZ | RU. Tanlov saqlanadi, sahifa qayta yuklanadi.
 * Tor ekranda bitta ixcham tugma: joriy til kodi, bosilsa — keyingisiga o'tadi.
 */
function LanguageToggle({ className, alwaysFull = false }: { className?: string; alwaysFull?: boolean }) {
  const next = LANGUAGES.find((item) => item.code !== lang) ?? LANGUAGES[0]
  const currentLabel = LANGUAGES.find((item) => item.code === lang)?.label ?? 'UZ'

  return (
    <>
      <div
        role="radiogroup"
        aria-label={t('Interfeys tili')}
        className={cn(
          'items-center gap-0.5 rounded-lg border border-line bg-surface-2 p-0.5',
          alwaysFull ? 'inline-flex' : 'hidden sm:inline-flex',
          className,
        )}
      >
        {LANGUAGES.map(({ code, label, name }) => (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={lang === code}
            title={name}
            onClick={() => setLanguage(code)}
            className={cn(
              'inline-flex h-7 min-w-8 items-center justify-center rounded-[7px] px-1.5 text-[11px] font-semibold tracking-wide transition-all duration-150',
              lang === code ? 'bg-surface text-fg shadow-soft' : 'text-subtle hover:text-fg',
            )}
          >
            {alwaysFull ? name : label}
          </button>
        ))}
      </div>

      {!alwaysFull && (
        <button
          type="button"
          onClick={() => setLanguage(next.code)}
          aria-label={`${t('Interfeys tili')}: ${next.name}`}
          title={next.name}
          className={cn(
            'inline-flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-[11px] font-semibold tracking-wide text-muted',
            'transition-colors hover:bg-surface-2 hover:text-fg sm:hidden',
            className,
          )}
        >
          {currentLabel}
        </button>
      )}
    </>
  )
}

export default LanguageToggle
export { LanguageToggle }
