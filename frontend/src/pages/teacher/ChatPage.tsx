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
    <div className="flex h-[calc(100dvh-10.5rem)] min-h-[420px] min-w-0 gap-4 md:h-[calc(100dvh-8.5rem)]">
      <div
        className={`${
          activeSession ? 'hidden md:flex' : 'flex'
        } w-full flex-col md:w-80 md:flex-shrink-0`}
      >
        <Button onClick={handleNewChat} className="mb-4"><Plus className="h-4 w-4 mr-2" />New Chat</Button>
        <Input placeholder="Search conversations..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="mb-2" />
        <div className="flex-1 overflow-y-auto space-y-1">
          {loading ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div> :
            sessions.map(s => (
              <div key={s.id} className={`flex items-center justify-between gap-2 p-2.5 rounded-lg cursor-pointer text-sm group hover:bg-muted ${activeSession === s.id ? 'bg-muted' : ''}`} onClick={() => handleSelectSession(s.id)}>
                <div className="flex-1 min-w-0">
                  <p className="truncate font-medium">{s.title || 'New Chat'}</p>
                  <p className="text-xs text-muted-foreground">{s._count?.messages || 0} messages</p>
                </div>
                <div className="flex shrink-0 gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <button aria-label="Rename conversation" className="p-1.5 hover:bg-background rounded" onClick={e => { e.stopPropagation(); setRenameId(s.id); setRenameTitle(s.title || ''); setShowRename(true); }}><Pencil className="h-3.5 w-3.5" /></button>
                  <button aria-label="Delete conversation" className="p-1.5 hover:bg-background rounded" onClick={e => { e.stopPropagation(); setShowDelete(s.id); }}><Trash2 className="h-3.5 w-3.5 text-oxblood-600 dark:text-oxblood-300" /></button>
                  <button aria-label="Export conversation" className="p-1.5 hover:bg-background rounded" onClick={e => { e.stopPropagation(); handleExport(s.id, 'json'); }}><Download className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
        </div>
      </div>

      <div
        className={`${
          activeSession ? 'flex' : 'hidden md:flex'
        } min-w-0 flex-1 flex-col`}
      >
        {activeSession ? (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 md:mb-4 md:border-b-0 md:pb-0">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 shrink-0 md:hidden"
                  aria-label="Back to conversations"
                  onClick={() => setActiveSession(null)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <h2 className="min-w-0 truncate text-base font-semibold sm:text-lg">{activeSessionData?.title || 'Chat'}</h2>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={() => activeSession && handleExport(activeSession, 'txt')}>TXT</Button>
                <Button variant="outline" size="sm" onClick={() => activeSession && handleExport(activeSession, 'md')}>MD</Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 mb-4">
              {messages.map(m => (
                <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}>
                  <div className={`flex gap-2.5 sm:gap-3 max-w-[90%] sm:max-w-[80%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                      {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className={`rounded-lg p-3 text-sm break-words ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        <p className="whitespace-pre-wrap">{m.message}</p>
                      </div>
                      {m.sources && m.sources.length > 0 && (
                        <button className="text-xs text-muted-foreground mt-1 underline" onClick={() => setShowSources(m.sources)}>{m.sources.length} source(s)</button>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">{formatTime(m.createdAt)}</p>
                    </div>
                  </div>
                </div>
              ))}

              {streamingContent && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0"><Bot className="h-4 w-4" /></div>
                  <div className="rounded-lg bg-muted p-3 text-sm break-words"><p className="whitespace-pre-wrap">{streamingContent}</p></div>
                </div>
              )}
              {sending && !streamingContent && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0"><Bot className="h-4 w-4" /></div>
                  <div className="rounded-lg bg-muted p-3 text-sm"><Loader2 className="h-4 w-4 animate-spin" /></div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="flex gap-2">
              <textarea ref={inputRef as any} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Ask a question about your studies..." className="flex-1 min-w-0 min-h-[2.5rem] max-h-32 px-3 py-2 rounded-md border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" rows={1} />
              <Button onClick={handleSend} disabled={sending || !input.trim()} className="shrink-0"><Send className="h-4 w-4" /></Button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-4">
              <Bot className="h-16 w-16 mx-auto text-muted-foreground" />
              <h2 className="text-2xl font-semibold">AI Assistant</h2>
              <p className="text-muted-foreground max-w-md">Ask questions about your courses, assignments, notices, or college information. I can help with academic queries and LMS guidance.</p>
              <Button onClick={() => { if (inputRef.current) { const examples = ['What subjects are available?', 'Show me recent notices', 'Help with assignments']; inputRef.current.value = examples[Math.floor(Math.random() * examples.length)]; setInput(inputRef.current.value); } }}>Try an example question</Button>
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
          <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelete(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => showDelete && handleDelete(showDelete)}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!showSources} onOpenChange={() => setShowSources(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Sources</DialogTitle></DialogHeader>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {showSources?.map((s, i) => (
              <div key={i} className="border rounded p-3 text-sm">
                <div className="flex items-center gap-2"><Badge variant="outline">{s.type}</Badge><span className="font-medium">{s.title}</span></div>
                {s.content && <p className="text-xs text-muted-foreground mt-1">{s.content}</p>}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
