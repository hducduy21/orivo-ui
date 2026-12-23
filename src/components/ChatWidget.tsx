import { CHAT_MAX } from '../data/projectLimits'
import { useState, useEffect, useRef, useCallback } from 'react'
import type { Client } from '@stomp/stompjs'
import { createChatClient } from '../api/stompAuth'
import { createChatOutbox, restoreFailedInput } from '../api/chatOutbox'
import type { ChatOutbox } from '../api/chatOutbox'
import { chatApi } from '../api/chat'
import type { ChatChannelResponse, ChatChannelsGrouped, ChatMessageResponse, UnreadCountResponse } from '../api/chat'
import { getSession } from '../auth/session'
import { Avatar, Ico } from './shared'
import { useAvatar } from '../hooks/useAvatar'
import { nameHue } from '../data/utils'
import { parseServerDate } from '../data/serverDate'
import { useChatWidget } from './ChatWidgetContext'
import { getDisplayLang } from '../data/displayLang'
import { makeT } from '../data/i18n'
import { channelName } from '../data/systemText'

const SOCKJS_URL = `${import.meta.env.VITE_API_BASE_URL}/ws`
const SEND_FAILED = 'Message not sent. It is back in the box, press send to try again.'

/** English UI: English month names whatever the browser locale is (US-129). */
const timeLocale = () => (getDisplayLang() === 'en' ? 'en-GB' : [])

function formatTime(iso: string) {
  return parseServerDate(iso).toLocaleTimeString(timeLocale(), { hour: '2-digit', minute: '2-digit' })
}

function SenderAvatar({ senderId, name, size = 26 }: { senderId: string; name: string; size?: number }) {
  const { src } = useAvatar(senderId)
  return <Avatar name={name} size={size} hue={nameHue(name)} src={src} />
}

const EMPTY_GROUPED: ChatChannelsGrouped = { projectChannels: [], supportChannels: [] }

function GroupHeader({
  label, count, collapsible = false, collapsed = false, onToggle,
}: {
  label: string; count: number; collapsible?: boolean; collapsed?: boolean; onToggle?: () => void
}) {
  return (
    <div
      onClick={collapsible ? onToggle : undefined}
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '10px 16px 6px',
        cursor: collapsible ? 'pointer' : 'default',
        userSelect: 'none',
      }}
    >
      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.07em', color: 'var(--app-ink3)', textTransform: 'uppercase', flex: 1 }}>
        {label}
      </span>
      <span style={{
        fontSize: 10.5, fontWeight: 600, color: 'var(--app-ink3)',
        background: 'var(--app-bg)', border: '1px solid var(--app-border)',
        borderRadius: 10, padding: '1px 6px', lineHeight: 1.6,
      }}>
        {count}
      </span>
      {collapsible && (
        <span style={{
          fontSize: 12, color: 'var(--app-ink3)',
          transition: 'transform .2s',
          transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
          display: 'inline-block',
        }}>
          ▾
        </span>
      )}
    </div>
  )
}

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <div style={{
      background: '#FF3B30', color: '#fff',
      borderRadius: 10, padding: '1px 6px',
      fontSize: 10.5, fontWeight: 700, lineHeight: 1.6,
      minWidth: 18, textAlign: 'center', flexShrink: 0,
    }}>
      {count > 99 ? '99+' : count}
    </div>
  )
}

