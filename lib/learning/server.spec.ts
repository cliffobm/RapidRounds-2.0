import { beforeEach, describe, expect, it, vi } from 'vitest'
const mocks=vi.hoisted(()=>({enabled:true,client:vi.fn(),legacy:vi.fn(),getUser:vi.fn(),member:vi.fn(),admitted:vi.fn()}))
vi.mock('server-only',()=>({}))
vi.mock('@/lib/feedback/server',()=>({feedbackClient:mocks.client,feedbackIdentity:mocks.legacy}))
vi.mock('@/lib/tester-enrollment',()=>({isAdmittedTester:mocks.admitted}))
vi.mock('./review-cloud-flags',()=>({reviewLearningSyncEnabled:()=>mocks.enabled}))
import {learningIdentity} from './server'
beforeEach(()=>{
  vi.clearAllMocks();mocks.enabled=true;mocks.admitted.mockReturnValue(true)
  mocks.getUser.mockResolvedValue({data:{user:{id:'owner-a',is_anonymous:false}},error:null})
  mocks.member.mockResolvedValue({data:{user_id:'owner-a',expires_at:null},error:null})
  mocks.client.mockResolvedValue({auth:{getUser:mocks.getUser},
    from:()=>({select:()=>({eq:()=>({maybeSingle:mocks.member})})})})
})
describe('learning permission is separate from feedback privileges',()=>{
  it('uses existing feedback membership when the new release is disabled',async()=>{
    mocks.enabled=false;mocks.legacy.mockResolvedValue({status:403,client:null,user:null})
    expect((await learningIdentity()).status).toBe(403)
    expect(mocks.client).not.toHaveBeenCalled()
  })
  it('admits an approved learning member without querying feedback membership or reviewer roles',async()=>{
    expect((await learningIdentity()).status).toBe(200)
    expect(mocks.legacy).not.toHaveBeenCalled()
  })
  it('rejects anonymous, unadmitted, expired or missing learning access',async()=>{
    mocks.getUser.mockResolvedValue({data:{user:{id:'a',is_anonymous:true}},error:null})
    expect((await learningIdentity()).status).toBe(401)
    mocks.getUser.mockResolvedValue({data:{user:{id:'a'}},error:null})
    mocks.admitted.mockReturnValue(false)
    expect((await learningIdentity()).status).toBe(403)
    mocks.admitted.mockReturnValue(true)
    for(const data of [null,{expires_at:'2000-01-01T00:00:00Z'}]){
      mocks.member.mockResolvedValue({data,error:null})
      expect((await learningIdentity()).status).toBe(403)
    }
    mocks.member.mockResolvedValue({data:null,error:{code:'unavailable'}})
    expect((await learningIdentity()).status).toBe(503)
  })
})
