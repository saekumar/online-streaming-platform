import { currentUser } from '@clerk/nextjs'

import { db } from '@/lib/db'

type ClerkUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>

// The Clerk `user.created` webhook normally creates the DB user, but it can't
// reach localhost (or may have been missed). Create the user on first access
// so a signed-in Clerk user always has a matching DB record.
const ensureDbUser = async (self: ClerkUser & { username: string }) => {
  const existing = await db.user.findUnique({
    where: { externalUserId: self.id },
  })

  if (existing) {
    return existing
  }

  return db.user.create({
    data: {
      externalUserId: self.id,
      username: self.username,
      imageUrl: self.imageUrl,
      bio: 'Hello there',
      stream: {
        create: {
          name: `${self.username}'s stream`,
        },
      },
    },
  })
}

export const getSelf = async () => {
  const self = await currentUser()

  if (!self || !self.username) {
    throw new Error('Unauthorized')
  }

  return ensureDbUser({ ...self, username: self.username })
}

export const getSelfByUsername = async (username: string) => {
  const self = await currentUser()

  if (!self || !self.username) {
    throw new Error('Unauthorized')
  }

  if (self.username !== username) {
    throw new Error('Unauthorized')
  }

  return ensureDbUser({ ...self, username: self.username })
}
