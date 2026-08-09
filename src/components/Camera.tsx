import { useEffect, useRef, useState } from 'react';

export interface CameraProps {
  /** Called once the video's metadata has loaded and playback has started. */
  onVideoReady?: (video: HTMLVideoElement) => void;
  /** Optional ref for the overlay canvas. If omitted, an internal ref is used. */
  canvasRef?: React.RefObject<HTMLCanvasElement>;
  /** Overlay UI (question card, bubbles, etc.) rendered above the video + canvas. */
  children?: React.ReactNode;
}

// Common phone-as-webcam / virtual-camera app names. When a real webcam is
// also present, these are skipped by default so a phone doesn't silently
// win over the laptop's built-in camera.
const PHONE_OR_VIRTUAL_CAMERA_KEYWORDS = [
  'droidcam',
  'iriun',
  'epoccam',
  'camo',
  'ivcam',
  'phone link',
  'your phone',
  'obs virtual',
  'virtual camera',
  'ndi',
];

function isLikelyPhoneOrVirtualCamera(label: string): boolean {
  const lower = label.toLowerCase();
  return PHONE_OR_VIRTUAL_CAMERA_KEYWORDS.some((keyword) => lower.includes(keyword));
}

function Camera({ onVideoReady, canvasRef, children }: CameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const internalCanvasRef = useRef<HTMLCanvasElement>(null);
  const resolvedCanvasRef = canvasRef ?? internalCanvasRef;
  const streamRef = useRef<MediaStream | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  // Phase 1 (runs once): grab permission with a generic request, read back
  // the real device list + labels (only available post-permission), then
  // release that temp stream and pick a default device — preferring a real
  // webcam over any phone/virtual-camera app when both are present.
  useEffect(() => {
    let cancelled = false;

    async function pickDevice() {
      try {
        const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
        tempStream.getTracks().forEach((track) => track.stop());

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        if (cancelled) return;

        const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
        setDevices(videoInputs);

        const preferred =
          videoInputs.find((d) => !isLikelyPhoneOrVirtualCamera(d.label)) ??
          videoInputs[0] ??
          null;
        setSelectedDeviceId(preferred?.deviceId ?? null);
      } catch (err) {
        console.error('Camera: initial getUserMedia failed', err);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to access the camera.');
        }
      }
    }

    void pickDevice();
    return () => {
      cancelled = true;
    };
  }, []);

  // Phase 2: stream the currently selected device into the <video> element.
  // Re-runs whenever the user switches cameras via the picker below.
  useEffect(() => {
    if (!selectedDeviceId) return undefined;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    const video = videoRef.current;
    const deviceId = selectedDeviceId;

    async function startCamera() {
      if (!video) return;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: deviceId } },
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = stream;
        video.srcObject = stream;

        const handleLoadedMetadata = () => {
          void video
            .play()
            .then(() => {
              if (!cancelled) {
                onVideoReady?.(video);
              }
            })
            .catch((playErr) => {
              console.error('Camera: video.play() failed', playErr);
            });
        };

        video.addEventListener('loadedmetadata', handleLoadedMetadata, { once: true });

        // Keep canvas intrinsic pixel size synced to the video's rendered client size.
        const canvas = resolvedCanvasRef.current;
        if (canvas) {
          resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
              const { width, height } = entry.contentRect;
              canvas.width = Math.round(width);
              canvas.height = Math.round(height);
            }
          });
          resizeObserver.observe(video);
        }
      } catch (err) {
        console.error('Camera: getUserMedia failed', err);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to access the camera.');
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();

      const stream = streamRef.current;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (video) {
        video.srcObject = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDeviceId]);

  return (
    <div className="relative h-screen w-screen animate-[screen-fade_250ms_ease-out] overflow-hidden bg-bg">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="absolute inset-0 h-full w-full -scale-x-100 object-cover"
      />
      <canvas
        ref={resolvedCanvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100"
      />
      {devices.length > 1 && (
        <select
          value={selectedDeviceId ?? ''}
          onChange={(e) => setSelectedDeviceId(e.target.value)}
          className="absolute bottom-4 left-4 z-20 rounded-full border border-white/20 bg-black/60 px-3 py-1 font-kanit text-xs text-white"
        >
          {devices.map((d, i) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || `Camera ${i + 1}`}
            </option>
          ))}
        </select>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <p className="max-w-md px-6 text-center font-kanit text-xl text-white">
            Camera unavailable: {error}
            <br />
            Please allow camera access and reload the page.
          </p>
        </div>
      )}
      {children}
    </div>
  );
}

export default Camera;