function ChannelRow({ ch, unreadCount, onClick }: { ch: ChatChannelResponse; unreadCount: number; onClick: () => void }) {
  const isSupport = ch.type === 'SUPPORT'
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%', textAlign: 'left',
        padding: '10px 16px',
        background: 'transparent',
        border: 'none', borderBottom: '1px solid var(--app-border)',
        cursor: 'pointer', fontFamily: 'inherit',
        display: 'flex', alignItems: 'center', gap: 12,
        transition: 'background .12s',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--app-bg)' }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
    >
      <div style={{
        width: 38, height: 38, borderRadius: 11, flexShrink: 0,
        background: isSupport
          ? 'linear-gradient(135deg, #FF6B2B22, #FF3B0011)'
          : 'linear-gradient(135deg, #2E5CFF22, #0B5FFF11)',
        border: isSupport ? '1px solid #FF6B2B33' : '1px solid #2E5CFF33',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 17, color: isSupport ? '#FF6B2B' : '#2E5CFF',
      }}>
        {isSupport ? <Ico.shield /> : <Ico.folder />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 13, fontWeight: unreadCount > 0 ? 700 : 600,
          color: 'var(--app-ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {channelName(ch.name, makeT(getDisplayLang()))}
        </div>
        {ch.lastMessageAt && (
          <div style={{ fontSize: 11, color: 'var(--app-ink3)', marginTop: 2 }}>
            {parseServerDate(ch.lastMessageAt).toLocaleString(timeLocale(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </div>
        )}
      </div>
      {unreadCount > 0
        ? <UnreadBadge count={unreadCount} />
        : <span style={{ fontSize: 16, color: 'var(--app-ink3)', flexShrink: 0 }}>›</span>}
    </button>
  )
}

/**
 * `embedded` (UI v2 shell): no floating button; the header button toggles the panel through
 * `useChatWidget` and the panel hangs under the header. Chat logic is the same.
 */
export function ChatWidget({ embedded = false }: { embedded?: boolean }) {
  const {
    open, openWidget, closeWidget, pendingProjectId, clearPendingProjectId,
    pendingChannelId, clearPendingChannelId,
  } = useChatWidget()
  const [grouped, setGrouped] = useState<ChatChannelsGrouped>(EMPTY_GROUPED)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Record<string, ChatMessageResponse[]>>({})
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({})
  const [input, setInput] = useState('')
  const [connected, setConnected] = useState(false)
  // Distinguishes first connect from a dropped socket and a client that gave up (BUG-101).
  const [everConnected, setEverConnected] = useState(false)
  const [gaveUp, setGaveUp] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [projectsCollapsed, setProjectsCollapsed] = useState(false)
  const [supportCollapsed, setSupportCollapsed] = useState(false)

  const stompRef = useRef<Client | null>(null)
  const outboxRef = useRef<ChatOutbox | null>(null)
  const subRef = useRef<{ unsubscribe: () => void } | null>(null)
  const unreadSubRef = useRef<{ unsubscribe: () => void } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Load channels when popup opens
  useEffect(() => {
    if (!open) return
    chatApi.getChannels().then(setGrouped)
  }, [open])

  // Sync unread counts from loaded channel data
  const [countsFrom, setCountsFrom] = useState(grouped)
  if (countsFrom !== grouped) {
    const counts: Record<string, number> = {}
    for (const ch of [...grouped.projectChannels, ...grouped.supportChannels]) {
      counts[ch.id] = ch.unreadCount
    }
    setCountsFrom(grouped)
    setUnreadCounts(counts)
  }

  // Connect / disconnect STOMP with popup lifecycle
  useEffect(() => {
    if (!open) return
    if (!getSession()) return

    let destroyed = false

    const outbox = createChatOutbox({
      publish: (channelId, content) =>
        client.publish({ destination: `/app/chat/${channelId}`, body: JSON.stringify({ content }) }),
      onFailed: ({ content }) => {
        if (destroyed) return
        setInput((prev) => restoreFailedInput(prev, content))
        setSendError(SEND_FAILED)
      },
    })
    const client = createChatClient(SOCKJS_URL, {
      onConnect: () => {
        if (destroyed) return
        setConnected(true)
        setEverConnected(true)
        setGaveUp(false)
      },
      onDisconnect: () => { if (!destroyed) setConnected(false) },
      onError: outbox.handleError,
      onSocketClose: outbox.handleClose,
      onStopped: () => {
        if (!destroyed) setGaveUp(true)
        outbox.handleStopped()
      },
    })
    client.activate()
    stompRef.current = client
    outboxRef.current = outbox

    return () => {
      destroyed = true
      outboxRef.current = null
      subRef.current?.unsubscribe()
      subRef.current = null
      unreadSubRef.current?.unsubscribe()
      unreadSubRef.current = null
      client.deactivate()
      stompRef.current = null
      setConnected(false)
      setEverConnected(false)
      setGaveUp(false)
    }
  }, [open])

  // Subscribe to /user/queue/unread once connected for realtime badge updates
  useEffect(() => {
    if (!connected) return
    const client = stompRef.current
    if (!client?.connected) return

    unreadSubRef.current?.unsubscribe()
    unreadSubRef.current = client.subscribe('/user/queue/unread', (frame) => {
      const update: UnreadCountResponse = JSON.parse(frame.body)
      setUnreadCounts((prev) => ({ ...prev, [update.channelId]: update.unreadCount }))
    })

    return () => {
      unreadSubRef.current?.unsubscribe()
      unreadSubRef.current = null
    }
  }, [connected])

  // Fetch history when channel changes
  useEffect(() => {
    if (activeId === null) return
    chatApi.getMessages(activeId).then((msgs) => {
      setMessages((prev) => ({ ...prev, [activeId]: [...msgs].reverse() }))
    })
  }, [activeId])

  // Subscribe to active channel topic once connected
  useEffect(() => {
    if (!connected || activeId === null) return
    const client = stompRef.current
    if (!client?.connected) return

    subRef.current?.unsubscribe()
    subRef.current = client.subscribe(`/topic/channel/${activeId}`, (frame) => {
      const msg: ChatMessageResponse = JSON.parse(frame.body)
      if (msg.senderId === getSession()?.userId) outboxRef.current?.confirm(msg.channelId, msg.content)
      setMessages((prev) => {
        const list = prev[msg.channelId] ?? []
        if (list.some((m) => m.id === msg.id)) return prev
        return { ...prev, [msg.channelId]: [...list, msg] }
      })
    })
    return () => {
      subRef.current?.unsubscribe()
      subRef.current = null
    }
  }, [connected, activeId])

  // Resend messages dropped by a TOKEN_EXPIRED rejection, after the topic is re-subscribed
  useEffect(() => {
    if (connected && stompRef.current?.connected) outboxRef.current?.flush()
  }, [connected, activeId])

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, activeId])

  const handleEnterChannel = useCallback((channelId: string) => {
    setActiveId(channelId)
    setUnreadCounts((prev) => ({ ...prev, [channelId]: 0 }))
    chatApi.markAsRead(channelId).catch(() => {})
  }, [])

  // Jump straight to a project's channel when requested from outside the widget
  useEffect(() => {
    if (!pendingProjectId) return
    const channel = grouped.projectChannels.find((ch) => ch.projectId === pendingProjectId)
    if (!channel) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot request from the context (open a project's channel); there is no render-time source to derive it from
    handleEnterChannel(channel.id)
    clearPendingProjectId()
  }, [pendingProjectId, grouped, handleEnterChannel, clearPendingProjectId])

  // Email deep link: open a conversation by id; a foreign or unknown id keeps the channel list
  useEffect(() => {
    if (!pendingChannelId || grouped === EMPTY_GROUPED) return
    const known = [...grouped.projectChannels, ...grouped.supportChannels].some(
      (ch) => ch.id === pendingChannelId,
    )
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot request from the context, same as pendingProjectId
    if (known) handleEnterChannel(pendingChannelId)
    clearPendingChannelId()
  }, [pendingChannelId, grouped, handleEnterChannel, clearPendingChannelId])

  const sendMessage = useCallback(() => {
    const text = input.trim()
    if (!text || activeId === null || !stompRef.current?.connected || !outboxRef.current) return
    outboxRef.current.send(activeId, text)
    setSendError(null)
    setInput('')
    if (inputRef.current) inputRef.current.style.height = 'auto'
    inputRef.current?.focus()
  }, [input, activeId])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const handleClose = () => {
    closeWidget()
    clearPendingChannelId()
    setActiveId(null)
  }

  const handleBack = () => setActiveId(null)

  useEffect(() => {
    if (!embedded || !open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeWidget()
        clearPendingChannelId()
        setActiveId(null)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [embedded, open, closeWidget, clearPendingChannelId])

  const allChannels = [...grouped.projectChannels, ...grouped.supportChannels]
  const activeChannel = allChannels.find((c) => c.id === activeId)
  const activeMessages = activeId !== null ? (messages[activeId] ?? []) : []
  const myId = getSession()?.userId
  const canSend = connected && !!input.trim() && activeId !== null
  const inChat = activeId !== null
  const totalUnread = Object.values(unreadCounts).reduce((sum, n) => sum + n, 0)

  return (
    <>
      {/* Floating button */}
      {!embedded && <button
        onClick={() => (open ? handleClose() : openWidget())}
        title="Chat with Orivo team"
        aria-label="Chat with Orivo team"
        style={{
          position: 'fixed', bottom: 28, right: 28, zIndex: 1000,
          width: 56, height: 56, borderRadius: 28,
          background: 'linear-gradient(180deg, #2E5CFF, #0B5FFF)',
          color: '#fff', border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22,
          boxShadow: '0 4px 16px rgba(11,95,255,.45), 0 1px 0 rgba(255,255,255,.2) inset',
          transition: 'transform .15s, box-shadow .15s',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.07)' }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = '' }}
      >
        {open
          ? <span style={{ fontSize: 20, fontWeight: 400, lineHeight: 1 }}>×</span>
          : <Ico.msg />}
        {!open && totalUnread > 0 && (
          <div style={{
            position: 'absolute', top: 0, right: 0,
            background: '#FF3B30', color: '#fff',
            borderRadius: 10, padding: '1px 5px',
            fontSize: 10, fontWeight: 700, lineHeight: 1.6,
            border: '2px solid white',
            minWidth: 18, textAlign: 'center',
          }}>
            {totalUnread > 99 ? '99+' : totalUnread}
          </div>
        )}
      </button>}

      {/* Chat popup */}
      {open && (
        // BUG-061: full width minus a 16px gutter on phones (375px), fixed 380px from `sm` up.
        <div
          data-testid="chat-panel"
          className={
            embedded
              ? 'fixed left-4 right-4 top-[72px] z-[1000] h-[min(520px,calc(100dvh-88px))] sm:left-auto sm:right-6 sm:w-[380px]'
              : 'fixed bottom-24 left-4 right-4 z-[1000] h-[min(520px,calc(100dvh-112px))] sm:left-auto sm:right-7 sm:w-[380px]'
          }
          style={{
          background: 'var(--app-surface)',
          border: '1px solid var(--app-border)',
          borderRadius: 16,
          boxShadow: '0 16px 48px rgba(0,0,0,.18), 0 2px 8px rgba(0,0,0,.08)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{
            padding: '12px 16px',
            background: 'linear-gradient(180deg, #2E5CFF, #0B5FFF)',
            color: '#fff',
            display: 'flex', alignItems: 'center', gap: 10,
            flexShrink: 0,
          }}>
            {inChat ? (
              <button
                onClick={handleBack}
                aria-label="Back to channels"
                style={{
                  width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                  background: 'rgba(255,255,255,.15)', border: 'none',
                  color: '#fff', cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, lineHeight: 1,
                }}
              >
                ‹
              </button>
            ) : (
              <Ico.msg style={{ fontSize: 18 }} />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: '-0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {inChat ? activeChannel && channelName(activeChannel.name, makeT(getDisplayLang())) : 'Orivo Chat'}
              </div>
              <div style={{ fontSize: 11, opacity: 0.75, marginTop: 1 }}>
                <span role="status">
                  {connected ? 'Connected' : gaveUp ? 'Disconnected' : everConnected ? 'Reconnecting…' : 'Connecting…'}
                </span>
              </div>
            </div>
            <button
              onClick={handleClose}
              aria-label="Close chat"
              style={{
                width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                background: 'rgba(255,255,255,.15)', border: 'none',
                color: '#fff', cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, lineHeight: 1,
              }}
            >×</button>
          </div>

          {/* Body */}
          {!inChat ? (
            /* Channel list view */
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {allChannels.length === 0 && (
                <div style={{ fontSize: 13, color: 'var(--app-ink3)', padding: '32px 16px', textAlign: 'center' }}>
                  No channels available
                </div>
              )}

              {/* Project channels group */}
              {grouped.projectChannels.length > 0 && (
                <>
                  <GroupHeader
                    label="Projects"
                    count={grouped.projectChannels.length}
                    collapsible
                    collapsed={projectsCollapsed}
                    onToggle={() => setProjectsCollapsed((v) => !v)}
                  />
                  {!projectsCollapsed && grouped.projectChannels.map((ch) => (
                    <ChannelRow
                      key={ch.id}
                      ch={ch}
                      unreadCount={unreadCounts[ch.id] ?? 0}
                      onClick={() => handleEnterChannel(ch.id)}
                    />
                  ))}
                </>
              )}

              {/* Support channels group */}
              {grouped.supportChannels.length > 0 && (
                <>
                  <GroupHeader
                    label="Support"
                    count={grouped.supportChannels.length}
                    collapsible
                    collapsed={supportCollapsed}
                    onToggle={() => setSupportCollapsed((v) => !v)}
                  />
                  {!supportCollapsed && grouped.supportChannels.map((ch) => (
                    <ChannelRow
                      key={ch.id}
                      ch={ch}
                      unreadCount={unreadCounts[ch.id] ?? 0}
                      onClick={() => handleEnterChannel(ch.id)}
                    />
                  ))}
                </>
              )}
            </div>
          ) : (
            /* Chat view */
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              {/* Messages */}
              <div style={{
                flex: 1, overflowY: 'auto', padding: '12px',
                display: 'flex', flexDirection: 'column', gap: 10,
              }}>
                {activeMessages.length === 0 && (
                  <div style={{ margin: 'auto', fontSize: 13, color: 'var(--app-ink3)', textAlign: 'center' }}>
                    No messages yet. Say hello!
                  </div>
                )}
                {activeMessages.map((msg) => {
                  const isMine = msg.senderId === myId
                  return (
                    <div key={msg.id} style={{
                      display: 'flex',
                      flexDirection: isMine ? 'row-reverse' : 'row',
                      alignItems: 'flex-end', gap: 6,
                    }}>
                      {!isMine && <SenderAvatar senderId={msg.senderId} name={msg.senderName} />}
                      <div style={{
                        display: 'flex', flexDirection: 'column', gap: 2,
                        alignItems: isMine ? 'flex-end' : 'flex-start',
                        maxWidth: '74%',
                      }}>
                        {!isMine && (
                          <div style={{ fontSize: 10.5, color: 'var(--app-ink3)', paddingLeft: 2 }}>
                            {msg.senderName}
                            {msg.senderRole === 'ADMIN' && (
                              <span style={{ marginLeft: 4, color: 'var(--blue-600)', fontWeight: 600 }}>Orivo</span>
                            )}
                          </div>
                        )}
                        <div style={{
                          padding: '7px 10px', fontSize: 13, lineHeight: 1.45,
                          background: isMine ? 'linear-gradient(180deg, #2E5CFF, #0B5FFF)' : 'var(--ink-50, #f4f5f7)',
                          color: isMine ? '#fff' : 'var(--app-ink)',
                          borderRadius: isMine ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                          wordBreak: 'break-word',
                        }}>
                          {msg.content}
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--app-ink3)' }}>
                          {formatTime(msg.createdAt)}
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </div>

              {sendError && (
                <div
                  role="alert"
                  style={{ padding: '6px 12px', fontSize: 12, color: 'var(--accent-red, #dc2626)', borderTop: '1px solid var(--app-border)' }}
                >
                  {sendError}
                </div>
              )}

              {/* Input row */}
              <div style={{
                padding: '8px 10px',
                borderTop: '1px solid var(--app-border)',
                display: 'flex', gap: 6, alignItems: 'flex-end',
                flexShrink: 0,
              }}>
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => { setInput(e.target.value); setSendError(null) }}
                  onKeyDown={handleKeyDown}
                  maxLength={CHAT_MAX}
                  placeholder="Message…"
                  aria-label="Message"
                  disabled={!connected}
                  rows={1}
                  style={{
                    flex: 1, resize: 'none',
                    padding: '7px 10px', fontSize: 13, lineHeight: 1.45,
                    border: '1px solid var(--app-border)', borderRadius: 10,
                    background: 'var(--app-bg)', color: 'var(--app-ink)',
                    fontFamily: 'inherit', outline: 'none',
                    maxHeight: 88, overflowY: 'auto',
                  }}
                  onInput={(e) => {
                    const el = e.currentTarget
                    el.style.height = 'auto'
                    el.style.height = `${Math.min(el.scrollHeight, 88)}px`
                  }}
                />
                <button
                  onClick={sendMessage}
                  disabled={!canSend}
                  aria-label="Send message"
                  style={{
                    width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                    background: 'linear-gradient(180deg, #2E5CFF, #0B5FFF)',
                    color: '#fff', border: 'none', cursor: canSend ? 'pointer' : 'not-allowed',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 16, opacity: canSend ? 1 : 0.35,
                    transition: 'opacity .15s',
                  }}
                >
                  <Ico.arrow />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}
