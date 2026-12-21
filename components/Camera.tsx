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

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' } // Prefer back camera
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setError('Impossibile accedere alla fotocamera.');
        console.error(err);
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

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
            <button onClick={onClose} className="px-4 py-2 bg-gray-700 rounded">Chiudi</button>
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