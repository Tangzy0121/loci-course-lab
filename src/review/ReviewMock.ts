import type { Chapter, LearningProject } from '../types/product'

export interface MockQuestion { id: string; question: string; options: string[]; answer: number; feedback: string }
export interface MockBatch { id: string; chapterId: string; title: string; status: 'generating' | 'ready' | 'failed'; questions: MockQuestion[] }
export interface MockSession { batchId: string; questions: MockQuestion[]; answers: Record<string, number> }
interface Snapshot { batches: MockBatch[]; session: MockSession | null; history: MockSession[]; generating: boolean }

/** 仅演示页面状态，随 Provider 保留；不调用服务端，也不改学习正文。 */
export class ReviewMock {
  private value: Snapshot = { batches: [], session: null, history: [], generating: false }
  private listeners = new Set<() => void>()
  private sequence = 0
  snapshot = () => this.value
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  private publish(value: Snapshot) { this.value = value; this.listeners.forEach((listener) => listener()) }
  async generate(project: LearningProject, chapter: Chapter, fail: boolean, newBatch: boolean) {
    if (this.value.generating || chapter.taskState !== 'ready') return
    const matching = this.value.batches.filter((batch) => batch.chapterId === chapter.id)
    const previous = matching[matching.length - 1]
    const id = !newBatch && previous?.status === 'failed' ? previous.id : `mock-batch-${++this.sequence}`
    const batch: MockBatch = { id, chapterId: chapter.id, title: chapter.title, status: 'generating', questions: [] }
    this.publish({ ...this.value, generating: true, batches: [...this.value.batches.filter((entry) => entry.id !== id), batch] })
    await new Promise<void>((resolve) => setTimeout(resolve, 600))
    const concepts = project.concepts.filter((concept) => concept.chapterIds.includes(chapter.id)).slice(0, 5)
    const questions: MockQuestion[] = concepts.map((concept, index) => ({
      id: `${id}:q${index + 1}`, question: `哪项符合「${concept.label}」的讲解？`,
      options: [concept.definition, '所有情境都适用，无需条件', '只凭阅读次数就能确认理解', '可以忽略资料中的限制'],
      answer: 0, feedback: concept.definition,
    }))
    if (!questions.length) questions.push({ id: `${id}:q1`, question: '本章确认的讲解目标是什么？',
      options: [chapter.objective, '仅统计阅读次数', '跳过原文依据', '自动确认全部掌握'], answer: 0, feedback: chapter.objective })
    this.publish({ ...this.value, generating: false, batches: this.value.batches.map((entry) => entry.id === id
      ? { ...batch, status: fail ? 'failed' : 'ready', questions: fail ? [] : questions } : entry) })
  }
  open(batch: MockBatch) {
    if (batch.status !== 'ready' || this.value.session?.questions.some((question) => this.value.session?.answers[question.id] === undefined)) return
    const previous = this.value.session
    this.publish({ ...this.value, history: previous ? [...this.value.history, structuredClone(previous)] : this.value.history,
      session: { batchId: batch.id, questions: structuredClone(batch.questions), answers: {} } })
  }
  submit(questionId: string, answer: number) {
    const session = this.value.session
    if (!session || !session.questions.some((question) => question.id === questionId) || session.answers[questionId] !== undefined) return
    this.publish({ ...this.value, session: { ...session, answers: { ...session.answers, [questionId]: answer } } })
  }
}
export class ReviewMockStore {
  private contexts = new Map<string, ReviewMock>()
  context(projectId: string) {
    let context = this.contexts.get(projectId)
    if (!context) { context = new ReviewMock(); this.contexts.set(projectId, context) }
    return context
  }
}
