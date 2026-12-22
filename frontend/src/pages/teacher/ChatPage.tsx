import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Plus, Send, Trash2, Pencil, Download, Loader2, Bot, User, ChevronLeft, Search } from 'lucide-react';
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

  const scrollToBottom = () => {
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const handleNewChat = async () => {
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
        scrollToBottom();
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
      toast.success('Conversation deleted');
      if (activeSession === id) { setActiveSession(null); setMessages([]); }
      setShowDelete(null);
      fetchSessions();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleExport = async (id: string, format: string) => {
    try {
      const json = await fetchApi(`/conversations/${id}/export?format=${format}`);
      if (format === 'json') {
        const blob = new Blob([JSON.stringify(json.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `chat-${id.slice(0, 8)}.json`; a.click();
        URL.revokeObjectURL(url);
      } else {
        window.open(`${API_BASE}/conversations/${id}/export?format=${format}`, '_blank');
      }
    } catch (e: any) { toast.error(e.message); }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const activeSessionData = sessions.find(s => s.id === activeSession);

  return (
    <div className="flex h-[calc(100dvh-10.5rem)] min-h-[440px] min-w-0 overflow-hidden rounded-sm border border-border bg-card md:h-[calc(100dvh-8.5rem)]">
      {/* Left folio list */}
      <aside
        className={`${
          activeSession ? 'hidden md:flex' : 'flex'
        } w-full flex-col border-border bg-secondary/35 md:w-80 md:flex-shrink-0 md:border-r`}
      >
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="editorial-kicker text-brass">Conversations</span>
            <Button onClick={handleNewChat} size="sm">
              <Plus className="h-3.5 w-3.5" />
              New Chat
            </Button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="bg-card pl-8"
            />
          </div>
        </div>
        <div className="flex-1 divide-y divide-border/70 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : sessions.length === 0 ? (
            <p className="px-4 py-10 text-center font-mono text-[11px] text-muted-foreground">No saved threads yet.</p>
          ) : (
            sessions.map(s => (
              <div
                key={s.id}
                className={`group flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-[13px] transition-colors hover:bg-secondary/80 ${
                  activeSession === s.id
                    ? 'border-l-2 border-l-brass bg-card pl-[14px]'
                    : 'border-l-2 border-l-transparent'
                }`}
                onClick={() => handleSelectSession(s.id)}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{s.title || 'New Chat'}</p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-muted-foreground tabular-nums">
                    {s._count?.messages || 0} messages
                  </p>
                </div>
                <div className="flex shrink-0 gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <button
                    type="button"
                    aria-label="Rename conversation"
                    className="rounded-sm p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    onClick={e => { e.stopPropagation(); setRenameId(s.id); setRenameTitle(s.title || ''); setShowRename(true); }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete conversation"
                    className="rounded-sm p-1.5 text-muted-foreground hover:bg-secondary"
                    onClick={e => { e.stopPropagation(); setShowDelete(s.id); }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-oxblood-600 dark:text-oxblood-300" />
                  </button>
                  <button
                    type="button"
                    aria-label="Export conversation"
                    className="rounded-sm p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    onClick={e => { e.stopPropagation(); handleExport(s.id, 'json'); }}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Right correspondence pane */}
      <div
        className={`${
          activeSession ? 'flex' : 'hidden md:flex'
        } min-w-0 flex-1 flex-col bg-card`}
      >
        {activeSession ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 md:hidden"
                  aria-label="Back to conversations"
                  onClick={() => setActiveSession(null)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="min-w-0">
                  <p className="editorial-kicker text-brass">Faculty desk thread</p>
                  <h2 className="min-w-0 truncate font-display text-[19px] font-medium leading-tight text-foreground">
                    {activeSessionData?.title || 'Chat'}
                  </h2>
                </div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <Button variant="outline" size="sm" className="font-mono text-[11px]" onClick={() => activeSession && handleExport(activeSession, 'txt')}>TXT</Button>
                <Button variant="outline" size="sm" className="font-mono text-[11px]" onClick={() => activeSession && handleExport(activeSession, 'md')}>MD</Button>
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
              {messages.map(m => (
                <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}>
                  <div className={`flex max-w-[92%] gap-3 sm:max-w-[78%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div
                      className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-sm border ${
                        m.role === 'user'
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-brass/40 bg-secondary text-brass'
                      }`}
                    >
                      {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`break-words rounded-sm px-4 py-3 text-[13.5px] leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-primary text-primary-foreground'
                            : 'border border-border bg-background text-foreground'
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
                            {m.sources.length} source(s)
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

              {streamingContent && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-sm border border-brass/40 bg-secondary text-brass">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="break-words rounded-sm border border-border bg-background px-4 py-3 text-[13.5px] leading-relaxed text-foreground">
                    <p className="whitespace-pre-wrap">{streamingContent}</p>
                  </div>
                </div>
              )}
              {sending && !streamingContent && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-sm border border-brass/40 bg-secondary text-brass">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="rounded-sm border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="flex gap-2 border-t border-border bg-secondary/25 p-3 sm:p-4">
              <textarea
                ref={inputRef as any}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about your studies..."
                className="max-h-32 min-h-[2.5rem] min-w-0 flex-1 rounded-sm border border-input bg-card px-3 py-2 text-[13.5px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                rows={1}
              />
              <Button onClick={handleSend} disabled={sending || !input.trim()} className="shrink-0" aria-label="Send message">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <div className="max-w-md space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-sm border border-brass/40 bg-secondary text-brass">
                <Bot className="h-6 w-6" />
              </div>
              <p className="editorial-kicker text-brass">Reference assistant</p>
              <h2 className="font-display text-[28px] font-medium leading-tight tracking-[-0.02em] text-foreground">
                AI Assistant
              </h2>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                Ask questions about your courses, assignments, notices, or college information. I can help with academic queries and LMS guidance.
              </p>
              <div className="pt-1">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (inputRef.current) {
                      const examples = ['What subjects are available?', 'Show me recent notices', 'Help with assignments'];
                      inputRef.current.value = examples[Math.floor(Math.random() * examples.length)];
                      setInput(inputRef.current.value);
                    }
                  }}
                >
                  Try an example question
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <Dialog open={showRename} onOpenChange={setShowRename}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Rename Conversation</DialogTitle></DialogHeader>
          <Input value={renameTitle} onChange={e => setRenameTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleRename(); }} />
          <DialogFooter><Button onClick={handleRename}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!showDelete} onOpenChange={() => setShowDelete(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Delete Conversation?</DialogTitle></DialogHeader>
          <p className="text-[13.5px] text-muted-foreground">This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelete(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => showDelete && handleDelete(showDelete)}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!showSources} onOpenChange={() => setShowSources(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Sources</DialogTitle></DialogHeader>
          <div className="max-h-60 space-y-2.5 overflow-y-auto">
            {showSources?.map((s, i) => (
              <div key={i} className="rounded-sm border border-border bg-background p-3 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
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
