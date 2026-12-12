import {RequireUser} from '@/components/auth'
import {Upload} from '@/components/phase2-contributions'
export default function Page(){return <RequireUser><Upload/></RequireUser>}
