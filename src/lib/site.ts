/**
 * Facts used in more than one place. The phone number is left out on purpose:
 * it belongs on the résumé only.
 */

export const SITE = {
  url: 'https://gautham-balaji.vercel.app',
  name: 'Gautham Balaji',
  title: 'Full stack developer',
  locality: 'Chennai',
  region: 'Tamil Nadu',
  country: 'India',
  /** Short form used in metadata rails and the footer. */
  locationShort: 'Chennai, India',
  headline: 'I build AI that has to explain itself',
  description:
    'Gautham Balaji is a full stack developer at Admrls and a final-year computer science student at VIT Chennai. See his chess engine give its reasons, try to flood a real valley, and read what he has built.',
  email: 'gautham.balajis@gmail.com',
  github: 'https://github.com/gautham-balaji',
  linkedin: 'https://www.linkedin.com/in/gautham-balaji-18722228b',
} as const;

/** Served straight from public/, so it must match the file name on disk. */
export const RESUME_PATH = '/resume/resume_gautham.pdf';

export const EDUCATION_INSTITUTION = 'Vellore Institute of Technology, Chennai';

/** Social preview, 1200 by 630. Used by every page that has no image of its own. */
export const DEFAULT_OG_IMAGE = '/images/og-default.png';
