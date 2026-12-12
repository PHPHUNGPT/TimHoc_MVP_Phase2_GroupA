import {Roadmap} from '@/components/phase2-catalog'
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const p=await searchParams;return <Roadmap initial={typeof p.courseCode==='string'?p.courseCode:''} from={typeof p.from==='string'?p.from:undefined}/>}
