import { useEffect, useRef, useState } from "react"
import { AlertCircle, Loader2, Play, Volume2, VolumeX } from "lucide-react"

interface HlsPlayerProps {
  src?: string | null
  poster?: string
  title?: string
  className?: string
  autoPlay?: boolean
}

/**
 * Robust HLS Player component.
 * Uses native HLS on Safari / iOS (via HTML5 video canPlayType),
 * and dynamically loads hls.js via CDN (esm) for Chrome / Firefox / Android.
 */
export function HlsPlayer({
  src,
  poster,
  title,
  className = "",
  autoPlay = true,
}: HlsPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) {
      setLoading(false)
      return
    }

    let hlsInstance: any = null
    let isDestroyed = false

    setLoading(true)
    setError(null)

    const canPlayNativeHls = video.canPlayType("application/vnd.apple.mpegurl")

    if (canPlayNativeHls) {
      // Native Safari / iOS
      video.src = src
      const onLoaded = () => {
        if (!isDestroyed) {
          setLoading(false)
          if (autoPlay) {
            video.play().catch(() => {
              // Autoplay policy might require muted
              video.muted = true
              setIsMuted(true)
              video.play().catch(() => {})
            })
          }
        }
      }
      const onError = () => {
        if (!isDestroyed) {
          setLoading(false)
          setError("Aguardando sinal ou codec de vídeo...")
        }
      }
      video.addEventListener("loadedmetadata", onLoaded)
      video.addEventListener("error", onError)

      return () => {
        isDestroyed = true
        video.removeEventListener("loadedmetadata", onLoaded)
        video.removeEventListener("error", onError)
      }
    } else {
      // Load hls.js dynamically via script tag
      const initHls = (Hls: any) => {
        if (isDestroyed) return
        if (Hls && Hls.isSupported()) {
          // Cloudflare live manifests behave best with stable live edge and liveDurationInfinity
          hlsInstance = new Hls({
            enableWorker: true,
            lowLatencyMode: false,
            liveDurationInfinity: true,
            liveSyncDurationCount: 3,
            backBufferLength: 60,
            manifestLoadingTimeOut: 10000,
            manifestLoadingMaxRetry: 6,
            levelLoadingTimeOut: 10000,
            levelLoadingMaxRetry: 6,
            fragLoadingTimeOut: 15000,
            fragLoadingMaxRetry: 6,
          })

          let retryTimer: NodeJS.Timeout | null = null

          const scheduleRetry = (delayMs = 8000) => {
            if (isDestroyed || retryTimer) return
            setLoading(true)
            setError(null)
            retryTimer = setTimeout(() => {
              retryTimer = null
              if (isDestroyed || !hlsInstance) return
              try {
                hlsInstance.loadSource(src)
                hlsInstance.startLoad()
              } catch {
                // non-blocking
              }
            }, delayMs)
          }

          hlsInstance.loadSource(src)
          hlsInstance.attachMedia(video)

          hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
            if (isDestroyed) return
            if (retryTimer) {
              clearTimeout(retryTimer)
              retryTimer = null
            }
            setLoading(false)
            setError(null)
            if (autoPlay) {
              video.play().catch(() => {
                video.muted = true
                setIsMuted(true)
                video.play().catch(() => {})
              })
            }
          })

          hlsInstance.on(Hls.Events.FRAG_LOADED, () => {
            if (isDestroyed) return
            setLoading(false)
            setError(null)
          })

          // Handle fragment / playback stall gracefully
          const onStalled = () => {
            if (isDestroyed || !video) return
            if (video.paused) {
              video.play().catch(() => {})
            }
          }
          video.addEventListener("stalled", onStalled)
          video.addEventListener("waiting", onStalled)

          hlsInstance.on(Hls.Events.ERROR, (_event: any, data: any) => {
            if (isDestroyed) return
            if (data.fatal) {
              console.warn(
                "[HlsPlayer] Fatal HLS error:",
                data.type,
                data.details,
              )
              switch (data.type) {
                case Hls.ErrorTypes.NETWORK_ERROR:
                  // Manifest or fragment network failure (e.g. OBS not connected yet)
                  // Try to restart load or schedule a retry
                  try {
                    hlsInstance.startLoad()
                  } catch {
                    scheduleRetry(8000)
                  }
                  scheduleRetry(8000)
                  break
                case Hls.ErrorTypes.MEDIA_ERROR:
                  try {
                    hlsInstance.recoverMediaError()
                  } catch {
                    scheduleRetry(8000)
                  }
                  break
                default:
                  // For unknown / non-recoverable fatal errors, don't permanently die:
                  // keep trying so when the broadcaster connects OBS, playback auto-starts
                  try {
                    hlsInstance.destroy()
                  } catch {
                    // ignore
                  }
                  setError("Aguardando início do sinal via OBS Studio...")
                  setLoading(true)
                  setTimeout(() => {
                    if (!isDestroyed && (window as any).Hls) {
                      initHls((window as any).Hls)
                    }
                  }, 8000)
                  break
              }
            }
          })
        } else {
          video.src = src
          setLoading(false)
        }
      }

      const loadHlsScript = () => {
        const existingScript = document.getElementById("hls-js-script")
        if (existingScript && (window as any).Hls) {
          initHls((window as any).Hls)
          return
        }

        const script = document.createElement("script")
        script.id = "hls-js-script"
        script.src =
          "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js"
        script.async = true
        script.onload = () => {
          if (!isDestroyed && (window as any).Hls) {
            initHls((window as any).Hls)
          }
        }
        script.onerror = () => {
          if (!isDestroyed) {
            video.src = src
            setLoading(false)
          }
        }
        document.head.appendChild(script)
      }

      loadHlsScript()

      return () => {
        isDestroyed = true
        if (hlsInstance) {
          try {
            hlsInstance.destroy()
          } catch {
            // ignore
          }
        }
      }
    }
  }, [src, autoPlay])

  // Keep isMuted and isPlaying in sync with real HTMLMediaElement events
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const syncMuted = () => {
      setIsMuted(video.muted)
    }
    const syncPlay = () => {
      setIsPlaying(!video.paused)
    }

    // Initial read from DOM element
    syncMuted()
    syncPlay()

    video.addEventListener("volumechange", syncMuted)
    video.addEventListener("play", syncPlay)
    video.addEventListener("pause", syncPlay)

    return () => {
      video.removeEventListener("volumechange", syncMuted)
      video.removeEventListener("play", syncPlay)
      video.removeEventListener("pause", syncPlay)
    }
  }, [])

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      video.play().catch(() => {})
    } else {
      video.pause()
    }
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    const nextMuted = !video.muted
    video.muted = nextMuted
    setIsMuted(nextMuted)
    // If unmuting while paused, attempt playback
    if (!nextMuted && video.paused) {
      video.play().catch(() => {})
    }
  }

  return (
    <div
      className={`relative w-full h-full bg-black flex items-center justify-center overflow-hidden ${className}`}
    >
      <video
        ref={videoRef}
        playsInline
        muted={isMuted}
        poster={poster}
        className="w-full h-full object-contain"
        aria-label={title || "Transmissão ao vivo"}
      />

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-10 text-white gap-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="text-xs text-zinc-300">
            Carregando transmissão HLS...
          </span>
        </div>
      )}

      {error && !loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-10 text-white p-6 text-center">
          <AlertCircle className="w-10 h-10 text-amber-500 mb-2" />
          <p className="text-sm font-semibold">{error}</p>
          <span className="text-xs text-zinc-400 mt-1">
            Aguardando início do sinal via OBS Studio ou Larix Broadcaster.
          </span>
        </div>
      )}

      {/* Floating control buttons */}
      <div className="absolute bottom-3 right-3 flex items-center gap-2 z-20">
        <button
          type="button"
          onClick={toggleMute}
          className="bg-black/60 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-md transition-colors"
          title={isMuted ? "Ativar som" : "Desativar som"}
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>
        <button
          type="button"
          onClick={togglePlay}
          className="bg-black/60 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-md transition-colors"
          title={isPlaying ? "Pausar" : "Reproduzir"}
        >
          <Play
            className={`w-4 h-4 ${isPlaying ? "opacity-40" : "opacity-100"}`}
          />
        </button>
      </div>
    </div>
  )
}
