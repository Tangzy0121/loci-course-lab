import { useRef, useState, type UIEvent } from 'react'

import { usePrototype } from '../app/PrototypeContext'
import { PageHeader } from '../components/shell/PageHeader'
import { Icon } from '../components/ui/Icon'
import { mockRecommendations } from '../data/mockData'
import type { Recommendation } from '../types/product'

const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function greetingForHour(hour: number) {
  if (hour >= 5 && hour < 11) return '早上好'
  if (hour >= 11 && hour < 14) return '中午好'
  if (hour >= 14 && hour < 18) return '下午好'
  return '晚上好'
}

export function TodayPage() {
  const { state, activeRecommendation, dispatch } = usePrototype()
  const trackRef = useRef<HTMLDivElement>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const recommendations = [activeRecommendation, ...mockRecommendations.filter((item) => item.id !== activeRecommendation.id)]
  const now = new Date()

  const execute = (recommendation: Recommendation) => {
    if (!recommendation.projectId) return
    if (recommendation.kind === 'review') {
      dispatch({ type: 'open_project', projectId: recommendation.projectId })
      dispatch({ type: 'screen', screen: 'review' })
      return
    }
    const project = state.projects.find((entry) => entry.id === recommendation.projectId)
    const chapterId = project?.chapters.find((chapter) => !chapter.read && chapter.taskState === 'ready')?.id
    dispatch({ type: 'open_workspace', projectId: recommendation.projectId, chapterId })
  }

  const updateSelectedCard = (event: UIEvent<HTMLDivElement>) => {
    const track = event.currentTarget
    const viewportCenter = track.scrollLeft + track.clientWidth / 2
    const cards = Array.from(track.children) as HTMLElement[]
    const closestIndex = cards.reduce((closest, card, index) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2
      const closestCard = cards[closest]
      const closestCenter = closestCard.offsetLeft + closestCard.offsetWidth / 2
      return Math.abs(cardCenter - viewportCenter) < Math.abs(closestCenter - viewportCenter) ? index : closest
    }, 0)
    setSelectedIndex(closestIndex)
  }

  const selectCard = (index: number) => {
    const card = trackRef.current?.children[index] as HTMLElement | undefined
    card?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }

  return (
    <div className="page page--today">
      <PageHeader eyebrow={`${now.getMonth() + 1} 月 ${now.getDate()} 日 · ${weekdays[now.getDay()]}`} title={greetingForHour(now.getHours())} />

      <section className="card-carousel" aria-label="今日学习推荐">
        <div ref={trackRef} className="card-carousel__track" onScroll={updateSelectedCard}>
          {recommendations.map((recommendation, index) => (
            <button key={recommendation.id} className={`recommendation-hero recommendation-hero--${recommendation.kind}`} type="button" aria-label={`${index + 1} / ${recommendations.length}，${recommendation.eyebrow}，${recommendation.title}，点击进入`} aria-current={selectedIndex === index ? 'true' : undefined} onClick={() => execute(recommendation)}>
              <div className="recommendation-hero__meta"><span>{recommendation.eyebrow}</span><span><Icon name="clock" size={15} />约 {recommendation.estimatedMinutes} 分钟</span></div>
              <h2>{recommendation.title}</h2>
              <p>{recommendation.reason}</p>
              <span className="recommendation-hero__project">{recommendation.projectLabel}</span>
            </button>
          ))}
        </div>

        {recommendations.length > 1 && <footer className="card-carousel__pagination"><span>左右滑动切换推荐</span><div>{recommendations.map((recommendation, index) => <button key={recommendation.id} type="button" aria-label={`查看目标 ${index + 1}`} aria-current={selectedIndex === index ? 'true' : undefined} onClick={() => selectCard(index)} />)}</div></footer>}
      </section>
    </div>
  )
}
