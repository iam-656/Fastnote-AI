'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Loader2, Sparkles } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface MeetingChatbotProps {
  meetingId: string
  hasTranscript: boolean
}

export default function MeetingChatbot({ meetingId, hasTranscript }: MeetingChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const prevMessagesLength = useRef(0)

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/meetings/${meetingId}/chat`)
        if (res.ok) {
          const data = await res.json()
          setMessages(data.messages)
        } else {
          setMessages([{ role: 'assistant', content: 'Hi! Ask me anything about this meeting.' }])
        }
      } catch (e) {
        setMessages([{ role: 'assistant', content: 'Hi! Ask me anything about this meeting.' }])
      } finally {
        setIsInitializing(false)
      }
    }
    fetchHistory()
  }, [meetingId])

  useEffect(() => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current
      container.scrollTop = container.scrollHeight
    }
    prevMessagesLength.current = messages.length
  }, [messages, isLoading])

  const handleSend = async () => {
    if (!input.trim() || !hasTranscript) return

    const userMessage = input.trim()
    setInput('')
    
    const newMessages: Message[] = [...messages, { role: 'user', content: userMessage }]
    setMessages(newMessages)
    setIsLoading(true)

    try {
      const res = await fetch(`http://localhost:8000/api/meetings/${meetingId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages })
      })

      if (!res.ok) {
        throw new Error('Failed to fetch response')
      }

      const data = await res.json()
      setMessages([...newMessages, { role: 'assistant', content: data.reply }])
    } catch (e: any) {
      setMessages([...newMessages, { role: 'assistant', content: `Error: ${e.message || 'Something went wrong.'}` }])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="h-[430px] overflow-hidden flex flex-col">
      {/* Header */}
      <CardHeader className="border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="rounded-md border border-border bg-card p-1.5">
            <Sparkles className="h-4 w-4 text-foreground" />
          </div>
          <div>
            <CardTitle className="text-sm">Ask AI</CardTitle>
            <p className="text-[11px] text-zinc-500">Meeting assistant</p>
          </div>
        </div>
      </CardHeader>

      {/* Messages */}
      <CardContent 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto space-y-4 p-4 scroll-smooth"
      >
        {isInitializing ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-600" />
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-border bg-muted">
                    <Bot className="h-4 w-4 text-muted-foreground" />
                  </div>
                )}
                
                <div className={`
                  max-w-[80%] rounded-2xl px-4 py-2.5 text-sm
                  ${msg.role === 'user' 
                    ? 'rounded-tr-sm bg-primary text-primary-foreground' 
                    : 'rounded-tl-sm border border-border bg-card text-foreground shadow-sm'
                  }
                `}>
                  {msg.content}
                </div>

                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-primary bg-primary">
                    <User className="h-4 w-4 text-primary-foreground" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-border bg-muted">
                  <Bot className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '0.2s' }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '0.4s' }} />
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>

      {/* Input */}
      <div className="border-t border-border bg-muted/50 p-3">
        <div className="relative flex items-center gap-2">
          <Input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend()
            }}
            disabled={!hasTranscript || isLoading}
            placeholder={hasTranscript ? "Ask a question..." : "Transcribe meeting first..."}
            className="h-10"
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || !hasTranscript || isLoading}
            size="icon"
            className="h-10 w-10"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </Card>
  )
}
