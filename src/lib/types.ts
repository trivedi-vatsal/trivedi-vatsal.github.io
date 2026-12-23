export type Page = {
  TITLE: string
  DESCRIPTION: string
}

export interface Site extends Page {
  /** Display name, used as the byline and in structured data. */
  AUTHOR: string
  /** Username used across GitHub and other profiles. */
  HANDLE: string
}
