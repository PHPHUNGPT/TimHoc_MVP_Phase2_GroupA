import {RequireUser} from '@/components/auth'
import {JournalForm} from '@/components/phase2-journal'
export default async function Page({params}:{params:Promise<{id:string}>}){return <RequireUser><JournalForm id={(await params).id}/></RequireUser>}
