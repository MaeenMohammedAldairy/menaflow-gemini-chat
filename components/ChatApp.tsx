'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Logo from './Logo';
import Markdown from './Markdown';
import { AttachmentBadge, AttachmentPreview } from './AttachmentChip';
import {
  ACCEPT_ATTR,
  DEFAULT_MODEL,
  DEFAULT_SYSTEM_PROMPT,
  MAX_ATTACHMENTS,
  MAX_REQUEST_BYTES,
  MODELS
} from '@/lib/limits';
import { prepareFiles, type ModelAttachment } from '@/lib/media';
import { SUGGESTIONS, newId, type Conversation, type UiMessage } from '@/lib/client-types';

const SESSION_KEY = 'mena.sessionId';
const LOCAL_THREADS_KEY = 'mena.threads.v1';

type LocalThread = {
  id: string;
  title: string;
  messages: UiMessage[];
  updatedAt: number;
};

function readLocalThreads(): LocalThread[] {
  try {
    const raw = localStorage.getItem(LOCAL_THREADS_KEY);
    return raw ? (JSON.parse(raw) as LocalThread[]) : [];
  } catch {
    return [];
  }
}

function writeLocalThreads(threads: LocalThread[]) {
  try {
    // لا نخزّن الصور في localStorage (قد يتجاوز الحصة) — نحفظ النص فقط
    const slim = threads.slice(0, 30).map((t) => ({
      ...t,
      messages: t.messages.map((m) =>
        m.attachments?.length
          ? {
              ...m,
              attachments: m.attachments.map((a) => ({
                id: a.id,
                name: a.name,
                mimeType: a.mimeType,
                size: a.size,
                kind: a.kind,
                data: ''
              }))
            }
          : m
      )
    }));
    localStorage.setItem(LOCAL_THREADS_KEY, JSON.stringify(slim));
  } catch {
    /* ignore quota errors */
  }
}

