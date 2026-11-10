import { ChatMessage } from "@/types/chat"
import { cn } from "@/lib/utils"
import {
  Play,
  FileText,
  Download,
  Mic,
  Bot,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Target,
  Maximize2,
  X,
  Sparkles,
  Clock,
  EyeOff,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"

interface ChatBubbleProps {
  message: ChatMessage
  senderAvatar?: string
  senderName?: string
}

export function ChatBubble({
  message,
  senderAvatar,
  senderName,
}: ChatBubbleProps) {
  const navigate = useNavigate()
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const isMe = message.isMe
  const isBot = message.sender === "bot"
  const isStoryReply =
    message.type === "story_reply" ||
    Boolean(message.storyReply) ||
    Boolean(message.storyId)

  return (
    <div
      className={cn(
        "flex w-full mb-4 animate-fade-in-up",
        isMe ? "justify-end" : "justify-start",
      )}
    >
      {!isMe && (
        <Avatar
          className={cn(
            "h-8 w-8 mr-2 mt-1 shadow-sm",
            isBot ? "bg-zinc-900 border border-zinc-700" : "",
          )}
        >
          {isBot ? (
            <div className="flex items-center justify-center w-full h-full bg-zinc-950">
              <Bot className="h-5 w-5 text-red-500" />
            </div>
          ) : (
            <>
              <AvatarImage src={senderAvatar} />
              <AvatarFallback>{senderName?.[0]}</AvatarFallback>
            </>
          )}
        </Avatar>
      )}

      <div
        className={cn(
          "max-w-[85%] md:max-w-[60%] rounded-2xl px-4 py-3 relative shadow-sm",
          isMe
            ? "bg-primary text-primary-foreground rounded-br-none"
            : isBot
              ? "bg-zinc-900 text-zinc-100 rounded-bl-none border border-red-900/30"
              : "bg-white dark:bg-zinc-800 text-foreground rounded-bl-none border border-border",
        )}
      >
        {!isMe && senderName && !isBot && (
          <p className="text-[10px] text-primary font-bold mb-1 opacity-80 uppercase tracking-wide">
            {senderName}
          </p>
        )}
        {!isMe && isBot && (
          <p className="text-[10px] text-red-500 font-bold mb-1 opacity-90 uppercase tracking-wide flex items-center gap-1">
            Bot da Verdade <AlertTriangle className="h-3 w-3" />
          </p>
        )}

        {/* Story Reply Preview Card */}
        {isStoryReply && (
          <div
            className={cn(
              "mb-2.5 p-2 rounded-xl text-left border overflow-hidden transition-all",
              isMe
                ? "bg-black/20 border-white/20 text-white"
                : "bg-purple-950/20 border-purple-500/20 text-zinc-200",
            )}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold mb-1.5 text-amber-300">
              <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
              <span>Resposta ao Story</span>
              {message.storyReply?.sport && (
                <span className="text-[10px] opacity-75 font-normal">
                  • {message.storyReply.sport}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              {/* Miniatura ou Placeholder de status */}
              {message.storyReply?.thumbUrl &&
              !message.storyReply?.isUnavailable ? (
                <div
                  onClick={() => {
                    if (message.storyReply?.storyId) {
                      navigate(`/?story=${message.storyReply.storyId}`)
                    }
                  }}
                  className="relative w-12 h-16 rounded-md overflow-hidden bg-black/40 border border-white/20 shrink-0 cursor-pointer group"
                  title="Toque para ver o Story"
                >
                  <img
                    src={message.storyReply.thumbUrl}
                    alt="Miniatura do Story"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  {message.storyReply.mediaType === "video" && (
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 text-white fill-white" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-12 h-16 rounded-md bg-zinc-900/60 border border-dashed border-white/20 flex flex-col items-center justify-center p-1 text-center shrink-0">
                  {message.storyReply?.isUnavailable ? (
                    <>
                      <Clock className="w-4 h-4 text-amber-400/80 mb-0.5" />
                      <span className="text-[8px] text-zinc-400 font-medium leading-tight">
                        Expirado
                      </span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-4 h-4 text-zinc-500 mb-0.5" />
                      <span className="text-[8px] text-zinc-400 font-medium leading-tight">
                        Story
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Informações textuais da referência */}
              <div className="flex-1 min-w-0">
                {message.storyReply?.caption ? (
                  <p className="text-xs line-clamp-2 italic text-zinc-200">
                    "{message.storyReply.caption}"
                  </p>
                ) : (
                  <p className="text-xs text-zinc-300">
                    {message.storyReply?.isUnavailable
                      ? "Story expirado ou indisponível"
                      : "Story compartilhado"}
                  </p>
                )}

                {message.storyReply?.storyId &&
                  !message.storyReply?.isUnavailable && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/?story=${message.storyReply?.storyId}`)
                      }
                      className="text-[10px] text-amber-300 hover:text-amber-200 underline font-medium mt-1 inline-block"
                    >
                      Ver Story original →
                    </button>
                  )}
              </div>
            </div>
          </div>
        )}

        {/* Text Message or Story Reply Body */}
        {(message.type === "text" || message.type === "story_reply") && (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {message.text}
          </p>
        )}

        {/* Evaluation Message */}
        {message.type === "evaluation" && message.evaluationData && (
          <div className="space-y-3 mt-1">
            <p className="text-sm leading-relaxed mb-2">{message.text}</p>
            <Card className="bg-black/40 border-red-500/30">
              <CardHeader className="p-3 pb-1">
                <CardTitle className="text-xs font-bold text-red-400 uppercase tracking-widest flex items-center justify-between">
                  Relatório Técnico
                  <Badge
                    variant="outline"
                    className="border-red-500/50 text-red-400 text-[10px]"
                  >
                    CONFIDENCIAL
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 pt-2 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-300">
                    Score Geral
                  </span>
                  <span className="text-2xl font-black text-white">
                    {message.evaluationData.score}
                    <span className="text-xs text-zinc-500 font-normal">
                      /100
                    </span>
                  </span>
                </div>
                <Progress
                  value={message.evaluationData.score}
                  className="h-2 bg-zinc-800"
                />

                <div className="bg-red-950/30 p-2 rounded border border-red-900/30">
                  <p className="text-xs text-red-200 font-medium leading-relaxed">
                    <span className="font-bold text-red-500">
                      REALITY CHECK:
                    </span>{" "}
                    {message.evaluationData.realityCheck}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="space-y-1">
                    <p className="text-[10px] text-zinc-400 font-bold flex items-center gap-1">
                      <TrendingUp className="h-3 w-3 text-green-500" /> PONTOS
                      FORTES
                    </p>
                    <ul className="text-[10px] text-zinc-300 list-disc list-inside">
                      {message.evaluationData.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] text-zinc-400 font-bold flex items-center gap-1">
                      <TrendingDown className="h-3 w-3 text-red-500" /> PONTOS
                      FRACOS
                    </p>
                    <ul className="text-[10px] text-zinc-300 list-disc list-inside">
                      {message.evaluationData.weaknesses.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500">Veredito:</span>
                    <span className="font-bold text-white tracking-wide">
                      {message.evaluationData.verdict}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Image Message */}
        {message.type === "image" && (
          <div className="space-y-1.5 my-1">
            <div
              className="rounded-lg overflow-hidden shadow-xs relative group cursor-pointer bg-black/5"
              onClick={() => setIsLightboxOpen(true)}
            >
              <img
                src={message.mediaUrl}
                alt="Foto enviada no chat"
                className="w-full h-auto max-h-[300px] object-cover rounded-lg group-hover:scale-[1.02] transition-transform duration-200"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <span className="p-2 rounded-full bg-black/50 text-white backdrop-blur-xs">
                  <Maximize2 className="h-4 w-4" />
                </span>
              </div>
            </div>

            {/* Lightbox / Zoom em tela cheia */}
            <Dialog open={isLightboxOpen} onOpenChange={setIsLightboxOpen}>
              <DialogContent className="max-w-4xl p-1 bg-black/95 border-none text-white overflow-hidden shadow-2xl">
                <DialogTitle className="sr-only">
                  Visualizar Imagem em Tela Cheia
                </DialogTitle>
                <div className="relative flex flex-col items-center justify-center max-h-[85vh] p-2">
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(false)}
                    className="absolute top-2 right-2 z-30 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                    title="Fechar"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <img
                    src={message.mediaUrl}
                    alt="Foto em tela cheia"
                    className="max-h-[80vh] w-auto max-w-full object-contain rounded-md"
                  />
                  {message.text && (
                    <p className="text-xs text-zinc-300 mt-2 px-3 py-1 bg-white/10 rounded-full text-center">
                      {message.text}
                    </p>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}

        {/* Video Message */}
        {message.type === "video" && (
          <div className="rounded-lg overflow-hidden my-1 relative group cursor-pointer shadow-sm">
            <img
              src={message.mediaUrl}
              alt="Video thumbnail"
              className="w-full h-auto max-h-[300px] object-cover opacity-90"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
              <div className="h-12 w-12 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center border border-white/60 shadow-lg">
                <Play className="h-5 w-5 text-white fill-white ml-1" />
              </div>
            </div>
          </div>
        )}

        {/* Document Message */}
        {message.type === "document" && (
          <div className="flex items-center gap-3 bg-background/10 rounded-xl p-3 border border-current/10">
            <div className="h-10 w-10 bg-background/20 rounded-lg flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">
                {message.fileName}
              </p>
              <p className="text-[10px] opacity-70">PDF • 2.4 MB</p>
            </div>
            <button className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-background/10 transition-colors">
              <Download className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Audio Message */}
        {message.type === "audio" && (
          <div className="flex items-center gap-3 min-w-[180px] py-1">
            <button className="h-10 w-10 rounded-full bg-background/20 flex items-center justify-center shrink-0 hover:bg-background/30 transition-colors">
              <Play className="h-4 w-4 fill-current" />
            </button>
            <div className="flex-1 space-y-1.5">
              <div className="h-1.5 w-full bg-current/20 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-current rounded-full" />
              </div>
              <p className="text-[10px] opacity-70 font-medium">0:15 / 1:30</p>
            </div>
            <Mic className="h-4 w-4 opacity-50" />
          </div>
        )}

        <div
          className={cn(
            "text-[10px] mt-1 text-right w-full block",
            isMe
              ? "text-primary-foreground/70"
              : isBot
                ? "text-zinc-500"
                : "text-muted-foreground",
          )}
        >
          {message.time || message.timestamp}
        </div>
      </div>
    </div>
  )
}
