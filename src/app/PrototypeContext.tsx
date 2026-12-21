import { createContext, useContext, useMemo, useReducer, useRef, type Dispatch, type ReactNode } from 'react'

import { mockProjects, mockRecommendations } from '../data/mockData'
import { readLearningDepth } from '../data/localPrefs'
import { ReviewMockStore } from '../review/ReviewMock'
import type {
  ChatMessage,
  ChatScope,
  CreateDraft,
  LearningProject,
  PrimaryDestination,
  ProjectFilter,
  Recommendation,
  Screen,
} from '../types/product'

interface ChatSnapshot { messages: ChatMessage[]; draft: string; selection: string }

interface PrototypeState {
  screen: Screen
  destination: PrimaryDestination
  projects: LearningProject[]
  activeProjectId: string
  activeChapterId: string
  projectFilter: ProjectFilter
  recommendationIndex: number
  dismissedNoticeIds: string[]
  createDraft: CreateDraft
  chapterMenuOpen: boolean
  chat: {
    open: boolean
    scope: ChatScope
    label: string
    messages: ChatMessage[]
    draft: string
    selection: string
    key: string
  }
  chatHistory: Record<string, ChatSnapshot>
  workspaceMode: 'book' | 'original'
  originalAnchorId: string | null
}

type Action =
  | { type: 'navigate'; destination: PrimaryDestination }
  | { type: 'screen'; screen: Screen }
  | { type: 'open_project'; projectId: string }
  | { type: 'open_workspace'; projectId?: string; chapterId?: string }
  | { type: 'set_chapter'; chapterId: string }
  | { type: 'set_filter'; filter: ProjectFilter }
  | { type: 'set_project_archived'; projectId: string; archived: boolean }
  | { type: 'delete_project'; projectId: string }
  | { type: 'rotate_recommendation' }
  | { type: 'dismiss_notice'; noticeId: string }
  | { type: 'patch_draft'; patch: Partial<CreateDraft> }
  | { type: 'create_plan' }
  | { type: 'update_plan'; project: LearningProject }
  | { type: 'confirm_plan' }
  | { type: 'retry_project' }
  | { type: 'toggle_chapters'; open?: boolean }
  | { type: 'open_chat'; scope: ChatScope; label: string; selection?: string }
  | { type: 'close_chat' }
  | { type: 'chat_draft'; value: string }
  | { type: 'clear_chat_selection' }
  | { type: 'send_chat'; body: string }
  | { type: 'show_book' }
  | { type: 'show_original'; anchorId?: string }

const initialMessages: ChatMessage[] = [
  {
    id: 'chat-welcome',
    role: 'assistant',
    body: '我会结合当前学习书和章节回答，并给出资料依据。你也可以选中正文后提问。',
  },
]

const initialState: PrototypeState = {
  screen: 'today',
  destination: 'today',
  projects: mockProjects,
  activeProjectId: 'project-ml',
  activeChapterId: 'chapter-loss',
  projectFilter: 'active',
  recommendationIndex: 0,
  dismissedNoticeIds: [],
  createDraft: { file: null, goal: '', level: '入门', depth: readLearningDepth(), themeColorId: 'mustard' },
  chapterMenuOpen: false,
  chat: { open: false, scope: 'learning_overview', label: '学习概况', messages: initialMessages, draft: '', selection: '', key: 'overview' },
  chatHistory: {},
  workspaceMode: 'book',
  originalAnchorId: null,
}

function targetScreen(project: LearningProject): Screen {
  if (project.status === 'draft') return 'create'
  if (project.status === 'plan_ready') return 'plan'
  if (project.status === 'blocked' || project.status === 'preparing' || project.status === 'archived') return 'overview'
  if (project.status === 'completed') return 'summary'
  return 'workspace'
}

