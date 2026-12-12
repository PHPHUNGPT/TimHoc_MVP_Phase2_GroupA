import {RequireUser} from '@/components/auth'
import {JournalList} from '@/components/phase2-journal'
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const p=await searchParams;return <RequireUser><JournalList keyword={typeof p.keyword==='string'?p.keyword:''} saved={p.saved==='1'}/></RequireUser>}
