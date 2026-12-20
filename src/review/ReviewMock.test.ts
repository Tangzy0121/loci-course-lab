import { describe, expect, it, vi } from 'vitest'
import { ReviewMock } from './ReviewMock'
import { mockProjects } from '../data/mockData'

describe('review prototype continuity', () => {
  it('keeps body and active answers when a new batch is generated', async () => {
    vi.useFakeTimers()
    try {
      const project = mockProjects[0]
      const chapter = project.chapters.find((entry) => entry.taskState === 'ready')!
      const before = JSON.stringify(project)
      const store = new ReviewMock()
      const first = store.generate(project, chapter, false, true)
      await vi.runAllTimersAsync(); await first
      store.open(store.snapshot().batches[0])
      const firstSession = store.snapshot().session
      const second = store.generate(project, chapter, false, true)
      await vi.runAllTimersAsync(); await second
      expect(store.snapshot().batches).toHaveLength(2)
      store.open(store.snapshot().batches[1])
      expect(store.snapshot().session).toBe(firstSession)
      const question = firstSession!.questions[0]
      store.submit(question.id, 0); store.submit(question.id, 1)
      expect(store.snapshot().session!.answers[question.id]).toBe(0)
      firstSession!.questions.forEach((entry) => store.submit(entry.id, 0))
      store.open(store.snapshot().batches[1])
      expect(store.snapshot().history[0].answers[question.id]).toBe(0)
      expect(store.snapshot().history[0].questions[0].id).toBe(question.id)
      expect(JSON.stringify(project)).toBe(before)
    } finally { vi.useRealTimers() }
  })
  it('retries the failed logical batch without creating another row', async () => {
    vi.useFakeTimers()
    try {
      const project = mockProjects[0]
      const chapter = project.chapters.find((entry) => entry.taskState === 'ready')!
      const store = new ReviewMock()
      const failed = store.generate(project, chapter, true, false)
      await vi.runAllTimersAsync(); await failed
      const id = store.snapshot().batches[0].id
      const retry = store.generate(project, chapter, false, false)
      await vi.runAllTimersAsync(); await retry
      expect(store.snapshot().batches).toHaveLength(1)
      expect(store.snapshot().batches[0]).toMatchObject({ id, status: 'ready' })
    } finally { vi.useRealTimers() }
  })
})
