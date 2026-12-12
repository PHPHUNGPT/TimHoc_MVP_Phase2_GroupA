import {RequireUser} from '@/components/auth'
import {StatusView} from '@/components/phase2-contributions'
export default function Page(){return <RequireUser><StatusView/></RequireUser>}
