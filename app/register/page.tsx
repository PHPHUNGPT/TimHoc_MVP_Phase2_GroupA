import {AccountForm} from '@/components/auth'
export const metadata={referrer:'no-referrer' as const}
export default async function Page({searchParams}:{searchParams:Promise<{next?:string;token?:string}>}){const p=await searchParams;return <AccountForm mode="register" next={typeof p.next==='string'?p.next:undefined} token={typeof p.token==='string'?p.token:undefined}/>}
