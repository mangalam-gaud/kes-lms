import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Plus, Send, Trash2, Pencil, Download, Loader2, Bot, User, ChevronLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatTime } from '../../lib/utils';

const API_BASE = '/api/v1/ai';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

async function fetchApi(path: string, options?: RequestInit) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getCsrfToken();
  if (token) headers['X-CSRF-Token'] = token;
  const res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}

interface Session {
  id: string; title: string; provider: { displayName: string } | null;
  providerUsed: string; createdAt: string; updatedAt: string;
  _count: { messages: number };
}

interface Message {
  id: string; sessionId: string; role: string; message: string;
  sources: { title: string; type: string; content?: string }[] | null;
  createdAt: string;
}

export default function ChatPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showRename, setShowRename] = useState(false);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [showDelete, setShowDelete] = useState<string | null>(null);
  const [showSources, setShowSources] = useState<any[] | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const fetchSessions = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50', sortBy: 'updatedAt', sortOrder: 'desc' });
      if (search) params.set('search', search);
      const json = await fetchApi(`/conversations?${params}`);
      setSessions(json.data || []);
    } catch { toast.error('Failed to load conversations'); } finally { setLoading(false); }
  }, [page, search]);

  const fetchMessages = useCallback(async (sessionId: string) => {
    try {
      const json = await fetchApi(`/conversations/${sessionId}`);
      if (json.success) {
        setMessages(json.data.messages || []);
        setActiveSession(sessionId);
      }
    } catch { toast.error('Failed to load messages'); }
  }, []);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, streamingContent]);

  const handleNewChat = () => {
    setActiveSession(null);
    setMessages([]);
    setStreamingContent('');
    inputRef.current?.focus();
  };

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || sending) return;
    setInput('');
    setSending(true);
    setStreamingContent('');

    const userMsg: Message = { id: 'temp-user', sessionId: activeSession || '', role: 'user', message: msg, sources: null, createdAt: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);

    try {
      const json = await fetchApi('/chat', {
        method: 'POST',
        body: JSON.stringify({ message: msg, sessionId: activeSession }),
      });

      if (json.success) {
        const newSessionId = json.data.sessionId;
        if (!activeSession) setActiveSession(newSessionId);
        const assistantMsg: Message = { id: 'temp-ai', sessionId: newSessionId, role: 'assistant', message: json.data.message, sources: json.data.sources, createdAt: new Date().toISOString() };
        setMessages(prev => [...prev, assistantMsg]);
        fetchSessions();
      }
    } catch (e: any) { toast.error(e.message); } finally { setSending(false); }
  };

  const handleSelectSession = (id: string) => {
    setActiveSession(id);
    fetchMessages(id);
    setStreamingContent('');
  };

  const handleRename = async () => {
    if (!renameId || !renameTitle.trim()) return;
    try {
      await fetchApi(`/conversations/${renameId}`, { method: 'PUT', body: JSON.stringify({ title: renameTitle.trim() }) });
      toast.success('Renamed');
      setShowRename(false);
      fetchSessions();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetchApi(`/conversations/${id}`, { method: 'DELETE' });
      toast.success('Deleted');
      if (activeSession === id) { setActiveSession(null); setMessages([]); }
      setShowDelete(null);
      fetchSessions();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleExport = async (id: string) => {
    try {
      const json = await fetchApi(`/conversations/${id}/export?format=json`);
      const blob = new Blob([JSON.stringify(json.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `chat-${id.slice(0, 8)}.json`; a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) { toast.error(e.message); }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const activeSessionData = sessions.find(s => s.id === activeSession);

  return (
    <div className="flex h-[calc(100dvh-10.5rem)] min-h-[460px] min-w-0 overflow-hidden rounded-sm border border-foreground/15 bg-card animate-fade-up md:h-[calc(100dvh-8.5rem)]">
      <div
        className={`${
          activeSession ? 'hidden md:flex' : 'flex'
        } w-full flex-col border-r border-border bg-background/60 p-4 md:w-72 md:flex-shrink-0`}
      >
        <div className="mb-3 space-y-1 border-b border-border pb-3">
          <p className="editorial-kicker text-brass">Study desk</p>
          <p className="font-display text-[19px] font-medium text-foreground">Research Tutor</p>
        </div>
        <Button onClick={handleNewChat} className="mb-3 w-full">
          <Plus className="h-3.5 w-3.5" />
          <span>New conversation</span>
        </Button>
        <Input
          placeholder="Search conversations…"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="mb-3"
        />
        <div className="flex-1 divide-y divide-border/70 overflow-y-auto scrollbar-hide">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-brass" />
            </div>
          ) : sessions.length === 0 ? (
            <p className="py-8 text-center font-mono text-[11px] text-muted-foreground">
              No conversations yet.
            </p>
          ) : (
            sessions.map(s => (
              <div
                key={s.id}
                className={`group flex cursor-pointer items-center justify-between gap-2 px-2.5 py-2.5 text-[13px] transition-colors ${
                  activeSession === s.id
                    ? 'border-l-2 border-l-brass bg-primary-soft/55 text-foreground'
                    : 'hover:bg-secondary/70'
                }`}
                onClick={() => handleSelectSession(s.id)}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{s.title || 'New Chat'}</p>
                  <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                    {s._count?.messages || 0} messages
                  </p>
                </div>
                <div className="flex shrink-0 gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <button
                    type="button"
                    aria-label="Rename chat"
                    className="rounded-sm p-1.5 text-muted-foreground hover:bg-card hover:text-foreground"
                    onClick={e => { e.stopPropagation(); setRenameId(s.id); setRenameTitle(s.title || ''); setShowRename(true); }}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete chat"
                    className="rounded-sm p-1.5 text-oxblood-600 hover:bg-card dark:text-oxblood-300"
                    onClick={e => { e.stopPropagation(); setShowDelete(s.id); }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label="Export chat"
                    className="rounded-sm p-1.5 text-muted-foreground hover:bg-card hover:text-foreground"
                    onClick={e => { e.stopPropagation(); handleExport(s.id); }}
                  >
                    <Download className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div
        className={`${
          activeSession ? 'flex' : 'hidden md:flex'
        } min-w-0 flex-1 flex-col bg-card`}
      >
        {activeSession ? (
          <>
            <div className="flex items-center gap-2 border-b border-border px-4 py-3 sm:px-6">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 md:hidden"
                aria-label="Back to conversations"
                onClick={() => setActiveSession(null)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="min-w-0 flex-1">
                <p className="editorial-kicker text-brass">Session transcript</p>
                <h2 className="truncate font-display text-[19px] font-medium text-foreground">
                  {activeSessionData?.title || 'Chat'}
                </h2>
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
              {messages.map(m => (
                <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}>
                  <div className={`flex max-w-[90%] gap-3 sm:max-w-[78%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border ${
                        m.role === 'user'
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-secondary text-brass'
                      }`}
                    >
                      {m.role === 'user' ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`break-words rounded-sm border px-4 py-3 text-[13.5px] leading-relaxed ${
                          m.role === 'user'
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-background/80 text-foreground'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.message}</p>
                      </div>
                      <div className={`mt-1.5 flex items-center gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}>
                        {m.sources && m.sources.length > 0 && (
                          <button
                            type="button"
                            className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-primary underline decoration-brass/60 underline-offset-4 hover:decoration-brass"
                            onClick={() => setShowSources(m.sources)}
                          >
                            {m.sources.length} source{m.sources.length === 1 ? '' : 's'}
                          </button>
                        )}
                        <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                          {formatTime(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-border bg-secondary text-brass">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                  <div className="rounded-sm border border-border bg-background/80 px-4 py-3 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-brass" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="flex gap-2.5 border-t border-border bg-background/50 p-4 sm:px-6">
              <textarea
                ref={inputRef as any}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about lectures, assignments, exams, or notices…"
                className="min-h-[2.5rem] max-h-32 min-w-0 flex-1 rounded-sm border border-input bg-card px-3.5 py-2 text-[13.5px] text-foreground placeholder:text-muted-foreground/65 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                rows={1}
              />
              <Button onClick={handleSend} disabled={sending || !input.trim()} className="h-10 shrink-0 px-4">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8">
            <div className="max-w-md space-y-3 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-secondary/60 text-brass">
                <Bot className="h-6 w-6" />
              </div>
              <p className="editorial-kicker text-brass">Guided study</p>
              <h2 className="font-display text-[28px] font-medium tracking-[-0.02em] text-foreground">
                AI Study Assistant
              </h2>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                Ask about your courses, assignment deadlines, examination schedules, notices, or any college-related topic.
              </p>
              <div className="pt-2">
                <div className="flex gap-2.5">
                  <textarea
                    ref={inputRef as any}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Start a new inquiry…"
                    className="min-h-[2.5rem] max-h-32 min-w-0 flex-1 rounded-sm border border-input bg-background/60 px-3.5 py-2 text-[13.5px] text-foreground placeholder:text-muted-foreground/65 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    rows={1}
                  />
                  <Button onClick={handleSend} disabled={sending || !input.trim()} className="h-10 shrink-0 px-4">
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <Dialog open={showRename} onOpenChange={setShowRename}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Rename conversation</DialogTitle></DialogHeader>
          <Input value={renameTitle} onChange={e => setRenameTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleRename(); }} />
          <DialogFooter><Button onClick={handleRename}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!showDelete} onOpenChange={() => setShowDelete(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Delete conversation?</DialogTitle></DialogHeader>
          <p className="text-[13.5px] text-muted-foreground">This transcript will be permanently removed.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelete(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => showDelete && handleDelete(showDelete)}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!showSources} onOpenChange={() => setShowSources(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Referenced sources</DialogTitle></DialogHeader>
          <div className="space-y-2.5">
            {showSources?.map((s, i) => (
              <div key={i} className="rounded-sm border border-border bg-background/60 p-3.5 text-[13px]">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{s.type}</Badge>
                  <span className="font-medium text-foreground">{s.title}</span>
                </div>
                {s.content && <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{s.content}</p>}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