function planFromDraft(state: PrototypeState): LearningProject {
  const template = structuredClone(state.projects.find((project) => project.id === 'project-hcai') ?? state.projects[0])
  const file = state.createDraft.file
  const title = file?.name.replace(/\.(pdf|md|markdown|docx)$/iu, '') || '新的学习项目'
  return {
    ...template,
    id: 'project-new',
    createdAt: new Date().toISOString(),
    themeColorId: state.createDraft.themeColorId,
    title,
    goal: state.createDraft.goal || '理解这份资料的核心框架，并能在真实问题中应用。',
    level: state.createDraft.level,
    depth: state.createDraft.depth,
    status: 'plan_ready',
    lastStudiedLabel: '刚刚',
    source: {
      id: 'doc-new',
      name: file?.name ?? '示例学习资料.pdf',
      format: file?.format ?? 'PDF',
      size: file?.size ?? '2.4 MB',
      units: file?.format === 'Markdown' ? '9 节' : '18 页',
    },
    notice: undefined,
  }
}

function reducer(state: PrototypeState, action: Action): PrototypeState {
  switch (action.type) {
    case 'navigate':
      return { ...state, destination: action.destination, screen: action.destination, chapterMenuOpen: false }
    case 'screen': {
      // 新建项目(无草稿文件)套用设置页「学习深度」作默认值;已有草稿不动。
      const createDraft = action.screen === 'create' && state.createDraft.file === null
        ? { ...state.createDraft, depth: readLearningDepth() }
        : state.createDraft
      return { ...state, screen: action.screen, chapterMenuOpen: false, createDraft }
    }
    case 'open_project': {
      const project = state.projects.find((entry) => entry.id === action.projectId)
      if (!project) return state
      return {
        ...state,
        activeProjectId: project.id,
        activeChapterId: project.lastChapterId,
        screen: targetScreen(project),
        chapterMenuOpen: false,
        createDraft: project.status === 'draft'
          ? { file: { name: project.source.name, format: project.source.format, size: project.source.size }, goal: '', level: project.level, depth: project.depth, themeColorId: project.themeColorId }
          : state.createDraft,
      }
    }
    case 'open_workspace': {
      const project = state.projects.find((entry) => entry.id === (action.projectId ?? state.activeProjectId))
      if (!project) return state
      return {
        ...state,
        activeProjectId: project.id,
        activeChapterId: action.chapterId ?? project.lastChapterId,
        screen: 'workspace',
        chapterMenuOpen: false,
        workspaceMode: 'book',
        originalAnchorId: null,
      }
    }
    case 'set_chapter':
      return { ...state, activeChapterId: action.chapterId, chapterMenuOpen: false,
        projects: state.projects.map(project => project.id === state.activeProjectId ? { ...project, lastChapterId: action.chapterId } : project) }
    case 'set_filter':
      return { ...state, projectFilter: action.filter }
    case 'set_project_archived':
      return {
        ...state,
        projects: state.projects.map((project) => project.id === action.projectId
          ? { ...project, status: action.archived ? 'archived' as const : 'active' as const }
          : project),
      }
    case 'delete_project':
      return { ...state, projects: state.projects.filter((project) => project.id !== action.projectId) }
    case 'rotate_recommendation':
      return { ...state, recommendationIndex: (state.recommendationIndex + 1) % mockRecommendations.length }
    case 'dismiss_notice':
      return { ...state, dismissedNoticeIds: [...state.dismissedNoticeIds, action.noticeId] }
    case 'patch_draft':
      return { ...state, createDraft: { ...state.createDraft, ...action.patch } }
    case 'create_plan': {
      const project = planFromDraft(state)
      const projects = [project, ...state.projects.filter((entry) => entry.id !== project.id)]
      return { ...state, projects, activeProjectId: project.id, activeChapterId: project.lastChapterId, screen: 'plan' }
    }
    case 'update_plan':
      return { ...state, projects: state.projects.map((project) => project.id === action.project.id ? action.project : project) }
    case 'confirm_plan': {
      const projects = state.projects.map((project) => {
        if (project.id !== state.activeProjectId) return project
        return {
          ...project,
          status: 'active' as const,
          notice: { id: `notice-${project.id}`, tone: 'info' as const, title: '演示学习书已就绪', detail: '本课程版使用预置内容展示阅读与复习流程，不生成真实章节。', actionLabel: '开始阅读' },
          chapters: project.chapters.map((chapter, index) => ({ ...chapter, taskState: index === 0 ? 'ready' as const : index === 1 ? 'running' as const : 'pending' as const })),
        }
      })
      const project = projects.find((entry) => entry.id === state.activeProjectId)!
      return { ...state, projects, activeChapterId: project.chapters[0].id, screen: 'workspace' }
    }
    case 'retry_project':
      return {
        ...state,
        projects: state.projects.map((project) => project.id === state.activeProjectId
          ? {
              ...project,
              status: 'active' as const,
              notice: { id: `retry-${project.id}`, tone: 'info' as const, title: '正在从失败章节继续', detail: '已有章节和学习记录保持不变。完成后会在学习库提示。', actionLabel: '阅读已有章节' },
              chapters: project.chapters.map((chapter) => chapter.taskState === 'failed' ? { ...chapter, taskState: 'running' as const } : chapter),
            }
          : project),
      }
    case 'toggle_chapters':
      return { ...state, chapterMenuOpen: action.open ?? !state.chapterMenuOpen }
    case 'open_chat': {
      const key = JSON.stringify([state.activeProjectId, action.scope, action.scope === 'chapter' ? state.activeChapterId : ''])
      const history = { ...state.chatHistory, [state.chat.key]: { messages: state.chat.messages, draft: state.chat.draft, selection: state.chat.selection } }
      const saved = history[key] ?? { messages: initialMessages, draft: '', selection: '' }
      return { ...state, chatHistory: history, chat: { open: true, scope: action.scope, label: action.label, key, ...saved, selection: action.selection || saved.selection } }
    }
    case 'chat_draft':
      return { ...state, chat: { ...state.chat, draft: action.value } }
    case 'clear_chat_selection':
      return { ...state, chat: { ...state.chat, selection: '' } }
    case 'close_chat':
      return { ...state, chat: { ...state.chat, open: false } }
    case 'send_chat': {
      const userMessage: ChatMessage = { id: `user-${Date.now()}`, role: 'user', body: state.chat.selection ? `选中的正文：${state.chat.selection}\n\n问题：${action.body}` : action.body }
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        body: '原型演示，未连接学习助手服务。正式客户端会基于当前书和章节回答。',
      }
      return { ...state, chat: { ...state.chat, messages: [...state.chat.messages, userMessage, assistantMessage], draft: '', selection: '' } }
    }
    case 'show_book':
      return { ...state, workspaceMode: 'book', originalAnchorId: null }
    case 'show_original':
      return {
        ...state,
        workspaceMode: 'original',
        originalAnchorId: action.anchorId ?? null,
      }
  }
}

interface PrototypeContextValue {
  state: PrototypeState
  activeProject: LearningProject
  activeRecommendation: Recommendation
  dispatch: Dispatch<Action>
  readingPositions: Map<string, number>
  reviewMocks: ReviewMockStore
}

const PrototypeContext = createContext<PrototypeContextValue | null>(null)

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const readingPositions = useRef(new Map<string, number>()).current
  const reviewMocks = useRef(new ReviewMockStore()).current
  const activeProject = state.projects.find((project) => project.id === state.activeProjectId) ?? state.projects[0]
  const activeRecommendation = mockRecommendations[state.recommendationIndex]
  const value = useMemo(() => ({ state, activeProject, activeRecommendation, dispatch, readingPositions, reviewMocks }), [state, activeProject, activeRecommendation, readingPositions, reviewMocks])
  return <PrototypeContext.Provider value={value}>{children}</PrototypeContext.Provider>
}

export function usePrototype(): PrototypeContextValue {
  const value = useContext(PrototypeContext)
  if (!value) throw new Error('usePrototype must be used inside PrototypeProvider')
  return value
}
