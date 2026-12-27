import { useCallback, useEffect, useRef } from 'react'
import type { Sharing, SharingAnswer } from '../api/test-api'
import type { SharedDevices } from './useSharing'

type Viewer = SharingAnswer['viewers'][number]
type Streams = Pick<SharedDevices, 'camera' | 'screen'>
/** Only helps two browsers find each other; the video never passes through it. */
export const connection = () =>
  new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }],
  })
/** The whole description at once, with every address that was found. */
export const described = async (peer: RTCPeerConnection) => {
  if (peer.iceGatheringState !== 'complete')
    await new Promise<void>((done) => {
      const timer = window.setTimeout(done, 2000)
      peer.addEventListener('icegatheringstatechange', () => {
        if (peer.iceGatheringState !== 'complete') return
        window.clearTimeout(timer)
        done()
      })
    })
  return peer.localDescription!.sdp
}

const watchable = async (stream: MediaStream | null) => {
  if (!stream) return null
  const video = document.createElement('video')
  video.muted = true
  video.srcObject = stream
  await video.play().catch(() => {})
  return video
}
/** One still picture, small enough to send every few seconds. */
const picture = (video: HTMLVideoElement | null, width: number) => {
  if (!video?.videoWidth) return null
  const canvas = document.createElement('canvas')
  canvas.width = Math.min(width, video.videoWidth)
  canvas.height = (canvas.width * video.videoHeight) / video.videoWidth
  canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.45)
}

/**
 * Shows the streams to every Admin who watches: straight from browser to
 * browser, or as still pictures where a network does not allow that.
 */
export function useBroadcast({ camera, screen }: Streams) {
  const peers = useRef(new Map<string, RTCPeerConnection>())
  const viewers = useRef<Viewer[]>([])
  const videos = useRef<(HTMLVideoElement | null)[]>([])
  const close = useCallback(() => {
    peers.current.forEach((peer) => peer.close())
    peers.current.clear()
  }, [])
  useEffect(() => {
    let current = true
    void Promise.all([camera, screen].map(watchable)).then((made) => {
      if (current) videos.current = made
    })
    // Changed streams need new connections.
    return () => {
      current = false
      close()
    }
  }, [camera, close, screen])

  /** Says whether somebody new watches, who still needs an offer. */
  const receive = useCallback(
    (next: Viewer[]) => {
      viewers.current = next
      for (const [id, peer] of peers.current) {
        const viewer = next.find((item) => item.viewer === id)
        if (!viewer || peer.connectionState === 'failed') {
          peer.close()
          peers.current.delete(id)
        } else if (viewer.answer && peer.signalingState === 'have-local-offer')
          void peer
            .setRemoteDescription({ type: 'answer', sdp: viewer.answer })
            .catch(() => {})
      }
      return (
        typeof RTCPeerConnection === 'function' &&
        camera !== null &&
        screen !== null &&
        next.some(({ viewer }) => !peers.current.has(viewer))
      )
    },
    [camera, screen],
  )
  const outgoing = useCallback(async (): Promise<
    Pick<Sharing, 'camera' | 'screen' | 'offers'>
  > => {
    const offers: Sharing['offers'] = []
    if (camera && screen && typeof RTCPeerConnection === 'function')
      for (const { viewer } of viewers.current) {
        if (peers.current.has(viewer)) continue
        const peer = connection()
        peers.current.set(viewer, peer)
        // The Admin tells them apart by this order.
        for (const stream of [camera, screen])
          peer.addTrack(stream.getVideoTracks()[0]!, stream)
        await peer.setLocalDescription(await peer.createOffer())
        offers.push({ viewer, sdp: await described(peer) })
      }
    const wanted = viewers.current.some((viewer) => viewer.pictures)
    return {
      offers,
      camera: wanted ? picture(videos.current[0] ?? null, 320) : null,
      screen: wanted ? picture(videos.current[1] ?? null, 960) : null,
    }
  }, [camera, screen])
  return { outgoing, receive }
}
