// Public address of the site, without a trailing slash (e-mail links, sitemap, robots).
export const siteUrl = () => (process.env.SITE_URL || 'http://localhost:3004').replace(/\/$/, '')
