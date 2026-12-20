import { useState, type CSSProperties } from 'react'

import { projectStatusLabel } from '../../data/mockData'
import type { LearningProject } from '../../types/product'
import { Icon } from '../ui/Icon'

interface ProjectRowProps {
  project: LearningProject
  onOpen: () => void
  onArchive: () => void
  onDelete: () => void
}

function createdDateLabel(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '创建日期未记录'
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日创建`
}

export function ProjectRow({ project, onOpen, onArchive, onDelete }: ProjectRowProps) {
  const [flipped, setFlipped] = useState(false)
  const themeStyle = { '--project-theme': `var(--book-${project.themeColorId})` } as CSSProperties
  const requestDelete = () => {
    if (window.confirm(`删除「${project.shortTitle ?? project.title}」？这本书将从学习库移除。`)) onDelete()
  }

  return (
    <article className={`project-row${flipped ? ' project-row--flipped' : ''}`} style={themeStyle}>
      <div className="project-row__card">
        <div className="project-row__face project-row__front">
          <button type="button" className="project-row__main" onClick={onOpen}>
            <span className="project-row__date">{createdDateLabel(project.createdAt)}</span>
            <strong>{project.shortTitle ?? project.title}</strong>
            <span className="project-row__status"><i aria-hidden="true" />{projectStatusLabel(project.status)}</span>
          </button>
          <span className="project-row__corner" aria-hidden="true" />
          <button type="button" className="project-row__more" aria-label={`${project.title}管理操作`} onClick={() => setFlipped(true)}><Icon name="more" size={18} /></button>
        </div>
        <div className="project-row__face project-row__back">
          <p>管理书籍</p>
          <strong>{project.shortTitle ?? project.title}</strong>
          <div className="project-row__manage">
            <button type="button" onClick={onArchive}>{project.status === 'archived' ? '取消归档' : '归档'}</button>
            <button type="button" className="project-row__delete" onClick={requestDelete}>删除</button>
          </div>
          <button type="button" className="project-row__more" aria-label={`${project.title}返回书封`} onClick={() => setFlipped(false)}><Icon name="more" size={18} /></button>
        </div>
      </div>
    </article>
  )
}
