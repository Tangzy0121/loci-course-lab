import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { App } from './App'
import { PrototypeProvider } from './PrototypeContext'
import { OriginalReader } from '../components/workspace/OriginalReader'
import { COURSE_EDITION } from '../data/courseEdition'
import { mockProjects } from '../data/mockData'
import { CreateProjectPage } from '../pages/CreateProjectPage'
import { PlanPage } from '../pages/PlanPage'
import { SettingsPage } from '../pages/SettingsPage'

describe('course edition packaging', () => {
  it('identifies the existing app as a course prototype', () => {
    const html = renderToStaticMarkup(<PrototypeProvider><App /></PrototypeProvider>)
    expect(html).toContain(COURSE_EDITION.shortLabel)
    expect(html).toContain(COURSE_EDITION.disclosure)
  })

  it('explains the delivery scope without personal information', () => {
    const html = renderToStaticMarkup(<SettingsPage />)
    expect(html).toContain(COURSE_EDITION.title)
    expect(html).toContain(COURSE_EDITION.course)
    expect(html).toContain('使用预置演示数据')
    expect(html).not.toMatch(/\b\d{10}\b/u)
  })

  it('does not imply that selecting a file reads or generates real content', () => {
    const source = renderToStaticMarkup(<PrototypeProvider><CreateProjectPage /></PrototypeProvider>)
    const plan = renderToStaticMarkup(<PrototypeProvider><PlanPage /></PrototypeProvider>)
    expect(source).toContain('不读取或上传正文')
    expect(plan).toContain('不生成真实章节')
    expect(plan).toContain('确认并查看演示')
  })

  it('labels original excerpts as demonstrations and disables the unavailable file action', () => {
    const project = mockProjects[0]
    const html = renderToStaticMarkup(<OriginalReader project={project} />)
    expect(html).toContain('演示摘录')
    expect(html).toContain('原文件未接入')
    expect(html).toContain('disabled')
  })
})
