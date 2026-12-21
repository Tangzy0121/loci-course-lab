import type { ReactNode } from 'react'

import { usePrototype } from '../../app/PrototypeContext'
import { COURSE_EDITION } from '../../data/courseEdition'
import { ChatPanel } from '../overlays/ChatPanel'
import { MobileIdentity } from './MobileIdentity'

const primaryScreens = new Set(['today', 'library', 'settings', 'account'])

export function AppShell({ children }: { children: ReactNode }) {
  const { state } = usePrototype()
  const showIdentity = primaryScreens.has(state.screen)

  return (
    <div className={`prototype-shell ${showIdentity ? '' : 'prototype-shell--immersive'} ${state.screen === 'plan' ? 'prototype-shell--action-bar' : ''}`}>
      {showIdentity && <MobileIdentity />}
      {showIdentity && <span className="course-edition-badge" title={COURSE_EDITION.disclosure}>{COURSE_EDITION.shortLabel}</span>}
      <main className="app-content" id="main-content">{children}</main>
      <ChatPanel />
    </div>
  )
}
