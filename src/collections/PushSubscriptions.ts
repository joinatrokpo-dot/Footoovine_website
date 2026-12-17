import type { CollectionConfig } from 'payload'

// One row per phone or browser that accepted push notifications. Server code only (lib/push.ts):
// the endpoint and keys are enough to write to that device, so nobody reads them, not even /cms.
export const PushSubscriptions: CollectionConfig = {
  slug: 'push-subscriptions',
  labels: { singular: 'Appareil notifié', plural: 'Appareils notifiés' },
  admin: { hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  fields: [
    // Optional so that deleting an account is never blocked by its devices; a row without user gets nothing.
    { name: 'user', type: 'relationship', relationTo: 'users', index: true },
    { name: 'endpoint', type: 'text', required: true, unique: true, index: true },
    { name: 'p256dh', type: 'text', required: true },
    { name: 'auth', type: 'text', required: true },
  ],
}
