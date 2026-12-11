import { afterEach, describe, expect, it, vi } from 'vitest'
const config=vi.hoisted(()=>({url:'https://ztjudfbsvwqnmqqgkknn.supabase.co'}))
vi.mock('@/lib/env',()=>({SUPABASE_CONFIG:config}))
afterEach(()=>{vi.unstubAllEnvs();vi.resetModules()})
describe('isolated cloud review release flags',()=>{
  it('requires both exact flags on the server and the pinned isolated origin',async()=>{
    for(const [server,client] of [['',''],['true',''],['','true'],['true','true']]){
      vi.resetModules();vi.stubEnv('RR_REVIEW_LEARNING_SYNC',server)
      vi.stubEnv('NEXT_PUBLIC_RR_REVIEW_LEARNING_SYNC',client)
      config.url='https://ztjudfbsvwqnmqqgkknn.supabase.co'
      const flags=await import('./review-cloud-flags')
      expect(flags.reviewLearningSyncEnabled()).toBe(server==='true'&&client==='true')
    }
    for(const url of ['https://another.supabase.co','https://ztjudfbsvwqnmqqgkknn.supabase.co/extra',
      'https://user@ztjudfbsvwqnmqqgkknn.supabase.co','https://ztjudfbsvwqnmqqgkknn.supabase.co?x=1']){
      vi.resetModules();config.url=url
      expect((await import('./review-cloud-flags')).reviewLearningSyncEnabled()).toBe(false)
    }
  })
})
