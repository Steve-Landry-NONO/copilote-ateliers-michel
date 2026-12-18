import { prisma } from '../db'
import type { CacheIaStore } from './releve'

export const cachePrisma: CacheIaStore = {
  async lire(cle) { return (await prisma.cacheIa.findUnique({ where: { cle } }))?.reponse ?? null },
  async ecrire(cle, v) { await prisma.cacheIa.upsert({ where: { cle }, create: { cle, reponse: v as object }, update: { reponse: v as object } }) },
}
