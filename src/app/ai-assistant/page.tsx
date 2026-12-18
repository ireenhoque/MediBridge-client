'use client';

import {
  AlertTriangle,
  Bot,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  Stethoscope,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { AiHealthAssistantResponse, AiSuggestedSpecialist } from '@/types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  urgency?: AiHealthAssistantResponse['urgency'];
  recommendedDepartment?: { slug: string; name: string } | null;
  suggestedSpecialists?: AiSuggestedSpecialist[];
}

const PERSISTENT_DISCLAIMER =
  'Medical Safety Disclaimer: MediBridge AI provides general health education and department guidance only. It is an AI assistant, not a doctor, and does not provide medical diagnoses, prescriptions, or treatment plans. If you experience severe or life-threatening symptoms, contact emergency services immediately.';

export default function AiHealthAssistantPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleNewConversation = () => {
    setMessages([]);
    setInput('');
    setErrorMessage(null);
  };

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (isSending) return;
    if (trimmed.length < 2) {
      toast.error('Please enter a health question (at least 2 characters).');
      return;
    }
    if (trimmed.length > 1000) {
      toast.error('Message cannot exceed 1000 characters.');
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const rawHistory = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const firstUserIndex = rawHistory.findIndex((m) => m.role === 'user');
    const historyPayload = firstUserIndex === -1 ? [] : rawHistory.slice(firstUserIndex);

    setIsSending(true);
    setErrorMessage(null);

    try {
      const res = await apiFetch<AiHealthAssistantResponse>('/api/ai/health-assistant', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
        }),
      });

      if (!res.data) {
        const msg = 'Unable to reach AI Health Assistant.';
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.data.reply,
        urgency: res.data.urgency,
        recommendedDepartment: res.data.recommendedDepartment,
        suggestedSpecialists: res.data.suggestedSpecialists,
      };
      setMessages((prev) => [...prev, userMsg, aiMsg]);
      setInput('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Health Assistant.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="secondary" className="mb-2 gap-1">
            <Bot className="size-3.5 text-teal-600" />
            Gemini Health Guidance
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">AI Health Assistant</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ask general health questions and receive department guidance and specialist
            suggestions.
          </p>
        </div>

        {messages.length > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={handleNewConversation}>
            <RotateCcw className="mr-1.5 size-3.5" />
            New Conversation
          </Button>
        )}
      </div>

      {/* Persistent Medical Safety Disclaimer */}
      <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
        <span>{PERSISTENT_DISCLAIMER}</span>
      </div>

      {authLoading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border bg-muted/20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Checking session...
        </div>
      ) : !user ? (
        <Card className="text-center">
          <CardHeader>
            <CardTitle>Sign in to use the AI Health Assistant</CardTitle>
            <CardDescription>
              Authentication is required to ask health questions and view department suggestions.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-3">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: 'default' }),
                'bg-teal-600 text-white hover:bg-teal-700',
              )}
            >
              Sign In
            </Link>
            <Link href="/register" className={cn(buttonVariants({ variant: 'outline' }))}>
              Create Account
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="flex flex-col">
          <CardContent className="flex flex-col gap-4 p-4 sm:p-6">
            {/* Conversation Thread */}
            <div className="min-h-[320px] max-h-[520px] space-y-4 overflow-y-auto rounded-lg border bg-muted/15 p-4">
              {messages.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center text-center text-sm text-muted-foreground">
                  <Bot className="mb-3 size-8 text-teal-600" />
                  <p className="font-medium text-foreground">
                    Ask a general health or symptom question
                  </p>
                  <p className="mt-1 max-w-md text-xs">
                    Example: &ldquo;I&apos;ve had recurring tension headaches this week. Which
                    medical department should I consult?&rdquo;
                  </p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex gap-3',
                      msg.role === 'user' ? 'justify-end' : 'justify-start',
                    )}
                  >
                    {msg.role === 'assistant' && (
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-600/15 text-teal-700 dark:text-teal-300">
                        <Bot className="size-4" />
                      </div>
                    )}

                    <div
                      className={cn(
                        'max-w-[85%] space-y-2 rounded-xl px-4 py-3 text-sm',
                        msg.role === 'user'
                          ? 'bg-teal-600 text-white'
                          : 'border bg-background text-foreground',
                      )}
                    >
                      {msg.urgency === 'emergency' && (
                        <div className="flex items-center gap-1.5 rounded-md bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">
                          <AlertTriangle className="size-3.5" />
                          Urgent / Emergency Care Recommended
                        </div>
                      )}

                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>

                      {msg.recommendedDepartment && (
                        <div className="border-t pt-2 text-xs">
                          <span className="text-muted-foreground">Recommended Department: </span>
                          <Link
                            href={`/specialists?department=${msg.recommendedDepartment.slug}`}
                            className="font-semibold text-teal-600 hover:underline"
                          >
                            {msg.recommendedDepartment.name} →
                          </Link>
                        </div>
                      )}

                      {msg.suggestedSpecialists && msg.suggestedSpecialists.length > 0 && (
                        <div className="space-y-1.5 border-t pt-2 text-xs">
                          <p className="flex items-center gap-1 font-medium text-muted-foreground">
                            <Stethoscope className="size-3.5 text-teal-600" />
                            Verified Specialists on MediBridge:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {msg.suggestedSpecialists.map((doc) => (
                              <Link
                                key={doc._id}
                                href={`/specialists?specialist=${doc._id}`}
                                className="rounded-md border bg-muted/40 px-2.5 py-1 hover:border-teal-600/50"
                              >
                                {doc.fullName} · {formatBDT(doc.consultationFee)}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {msg.role === 'user' && (
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
                        <User className="size-4" />
                      </div>
                    )}
                  </div>
                ))
              )}

              {isSending && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-teal-600" />
                  <span>MediBridge AI is preparing general guidance...</span>
                </div>
              )}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Message Input */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe your general health question (Enter to send, Shift+Enter for new line)..."
                aria-label="Health question input"
                maxLength={1000}
                disabled={isSending}
                className="flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button
                type="submit"
                disabled={isSending || input.trim().length < 2}
                className="h-auto bg-teal-600 px-5 py-2.5 text-white hover:bg-teal-700"
              >
                {isSending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    <Send className="mr-1.5 size-4" />
                    Send
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
