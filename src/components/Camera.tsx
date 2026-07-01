import { useEffect, useRef, useState } from 'react';

export interface CameraProps {
  /** Called once the video's metadata has loaded and playback has started. */
  onVideoReady?: (video: HTMLVideoElement) => void;
  /** Optional ref for the overlay canvas. If omitted, an internal ref is used. */
  canvasRef?: React.RefObject<HTMLCanvasElement>;
  /** Overlay UI (question card, bubbles, etc.) rendered above the video + canvas. */
  children?: React.ReactNode;
}

function Camera({ onVideoReady, canvasRef, children }: CameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const internalCanvasRef = useRef<HTMLCanvasElement>(null);
  const resolvedCanvasRef = canvasRef ?? internalCanvasRef;
  const streamRef = useRef<MediaStream | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    const video = videoRef.current;

    async function startCamera() {
      if (!video) return;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        video.srcObject = stream;

        const handleLoadedMetadata = () => {
          void video.play().then(() => {
            if (!cancelled) {
              onVideoReady?.(video);
            }
          }).catch((playErr) => {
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
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to access the camera.'
          );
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
  }, []);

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
