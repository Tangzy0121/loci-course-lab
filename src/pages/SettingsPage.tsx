import { PageHeader } from '../components/shell/PageHeader'
import { Icon } from '../components/ui/Icon'
import { COURSE_EDITION } from '../data/courseEdition'
import {
  DEPTH_CHOICES,
  useLocalPrefs,
  writeLearningDepth,
  writeSourceHints,
  type DepthChoice,
} from '../data/localPrefs'

export function SettingsPage() {
  const prefs = useLocalPrefs()

  const cycleLearningMode = () => {
    const current = DEPTH_CHOICES.indexOf(prefs.depth)
    const next: DepthChoice = DEPTH_CHOICES[(current + 1) % DEPTH_CHOICES.length]
    writeLearningDepth(next)
  }

  return (
    <section className="page page--settings">
      <PageHeader eyebrow="偏好" title="设置" description="调整默认学习方式与阅读提醒。" />

      <section className="preference-section" aria-labelledby="learning-preferences-title">
        <header>
          <p className="eyebrow">学习</p>
          <h2 id="learning-preferences-title">默认方式</h2>
        </header>
        <div className="preference-list">
          <button className="preference-row" type="button" onClick={cycleLearningMode}>
            <span><strong>学习深度</strong><small>新项目会优先使用这项设置</small></span>
            <em>{prefs.depth}</em>
            <Icon name="chevron" size={16} />
          </button>
          <div className="preference-row">
            <span><strong>系统复习提醒</strong><small>当前未启用。应用内消息会保留生成与资料状态。</small></span>
            <em>未启用</em>
          </div>
          <div className="preference-row">
            <span><strong>来源提示</strong><small>在解释与判断旁保留资料定位</small></span>
            <button className="switch-control" type="button" role="switch" aria-checked={prefs.sourceHints} aria-label="来源提示" onClick={() => writeSourceHints(!prefs.sourceHints)}><i /></button>
          </div>
        </div>
      </section>

      <p className="prototype-disclosure">学习深度与来源提示保存在本机浏览器并即时生效：新项目会默认沿用这里的深度，对话中的来源定位按开关显示。系统提醒尚未接通。</p>

      <section className="preference-section course-edition-panel" aria-labelledby="course-edition-title">
        <header>
          <p className="eyebrow">课程版说明</p>
          <h2 id="course-edition-title">{COURSE_EDITION.title}</h2>
        </header>
        <p className="prototype-disclosure">{COURSE_EDITION.disclosure}</p>
        <p className="prototype-disclosure">{COURSE_EDITION.course} · {COURSE_EDITION.year}</p>
      </section>
    </section>
  )
}
