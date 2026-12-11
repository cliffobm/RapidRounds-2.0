import {beforeEach,describe,expect,it,vi} from 'vitest'
import {NextRequest} from 'next/server'
const mock=vi.hoisted(()=>({identity:vi.fn(),enabled:true,rpc:vi.fn(),rows:[] as unknown[]}))
vi.mock('@/lib/learning/server',()=>({learningIdentity:mock.identity}))
vi.mock('@/lib/learning/review-cloud-flags',()=>({reviewLearningSyncEnabled:()=>mock.enabled}))
import {GET,POST} from './route'
import {newRemediationSession} from '@/lib/learning/remediation-pathway'
import {setLearnerScope} from '@/lib/learning/storage'
const owner='10000000-0000-4000-8000-000000000001'
function body() {
  return {expectedOwner:owner,operationId:'20000000-0000-4000-8000-000000000001',
    packId:'medication-safety',version:0,action:'advance',
    envelope:{formatVersion:1,packId:'medication-safety',
      activeRaw:JSON.stringify(newRemediationSession('medication-safety')),archives:[]}}
}
function req(value:unknown,origin='https://review.example') {
  return new NextRequest('https://review.example/api/review-progress',{method:'POST',
    headers:{origin,'content-type':'application/json'},body:JSON.stringify(value)})
}
beforeEach(()=>{
  vi.clearAllMocks();setLearnerScope(owner);mock.enabled=true;mock.rows=[]
  mock.identity.mockResolvedValue({user:{id:owner},status:200,client:{
    from:()=>({select:()=>({eq:()=>({limit:async()=>({data:mock.rows,error:null})})})}),
    rpc:mock.rpc}})
  mock.rpc.mockImplementation(async(_name,input)=>({data:{owner,saved:true,record:{
    packId:input.pack_id,version:1,envelope:input.candidate}},error:null}))
})
describe('private review cloud API',()=>{
  it('fails closed with the release off before reading identity or touching the database',async()=>{
    mock.enabled=false
    expect((await GET()).status).toBe(503)
    expect((await POST(req(body()))).status).toBe(503)
    expect(mock.identity).not.toHaveBeenCalled()
  })
  it('requires same-origin and verified account ownership before mutation',async()=>{
    expect((await POST(req(body(),'https://other.example'))).status).toBe(403)
    expect(mock.identity).not.toHaveBeenCalled()
    const input=body();input.expectedOwner='other'
    expect((await POST(req(input))).status).toBe(409)
    expect(mock.rpc).not.toHaveBeenCalled()
    for(const status of [401,403,503]){
      mock.identity.mockResolvedValue({client:null,user:null,status})
      expect((await GET()).status).toBe(status)
    }
  })
  it('rejects anonymous, wrong-pack and malformed current session payloads',async()=>{
    const input=body()
    input.envelope.activeRaw=JSON.stringify({...JSON.parse(input.envelope.activeRaw),ownerId:null})
    expect((await POST(req(input))).status).toBe(400)
    const wrong=body();wrong.envelope.packId='renal-metabolic'
    expect((await POST(req(wrong))).status).toBe(400)
    const invalid=body();const session=JSON.parse(invalid.envelope.activeRaw)
    session.answers=[{itemId:'invented',selected:'A',answeredAt:session.startedAt}]
    invalid.envelope.activeRaw=JSON.stringify(session)
    expect((await POST(req(invalid))).status).toBe(400)
    expect(mock.rpc).not.toHaveBeenCalled()
  })
  it('routes bounded historical records without regrading them and echoes the verified account',async()=>{
    const input=body();const session=JSON.parse(input.envelope.activeRaw)
    session.revision='previous-published-revision'
    input.envelope.activeRaw=' \n'+JSON.stringify(session)+'\n'
    const response=await POST(req(input))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({owner,saved:true})
    expect(mock.rpc).toHaveBeenCalledWith('rr_learning_review_apply',
      expect.objectContaining({expected_owner:owner,candidate:input.envelope,expected_version:0,requested_action:'advance'}))
  })
  it('returns canonical conflicts without claiming the losing device answers were saved',async()=>{
    mock.rpc.mockImplementation(async(_name,input)=>({data:{owner,saved:false,conflict:true,
      record:{packId:input.pack_id,version:3,envelope:input.candidate}},error:null}))
    expect(await (await POST(req(body()))).json()).toMatchObject({owner,saved:false,conflict:true,record:{version:3}})
  })
  it('does not accept a missing acknowledgement or report an unavailable database as saved',async()=>{
    mock.rpc.mockResolvedValue({data:null,error:{code:'55000'}})
    expect((await POST(req(body()))).status).toBe(503)
    mock.rpc.mockResolvedValue({data:{owner:'different',saved:true},error:null})
    expect((await POST(req(body()))).status).toBe(503)
    expect((await GET()).headers.get('cache-control')).toContain('no-store')
  })
})
