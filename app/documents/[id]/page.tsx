import {Detail} from '@/components/phase2-catalog'
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){const p=await searchParams;return <Detail id={(await params).id} from={typeof p.from==='string'?p.from:undefined}/>}
