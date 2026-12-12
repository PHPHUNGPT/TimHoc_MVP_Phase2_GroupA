import type { Metadata, Viewport } from 'next'
import { SiteHeader, SiteFooter } from '@/components/site-header'
import {AuthProvider} from '@/components/auth'
import './globals.css'
export const metadata: Metadata = { title: 'Tìm Học · MVP Phase 2 | Group A', description: 'Tìm kiếm, chia sẻ và kiểm duyệt học liệu; nhật ký và lộ trình học tập.', icons: { icon: '/icon.svg' } }
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#0f766e' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body><a className="skip" href="#main">Chuyển đến nội dung</a><AuthProvider><SiteHeader/><main id="main">{children}</main><SiteFooter/></AuthProvider></body></html>
}
