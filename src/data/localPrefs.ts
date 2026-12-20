/**
 * 本机学习偏好(localStorage):设置页「学习深度」「来源提示」的真实存储,
 * 创建流默认深度与聊天来源提示都从这里读。读写失败一律回落默认值。
 */
import { useSyncExternalStore } from 'react'

const KEY_DEPTH = 'loci:learning-depth'
const KEY_SOURCE_HINTS = 'loci:source-hints'

export const DEPTH_CHOICES = ['快速理解', '系统学习', '深入掌握'] as const
export type DepthChoice = (typeof DEPTH_CHOICES)[number]
export const DEFAULT_DEPTH: DepthChoice = '系统学习'

const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function readRaw(): string {
  try {
    return `${localStorage.getItem(KEY_DEPTH) ?? ''}|${localStorage.getItem(KEY_SOURCE_HINTS) ?? ''}`
  } catch {
    return '|'
  }
}

export function readLearningDepth(): DepthChoice {
  try {
    const value = localStorage.getItem(KEY_DEPTH)
    return (DEPTH_CHOICES as readonly string[]).includes(value ?? '') ? (value as DepthChoice) : DEFAULT_DEPTH
  } catch {
    return DEFAULT_DEPTH
  }
}

export function writeLearningDepth(depth: DepthChoice): void {
  try {
    localStorage.setItem(KEY_DEPTH, depth)
  } catch {
    // 存储不可用时仅本次会话生效
  }
  emit()
}

export function readSourceHints(): boolean {
  try {
    return localStorage.getItem(KEY_SOURCE_HINTS) !== 'off'
  } catch {
    return true
  }
}

export function writeSourceHints(enabled: boolean): void {
  try {
    localStorage.setItem(KEY_SOURCE_HINTS, enabled ? 'on' : 'off')
  } catch {
    // 存储不可用时仅本次会话生效
  }
  emit()
}

/** 组件订阅偏好;返回值随设置页改动即时刷新。 */
export function useLocalPrefs(): { depth: DepthChoice; sourceHints: boolean } {
  const raw = useSyncExternalStore(subscribe, readRaw, () => '|')
  const [depthRaw, hintsRaw] = raw.split('|')
  const depth = (DEPTH_CHOICES as readonly string[]).includes(depthRaw) ? (depthRaw as DepthChoice) : DEFAULT_DEPTH
  return { depth, sourceHints: hintsRaw !== 'off' }
}
