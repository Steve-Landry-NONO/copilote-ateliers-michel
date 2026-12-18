import { route } from '@/lib/api'
import { briefDuMatin } from '@/lib/dossiers'

/** Brief du matin (`brief()` + `reminders7()`), limité au portefeuille visible. */
export async function GET() {
  return route(async (s, db) => ({ sections: await briefDuMatin(db, s) }))
}
