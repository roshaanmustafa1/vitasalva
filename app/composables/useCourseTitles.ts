import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

/**
 * Course titles/blurbs. Courses created in the admin store their own DE/EN texts in the database; seeded
 * courses use the i18n copy (`booking.courses.<slug>.*`). Own texts win when present.
 * Import explicitly: `~/composables/useCourseTitles`.
 */
export interface CatalogCourse {
  slug: string
  bookable: boolean
  durationUnits: number | null
  priceCents: number | null
  titleDe: string | null
  titleEn: string | null
  blurbDe: string | null
  blurbEn: string | null
}

export function useCourseTitles() {
  const { t, te, locale } = useI18n()
  const catalog = useState<CatalogCourse[]>('course-catalog', () => [])
  const loaded = useState<boolean>('course-catalog-loaded', () => false)

  async function load(force = false) {
    if (loaded.value && !force) return
    try {
      catalog.value = await $fetch<CatalogCourse[]>('/api/courses/catalog')
      loaded.value = true
    } catch {
      /* keep i18n fallback */
    }
  }
  onMounted(() => { void load() })

  const own = (slug: string, field: 'title' | 'blurb') => {
    const c = catalog.value.find((x) => x.slug === slug)
    if (!c) return null
    const en = field === 'title' ? c.titleEn : c.blurbEn
    const de = field === 'title' ? c.titleDe : c.blurbDe
    return (locale.value === 'en' ? en ?? de : de ?? en) ?? null
  }
  const title = (slug: string) => own(slug, 'title') ?? (te(`booking.courses.${slug}.title`) ? t(`booking.courses.${slug}.title`) : slug)
  const blurb = (slug: string) => own(slug, 'blurb') ?? (te(`booking.courses.${slug}.blurb`) ? t(`booking.courses.${slug}.blurb`) : '')

  return { catalog, title, blurb, load }
}
