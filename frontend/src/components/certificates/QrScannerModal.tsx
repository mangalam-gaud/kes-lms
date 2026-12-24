import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, Upload, X } from 'lucide-react';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (credentialId: string) => void;
}

export function extractCredentialId(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const match = parsed.pathname.match(/\/verify\/([A-Za-z0-9_-]{8,128})/);
    if (match?.[1]) return match[1];
  } catch {
    // Not a full URL; check path or bare token
  }

  const pathMatch = trimmed.match(/\/verify\/([A-Za-z0-9_-]{8,128})/);
  if (pathMatch?.[1]) return pathMatch[1];

  if (/^[A-Za-z0-9_-]{8,128}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export default function QrScannerModal({ open, onClose, onDetected }: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState('');
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    let rafId = 0;

    async function startCamera() {
      setCameraError('');
      setScanError('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is unavailable in this browser. Upload a QR image below instead.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const tick = () => {
          if (!active) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imgData.data, imgData.width, imgData.height);
              if (code?.data) {
                const id = extractCredentialId(code.data);
                if (id) {
                  onDetected(id);
                  return;
                }
                setScanError('QR code scanned, but it is not a valid K.E.S. Shroff certificate.');
              }
            }
          }
          rafId = window.requestAnimationFrame(tick);
        };

        rafId = window.requestAnimationFrame(tick);
      } catch {
        if (active) {
          setCameraError('Camera permission was declined or unavailable. Upload a certificate QR image below.');
        }
      }
    }

    void startCamera();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open, onClose, onDetected]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setScanError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setScanError('Unable to read image.');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (!code?.data) {
          setScanError('No QR code found in the selected image.');
          return;
        }
        const id = extractCredentialId(code.data);
        if (!id) {
          setScanError('The QR code does not match a valid certificate ID.');
          return;
        }
        onDetected(id);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setScanError('Could not load the selected image.');
    };
    img.src = objectUrl;
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan certificate QR code"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-card shadow-app-frame">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-brass" />
            <h2 className="text-[15px] font-semibold text-foreground">Scan Certificate QR</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {cameraError ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-secondary/40 px-4 text-center text-[13px] text-muted-foreground">
              {cameraError}
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-lg border border-border bg-black">
              <video ref={videoRef} playsInline muted className="h-56 w-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-36 w-36 rounded-lg border-2 border-white/80" />
              </div>
            </div>
          )}

          {scanError && (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive">
              {scanError}
            </p>
          )}

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-secondary/50 px-4 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary">
            <Upload className="h-4 w-4 text-brass" />
            <span>Upload QR image instead</span>
            <input type="file" accept="image/*" onChange={handleImageUpload} className="sr-only" />
          </label>
        </div>
      </div>
    </div>
  );
}
