/**
 * VITASALVA content data — STRUCTURAL data only (slugs, images, ISO dates, spots).
 *
 * All human-readable copy (titles, descriptions, highlights, dates as display
 * strings, instructor/testimonial/FAQ texts) lives in the locale files
 * `i18n/locales/de.json` and `i18n/locales/en.json` and is merged with this
 * data in `~/composables/useSiteData`. Never put copy in this file.
 *
 * IMPORTANT: All dates, testimonials, instructor profiles and course details
 * are DEMO content. Nothing here is a confirmed VITASALVA offering, price,
 * certification or business fact. Demo content is always shown with a "Demo"
 * badge in the UI and must be replaced with verified data before launch.
 */

export type CourseCategory = 'workplace' | 'cpr' | 'pediatric' | 'trauma'

export interface ServiceCategory {
  slug: string
  category: CourseCategory
  /** Photo for the "Field Areas" tiles (placeholder stock photography) */
  image: string
}

export interface DemoCourse {
  id: string
  serviceSlug: string
  city: string
  /** First day of the course (ISO date, e.g. "2026-12-05") */
  dateStart: string
  /** Last day of the course (ISO date; same as dateStart for single-day courses) */
  dateEnd: string
  spotsLeft: number
  spotsTotal: number
  /** Unique photo per course card (placeholder stock photography) */
  image: string
}

export interface Instructor {
  id: string
  image: string
}

export interface Testimonial {
  id: string
  image: string
}

/** Local WebP photos in public/images (converted from the originals). */
const img = (path: string) => `/images/${path}.webp`

// Placeholder first-aid training photo (same asset as the first-aid course card) - replace with real VITASALVA CPR/AED training photography.
export const HERO_IMAGE = img('hero/hero-1-hands-on')

/** Hero slider: structural data only. Copy lives in locale files under hero.slides (same order). */
export interface HeroSlide {
  id: string
  image: string
  /** CSS object-position for the photo */
  position: string
  /** Target route of the slide CTA (localised at render time) */
  to: string
}
// Placeholder stock photos - replace with real VITASALVA training photography.
export const HERO_SLIDES: HeroSlide[] = [
  { id: 'hands-on', image: HERO_IMAGE, position: 'center', to: '/leistungen' },
  { id: 'corporate', image: img('hero/hero-2-corporate'), position: 'center', to: '/unternehmen' },
  { id: 'emergency', image: img('hero/hero-3-emergency'), position: 'center', to: '/termine' },
]
// Placeholder first-aid kit photo - replace with real hands-on VITASALVA training photography.
export const ABOUT_IMAGE = img('pages/about')
export const CORPORATE_IMAGE = img('pages/corporate')
export const CONTACT_IMAGE = img('pages/contact')

export const SERVICES: ServiceCategory[] = [
  { slug: 'cpr-aed', category: 'cpr', image: img('services/service-cpr-aed') },
  { slug: 'workplace-first-aid', category: 'workplace', image: img('services/service-workplace-first-aid') },
  { slug: 'pediatric-life-support', category: 'pediatric', image: img('services/service-pediatric-life-support') },
  { slug: 'bleeding-trauma', category: 'trauma', image: img('services/service-bleeding-trauma') },
  { slug: 'burns-fractures', category: 'trauma', image: img('services/service-burns-fractures') },
  { slug: 'choking-airway', category: 'cpr', image: img('services/service-choking-airway') },
  { slug: 'industrial-rescue', category: 'workplace', image: img('services/service-industrial-rescue') },
  { slug: 'mental-health', category: 'workplace', image: img('services/service-mental-health') },
]

export const DEMO_COURSES: DemoCourse[] = [
  { id: 'c1', serviceSlug: 'cpr-aed', city: 'Krefeld', dateStart: '2026-12-05', dateEnd: '2026-12-05', spotsLeft: 6, spotsTotal: 24, image: img('courses/course-c1-krefeld') },
  { id: 'c2', serviceSlug: 'workplace-first-aid', city: 'Düsseldorf', dateStart: '2026-12-12', dateEnd: '2026-12-12', spotsLeft: 12, spotsTotal: 24, image: img('courses/course-c2-duesseldorf') },
  { id: 'c3', serviceSlug: 'pediatric-life-support', city: 'Köln', dateStart: '2026-12-15', dateEnd: '2026-12-15', spotsLeft: 7, spotsTotal: 16, image: img('courses/course-c3-koeln') },
  { id: 'c4', serviceSlug: 'bleeding-trauma', city: 'Essen', dateStart: '2026-12-14', dateEnd: '2026-12-14', spotsLeft: 6, spotsTotal: 12, image: img('courses/course-c4-essen') },
  { id: 'c5', serviceSlug: 'burns-fractures', city: 'Duisburg', dateStart: '2026-12-17', dateEnd: '2026-12-17', spotsLeft: 6, spotsTotal: 20, image: img('courses/course-c5-duisburg') },
  { id: 'c6', serviceSlug: 'choking-airway', city: 'Dortmund', dateStart: '2027-01-09', dateEnd: '2027-01-09', spotsLeft: 4, spotsTotal: 12, image: img('courses/course-c6-dortmund') },
  { id: 'c7', serviceSlug: 'industrial-rescue', city: 'Krefeld', dateStart: '2027-01-11', dateEnd: '2027-01-12', spotsLeft: 5, spotsTotal: 10, image: img('courses/course-c7-krefeld') },
  { id: 'c8', serviceSlug: 'mental-health', city: 'Düsseldorf', dateStart: '2027-01-22', dateEnd: '2027-01-22', spotsLeft: 5, spotsTotal: 16, image: img('courses/course-c8-duesseldorf') },
  { id: 'c9', serviceSlug: 'cpr-aed', city: 'Köln', dateStart: '2027-01-23', dateEnd: '2027-01-23', spotsLeft: 4, spotsTotal: 24, image: img('courses/course-c9-koeln') },
]

export const CITIES = [...new Set(DEMO_COURSES.map((c) => c.city))].sort()

export const INSTRUCTORS: Instructor[] = [
  { id: 'markus-weber', image: img('instructors/instructor-markus-weber') },
  { id: 'anna-berger', image: img('instructors/instructor-anna-berger') },
  { id: 'thomas-richter', image: img('instructors/instructor-thomas-richter') },
]

export const TESTIMONIALS: Testimonial[] = [
  { id: 'sandra-hoffmann', image: img('testimonials/testimonial-sandra-hoffmann') },
  { id: 'michael-krueger', image: img('testimonials/testimonial-michael-krueger') },
  { id: 'julia-neumann', image: img('testimonials/testimonial-julia-neumann') },
]
