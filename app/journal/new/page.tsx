import {RequireUser} from '@/components/auth'
import {JournalForm} from '@/components/phase2-journal'
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const p=await searchParams;const get=(k:string)=>typeof p[k]==='string'?p[k] as string:'';return <RequireUser><JournalForm keyword={get('keyword')} documentId={get('documentId')} from={get('from')}/></RequireUser>}
