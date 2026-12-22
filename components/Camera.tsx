import React, { useRef, useEffect, useState } from 'react';
import { Camera as CameraIcon, X } from 'lucide-react';

interface CameraProps {
  onCapture: (base64: string) => void;
  onClose: () => void;
}

const Camera: React.FC<CameraProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new DOMException('getUserMedia non disponibile', 'NotSupportedError');
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' } // Prefer back camera
        });
        if (cancelled) {
          // Smontato prima della risoluzione: ferma subito lo stream.
          stream.getTracks().forEach(track => track.stop());
          stream = null;
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          setError('Permesso fotocamera negato o bloccato dal sito (controlla il permesso del browser e che il server invii Permissions-Policy camera=(self)). Puoi caricare una foto dal dispositivo.');
        } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
          setError('Nessuna fotocamera disponibile su questo dispositivo. Puoi caricare una foto dal dispositivo.');
        } else if (name === 'NotReadableError') {
          setError('Fotocamera occupata da un\'altra app. Chiudila e riprova, oppure carica una foto dal dispositivo.');
        } else {
          setError('Impossibile accedere alla fotocamera. Puoi caricare una foto dal dispositivo.');
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleFileFallback = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const base64 = dataUrl.split(',')[1];
      if (base64) onCapture(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to base64 (senza prefisso data URL), come allegato foto
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        const base64 = dataUrl.split(',')[1];
        onCapture(base64);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
      {error ? (
        <div className="text-white p-4 text-center">
            <p className="mb-4">{error}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <label className="px-4 py-2 bg-teal-600 rounded cursor-pointer">
                Carica foto
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handleFileFallback(e.target.files?.[0])}
                />
              </label>
              <button onClick={onClose} className="px-4 py-2 bg-gray-700 rounded">Chiudi</button>
            </div>
        </div>
      ) : (
        <>
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
             <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="absolute w-full h-full object-cover"
             />
             {/* Overlay guide */}
             <div className="absolute border-2 border-white/50 w-64 h-64 rounded-xl pointer-events-none z-10 flex items-center justify-center">
                <p className="text-white/70 text-sm mt-32 font-semibold">Inquadra la scatola</p>
             </div>
             
             <button 
               onClick={onClose}
               className="absolute top-4 right-4 z-20 text-white p-2 bg-black/40 rounded-full"
             >
               <X size={24} />
             </button>
          </div>

          <div className="absolute bottom-8 w-full flex justify-center z-20">
             <canvas ref={canvasRef} className="hidden" />
             <button 
               onClick={handleCapture}
               className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center bg-white/20 active:bg-white/50 transition"
             >
               <div className="w-16 h-16 bg-white rounded-full"></div>
             </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Camera;