export default function ChatApp() {
  const [sessionId, setSessionId] = useState<string>('');
  const [conversationId, setConversationId] = useState<string>(() => newId());
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<ModelAttachment[]>([]);
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [systemPrompt, setSystemPrompt] = useState<string>(DEFAULT_SYSTEM_PROMPT);
  const [streaming, setStreaming] = useState(false);
  const [persistence, setPersistence] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [personaOpen, setPersonaOpen] = useState(false);
  const [notice, setNotice] = useState<string>('');
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const dragDepth = useRef(0);

  /* ---------- session bootstrap ---------- */
  useEffect(() => {
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = newId();
      localStorage.setItem(SESSION_KEY, sid);
    }
    setSessionId(sid);
  }, []);

  const loadConversations = useCallback(async (sid: string) => {
    try {
      const res = await fetch(`/api/conversations?sessionId=${encodeURIComponent(sid)}`);
      const json = await res.json();
      setPersistence(Boolean(json.persistence));
      if (json.persistence) {
        setConversations(json.conversations ?? []);
      } else {
        const local = readLocalThreads();
        setConversations(
          local.map((t) => ({
            id: t.id,
            title: t.title,
            model: DEFAULT_MODEL,
            updated_at: new Date(t.updatedAt).toISOString()
          }))
        );
      }
    } catch {
      setPersistence(false);
    }
  }, []);

  useEffect(() => {
    if (sessionId) void loadConversations(sessionId);
  }, [sessionId, loadConversations]);

  /* ---------- persist local threads when Supabase is off ---------- */
  useEffect(() => {
    if (persistence || !sessionId || messages.length === 0) return;
    const threads = readLocalThreads().filter((t) => t.id !== conversationId);
    threads.unshift({
      id: conversationId,
      title: messages.find((m) => m.role === 'user')?.content.slice(0, 60) || 'محادثة وسائط',
      messages,
      updatedAt: Date.now()
    });
    writeLocalThreads(threads);
  }, [messages, persistence, sessionId, conversationId]);

  /* ---------- autoscroll ---------- */
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  /* ---------- textarea autosize ---------- */
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const addFiles = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    const { attachments: next, errors } = await prepareFiles(files, attachments);
    setAttachments(next);
    setNotice(errors.length ? errors.join(' ') : '');
    if (!errors.length) setTimeout(() => textareaRef.current?.focus(), 0);
  }, [attachments]);

  const stop = () => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if ((!text && attachments.length === 0) || streaming) return;

    const totalRequest = attachments.reduce((sum, a) => sum + a.data.length, 0) + text.length;
    if (totalRequest > MAX_REQUEST_BYTES) {
      setNotice('إجمالي حجم الرسالة كبير جداً. أرسل وسائط أقل أو أصغر.');
      return;
    }

    const sentAttachments = attachments;
    const userMsg: UiMessage = {
      id: newId(),
      role: 'user',
      content: text,
      createdAt: Date.now(),
      attachments: sentAttachments.length ? sentAttachments : undefined
    };
    const assistantId = newId();
    const history = [...messages, userMsg];

    setMessages([
      ...history,
      { id: assistantId, role: 'assistant', content: '', createdAt: Date.now(), pending: true }
    ]);
    setInput('');
    setAttachments([]);
    setStreaming(true);
    setNotice('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          conversationId,
          sessionId,
          model,
          systemPrompt,
          messages: history.map((m) => ({
            role: m.role,
            content: m.content,
            attachments: m.attachments?.map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              data: a.data
            }))
          }))
        })
      });

      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(payload.message || `HTTP ${res.status}`);
      }
      if (!res.body) throw new Error('HTTP 0');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let acc = '';

      const flush = (chunkText: string) => {
        acc += chunkText;
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: acc, pending: true } : m))
        );
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);

          let event = 'message';
          const dataLines: string[] = [];
          for (const line of block.split('\n')) {
            if (line.startsWith('event:')) event = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          if (dataLines.length === 0) continue;

          let payload: Record<string, unknown> = {};
          try {
            payload = JSON.parse(dataLines.join('\n'));
          } catch {
            continue;
          }

          if (event === 'meta') {
            if (typeof payload.conversationId === 'string') setConversationId(payload.conversationId);
            setPersistence(Boolean(payload.persistence));
          } else if (event === 'delta') {
            if (typeof payload.text === 'string') flush(payload.text);
          } else if (event === 'error') {
            const message = typeof payload.message === 'string' ? payload.message : 'خطأ غير معروف';
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + `\n\n> ⚠️ ${message}`, pending: false, error: true }
                  : m
              )
            );
          }
        }
      }

      setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, pending: false } : m)));
      if (sessionId) void loadConversations(sessionId);
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      const message = err instanceof Error ? err.message : '';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content:
                  m.content ||
                  (aborted
                    ? 'تم إيقاف التوليد.'
                    : `> ⚠️ ${message.startsWith('الحد') || message.includes('أكبر') ? message : 'تعذر إكمال الطلب. تحقق من الشبكة وحاول مجدداً.'}`),
                pending: false,
                error: !aborted
              }
            : m
        )
      );
      if (!aborted) setNotice(message || 'فشل الاتصال بالخادم. أعد المحاولة.');
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const openConversation = async (id: string) => {
    setSidebarOpen(false);
    setConversationId(id);
    setMessages([]);

    if (!persistence) {
      const thread = readLocalThreads().find((t) => t.id === id);
      if (thread) setMessages(thread.messages);
      return;
    }

    try {
      const res = await fetch(
        `/api/messages?conversationId=${encodeURIComponent(id)}&sessionId=${encodeURIComponent(sessionId)}`
      );
      const json = await res.json();
      setMessages(
        (json.messages ?? []).map(
          (m: { id: string; role: string; content: string; created_at: string }) => ({
            id: m.id,
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.content,
            createdAt: new Date(m.created_at).getTime()
          })
        )
      );
    } catch {
      /* ignore */
    }
  };

  const newChat = () => {
    stop();
    setConversationId(newId());
    setMessages([]);
    setAttachments([]);
    setSidebarOpen(false);
    setNotice('');
  };

  const removeConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (persistence) {
      await fetch(
        `/api/conversations?sessionId=${encodeURIComponent(sessionId)}&id=${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
    } else {
      writeLocalThreads(readLocalThreads().filter((t) => t.id !== id));
    }
    if (id === conversationId) newChat();
    if (sessionId) void loadConversations(sessionId);
  };

  const rate = async (rating: 'up' | 'down') => {
    setNotice(rating === 'up' ? 'شكراً لملاحظتك 👍' : 'شكراً، سنحسّن الإجابات 👎');
    await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, rating })
    }).catch(() => null);
  };

  const activeModel = useMemo(() => MODELS.find((m) => m.id === model) ?? MODELS[0], [model]);
  const isEmpty = messages.length === 0;
  const canSend = (input.trim().length > 0 || attachments.length > 0) && !streaming;

  return (
    <div
      className="flex h-[100dvh] overflow-hidden"
      onDragEnter={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        dragDepth.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault();
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        const files = Array.from(e.dataTransfer.files ?? []);
        if (files.length) void addFiles(files);
      }}
    >
      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-72 flex-col border-l border-white/10 bg-ink-900/95 backdrop-blur-xl
          transition-transform duration-300 lg:static lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center gap-2.5 border-b border-white/10 p-4">
          <Link href="/chat" className="flex items-center gap-2.5" onClick={newChat}>
            <Logo size={30} />
            <span className="font-bold text-white">مِنا AI</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ms-auto rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden"
            aria-label="إغلاق القائمة"
          >
            ✕
          </button>
        </div>

        <div className="p-3">
          <button onClick={newChat} className="btn-primary w-full justify-between">
            <span>محادثة جديدة</span>
            <span aria-hidden>+</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-2">
          <p className="px-2 pb-2 pt-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            المحادثات السابقة
          </p>
          {conversations.length === 0 && (
            <p className="px-2 text-xs leading-6 text-slate-500">لا توجد محادثات بعد — ابدأ بسؤال.</p>
          )}
          <ul className="space-y-1">
            {conversations.map((c) => (
              <li key={c.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => void openConversation(c.id)}
                  onKeyDown={(e) => e.key === 'Enter' && void openConversation(c.id)}
                  className={`group flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-sm transition
                    ${c.id === conversationId ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <span className="text-slate-500" aria-hidden>💬</span>
                  <span className="truncate">{c.title}</span>
                  <button
                    onClick={(e) => void removeConversation(c.id, e)}
                    className="ms-auto hidden rounded p-1 text-slate-500 hover:text-red-400 group-hover:block"
                    aria-label="حذف المحادثة"
                  >
                    🗑
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-white/10 p-3 text-[11px] text-slate-500">
          <div className="flex items-center justify-between">
            <span>{persistence ? '☁️ محفوظة في السحابة' : '💾 محفوظة في المتصفح'}</span>
            <span>RTL · Gemini</span>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}

      {/* MAIN */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/10 px-3 sm:px-5">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="فتح القائمة"
          >
            ☰
          </button>

          <div className="relative">
            <button
              onClick={() => {
                setModelMenuOpen((v) => !v);
                setPersonaOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />
              {activeModel.label}
              <span className="text-slate-500">▾</span>
            </button>

            {modelMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setModelMenuOpen(false)} aria-hidden />
                <div className="absolute start-0 top-11 z-20 w-72 rounded-2xl border border-white/10 bg-ink-800 p-2 shadow-2xl">
                  {MODELS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setModel(m.id);
                        setModelMenuOpen(false);
                      }}
                      className={`w-full rounded-xl p-2.5 text-start transition hover:bg-white/5 ${
                        model === m.id ? 'bg-white/10' : ''
                      }`}
                    >
                      <p className="text-sm font-medium text-white">{m.label}</p>
                      <p className="mt-0.5 text-[11px] leading-5 text-slate-400">{m.hint}</p>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <span className="chip hidden sm:inline-flex">
            {persistence ? '☁️ Supabase' : '💾 محلي'}
          </span>

          <div className="ms-auto flex items-center gap-2">
            <button
              onClick={() => {
                setPersonaOpen((v) => !v);
                setModelMenuOpen(false);
              }}
              className="hidden rounded-lg px-2 py-1.5 text-xs text-slate-400 hover:bg-white/5 sm:block"
            >
              تعليمات النظام
            </button>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="btn-ghost !px-3 !py-1.5 text-xs"
            >
              مفتاح Gemini
            </a>
          </div>
        </header>

        {/* persona drawer */}
        {personaOpen && (
          <div className="border-b border-white/10 bg-ink-900/60 px-4 py-4">
            <label className="mb-2 block text-xs font-medium text-slate-300">
              شخصية المساعد (تعليمات النظام)
            </label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={4}
              className="field resize-y text-xs leading-6"
            />
            <div className="mt-2 flex items-center gap-2">
              <button
                onClick={() => setSystemPrompt(DEFAULT_SYSTEM_PROMPT)}
                className="btn-ghost !py-1.5 text-xs"
              >
                استعادة الافتراضي
              </button>
              <button onClick={() => setPersonaOpen(false)} className="btn-primary !py-1.5 text-xs">
                تم
              </button>
              <span className="ms-auto text-[11px] text-slate-500">{systemPrompt.length}/6000</span>
            </div>
          </div>
        )}

        {/* MESSAGES */}
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl px-4 py-6">
            {isEmpty ? (
              <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
                <Logo size={56} />
                <h1 className="mt-5 text-2xl font-bold text-white sm:text-3xl">
                  كيف أستطيع مساعدتك اليوم؟
                </h1>
                <p className="mt-2 max-w-md text-sm leading-7 text-slate-400">
                  اكتب سؤالك، أو أرفق صورة أو PDF أو ملفاً لتُحلّله معك — بالعربية أو الإنجليزية.
                </p>
                <div className="mt-8 grid w-full gap-2.5 sm:grid-cols-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s.title}
                      onClick={() => {
                        if (s.needsImage) {
                          setInput(s.prompt);
                          setNotice('أرفق الملف من زر 📎 أو بالسحب والإفلات، ثم اضغط إرسال.');
                          fileInputRef.current?.click();
                          textareaRef.current?.focus();
                        } else {
                          void send(s.prompt);
                        }
                      }}
                      className="card !p-4 text-start transition hover:-translate-y-0.5 hover:border-white/20"
                    >
                      <p className="text-sm font-semibold text-white">
                        <span className="me-1.5">{s.icon}</span>
                        {s.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-6 text-slate-400">{s.prompt}</p>
                    </button>
                  ))}
                </div>
                <p className="mt-6 text-[11px] text-slate-500">
                  يدعم: صور (PNG/JPG/WebP) · PDF · صوت · ملفات نصية وكود — حتى {MAX_ATTACHMENTS} ملفات، 2.5MB لكل ملف.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((m) => (
                  <div key={m.id} className="animate-rise">
                    {m.role === 'user' ? (
                      <div className="flex flex-col items-start">
                        {m.attachments && m.attachments.length > 0 && (
                          <div className="mb-2 flex flex-wrap gap-2">
                            {m.attachments.map((a) =>
                              a.preview ? (
                                <button
                                  key={a.id}
                                  type="button"
                                  onClick={() => setLightbox(a.preview ?? null)}
                                  className="overflow-hidden rounded-xl border border-white/12"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={a.preview} alt={a.name} className="h-24 w-32 object-cover" />
                                </button>
                              ) : (
                                <AttachmentBadge key={a.id} attachment={a} />
                              )
                            )}
                          </div>
                        )}
                        {m.content && (
                          <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-glow-500/90 px-4 py-2.5 text-sm leading-7 text-white shadow-lg shadow-glow-600/20">
                            {m.content}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex gap-3">
                        <div className="mt-0.5 shrink-0">
                          <Logo size={30} />
                        </div>
                        <div className="min-w-0 flex-1">
                          {m.content ? (
                            <div className={m.pending ? 'caret' : ''}>
                              <Markdown content={m.content} />
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 py-2">
                              <span className="h-2 w-2 animate-bounce rounded-full bg-glow-400 [animation-delay:-0.3s]" />
                              <span className="h-2 w-2 animate-bounce rounded-full bg-glow-400 [animation-delay:-0.15s]" />
                              <span className="h-2 w-2 animate-bounce rounded-full bg-glow-400" />
                              <span className="ms-2 text-xs text-slate-500">
                                {m.attachments?.length ? 'أقرأ الوسائط…' : 'أفكر…'}
                              </span>
                            </div>
                          )}

                          {!m.pending && m.content && (
                            <div className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                              <button
                                onClick={() => void navigator.clipboard.writeText(m.content)}
                                className="rounded px-1.5 py-1 hover:bg-white/10 hover:text-slate-200"
                              >
                                نسخ
                              </button>
                              <button
                                onClick={() => void rate('up')}
                                className="rounded px-1.5 py-1 hover:bg-white/10 hover:text-slate-200"
                                aria-label="إجابة جيدة"
                              >
                                👍
                              </button>
                              <button
                                onClick={() => void rate('down')}
                                className="rounded px-1.5 py-1 hover:bg-white/10 hover:text-slate-200"
                                aria-label="إجابة سيئة"
                              >
                                👎
                              </button>
                              <span className="ms-1 text-[10px] text-slate-600">
                                {activeModel.label}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* COMPOSER */}
        <div className="shrink-0 border-t border-white/10 bg-ink-950/60 px-3 pb-3 pt-3 backdrop-blur sm:px-5">
          <div className="mx-auto max-w-3xl">
            {notice && <p className="mb-2 text-center text-[11px] text-amber-300/90">{notice}</p>}

            {attachments.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {attachments.map((a) => (
                  <AttachmentPreview
                    key={a.id}
                    attachment={a}
                    onRemove={() => setAttachments((prev) => prev.filter((x) => x.id !== a.id))}
                  />
                ))}
              </div>
            )}

            <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-ink-900/80 p-2 focus-within:border-glow-400/60 focus-within:ring-2 focus-within:ring-glow-500/20">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPT_ATTR}
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = '';
                  void addFiles(files);
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-lg text-slate-300 transition hover:bg-white/10"
                title="إرفاق وسائط (صور، PDF، صوت، ملفات)"
                aria-label="إرفاق وسائط"
              >
                📎
              </button>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={(e) => {
                  const files = Array.from(e.clipboardData.files ?? []);
                  if (files.length) {
                    e.preventDefault();
                    void addFiles(files);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                rows={1}
                placeholder="اكتب رسالتك أو أرفق وسائط… (Enter للإرسال، Shift+Enter لسطر جديد)"
                className="max-h-[180px] flex-1 resize-none bg-transparent px-1 py-2 text-sm leading-7 text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />

              {streaming ? (
                <button onClick={stop} className="btn-ghost !px-3 !py-2 text-xs" aria-label="إيقاف">
                  ■ إيقاف
                </button>
              ) : (
                <button
                  onClick={() => void send()}
                  disabled={!canSend}
                  className="btn-primary !px-3.5 !py-2"
                  aria-label="إرسال"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M20 12 4 4l3.2 8L4 20l16-8Z" fill="currentColor" />
                  </svg>
                </button>
              )}
            </div>
            <p className="mt-2 text-center text-[10px] text-slate-600">
              مِنا AI قد يخطئ — تحقق من المعلومات المهمة.
            </p>
          </div>
        </div>

        {/* DRAG OVERLAY */}
        {dragging && (
          <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-ink-950/80 backdrop-blur-sm">
            <div className="rounded-2xl border-2 border-dashed border-glow-400/70 px-10 py-8 text-center">
              <p className="text-3xl">📥</p>
              <p className="mt-2 font-semibold text-white">أفلت الملفات هنا</p>
              <p className="mt-1 text-xs text-slate-400">صور · PDF · صوت · نص وكود</p>
            </div>
          </div>
        )}

        {/* LIGHTBOX */}
        {lightbox && (
          <div
            className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4"
            onClick={() => setLightbox(null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightbox} alt="معاينة" className="max-h-[90vh] max-w-full rounded-xl" />
          </div>
        )}
      </div>
    </div>
  );
}
