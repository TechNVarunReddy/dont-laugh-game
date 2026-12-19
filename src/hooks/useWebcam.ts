import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

export type WebcamStatus = 'idle' | 'requesting' | 'active' | 'off' | 'error'

export type WebcamErrorCode =
  | 'unsupported'
  | 'insecure'
  | 'denied'
  | 'not-found'
  | 'in-use'
  | 'disconnected'
  | 'unknown'

export interface WebcamError {
  code: WebcamErrorCode
  title: string
  message: string
}

function describeError(err: unknown): WebcamError {
  const name = err instanceof DOMException || err instanceof Error ? err.name : ''
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return {
        code: 'denied',
        title: 'Camera permission denied',
        message:
          'We need your webcam to watch for smiles. Click the camera icon in your browser\'s address bar, allow access, then try again.',
      }
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return {
        code: 'not-found',
        title: 'No webcam found',
        message: 'We could not find a camera on this device. Plug one in (or enable it in your system settings) and try again.',
      }
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return {
        code: 'in-use',
        title: 'Camera is busy',
        message: 'Your camera seems to be in use by another app or tab (Zoom, Meet, OBS...). Close it there and try again.',
      }
    default:
      return {
        code: 'unknown',
        title: 'Could not start the camera',
        message: err instanceof Error ? err.message : 'An unexpected error occurred while starting the camera.',
      }
  }
}

export function getCameraSupportError(): WebcamError | null {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return {
      code: 'insecure',
      title: 'Secure connection required',
      message: 'Browsers only allow webcam access on https:// pages or on localhost. Open the game via localhost or an https URL.',
    }
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return {
      code: 'unsupported',
      title: 'Browser not supported',
      message: 'Your browser does not support webcam access. Try the latest Chrome, Edge, Firefox or Safari.',
    }
  }
  return null
}

/**
 * Manages the webcam stream for a <video> element. The stream is always
 * stopped on unmount, so leaving the game turns the camera light off.
 */
export function useWebcam(videoRef: RefObject<HTMLVideoElement | null>) {
  const [status, setStatus] = useState<WebcamStatus>('idle')
  const [error, setError] = useState<WebcamError | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const requestIdRef = useRef(0)

  const releaseStream = useCallback(() => {
    const stream = streamRef.current
    if (stream) {
      stream.getTracks().forEach((t) => {
        t.onended = null
        t.stop()
      })
    }
    streamRef.current = null
    const video = videoRef.current
    if (video) {
      video.pause()
      video.srcObject = null
    }
  }, [videoRef])

  const start = useCallback(async () => {
    const supportError = getCameraSupportError()
    if (supportError) {
      setError(supportError)
      setStatus('error')
      return
    }
    const requestId = ++requestIdRef.current
    releaseStream()
    setError(null)
    setStatus('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
      })
      // A newer start()/stop() call superseded this one.
      if (requestId !== requestIdRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      streamRef.current = stream
      const [track] = stream.getVideoTracks()
      if (track) {
        track.onended = () => {
          if (streamRef.current !== stream) return
          releaseStream()
          setError({
            code: 'disconnected',
            title: 'Camera disconnected',
            message: 'The camera stopped sending video (it may have been unplugged or taken by another app).',
          })
          setStatus('error')
        }
      }
      const video = videoRef.current
      if (video) {
        video.srcObject = stream
        video.muted = true
        video.playsInline = true
        await video.play().catch(() => undefined)
      }
      setStatus('active')
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(describeError(err))
      setStatus('error')
    }
  }, [releaseStream, videoRef])

  const stop = useCallback(() => {
    requestIdRef.current++
    releaseStream()
    setStatus('off')
  }, [releaseStream])

  // Always release the camera when the component using it unmounts.
  useEffect(() => {
    return () => {
      requestIdRef.current++
      releaseStream()
    }
  }, [releaseStream])

  return { status, error, start, stop }
}
