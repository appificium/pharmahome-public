import React, { useEffect, useId, useRef, useState } from 'react';
import { X, ScanBarcode, Flashlight, FlashlightOff, Focus } from 'lucide-react';
import {
  buildVideoConstraints,
  continuousFocusConstraints,
  supportsContinuousFocus,
  supportsTapFocus,
  supportsTorch,
  zoomRange,
  tapFocusConstraints,
  torchConstraints,
  zoomConstraints,
  applyBestEffort,
  type ExtendedTrackCapabilities,
  type ZoomRange,
} from '../services/cameraFocus';
import { parseBarcode } from '../services/barcode';

interface BarcodeScannerProps {
  /** Testo grezzo letto dal codice (o digitato a mano), una sola volta. */
  onScan: (rawText: string) => void;
  onClose: () => void;
}

// Scanner barcode/DataMatrix con html5-qrcode caricata in modo dinamico
// (code splitting: la libreria non pesa sul bundle iniziale).
// Formati: DataMatrix GS1 delle nuove confezioni, Code 39 del bollino
// Code 32, EAN-13 retail, Code 128. In basso, fallback con inserimento
// manuale del codice AIC (o Code 32 / A+9 cifre / EAN-13).
// Testi in italiano hardcoded come Camera.tsx e SetupWizard.
const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ onScan, onClose }) => {
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const elementId = `barcode-scanner-${reactId}`;
  const [error, setError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [manualError, setManualError] = useState('');
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [focusSupported, setFocusSupported] = useState(false);
  const [zoom, setZoom] = useState<ZoomRange | null>(null);
  const [zoomValue, setZoomValue] = useState(1);
  const [tapPoint, setTapPoint] = useState<{ x: number; y: number } | null>(null);
  const scannerRef = useRef<{ applyVideoConstraints: (c: MediaTrackConstraints) => Promise<void> } | null>(null);
  const capsRef = useRef<ExtendedTrackCapabilities | null>(null);
  const firedRef = useRef(false);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    let cancelled = false;
    let scanner: { stop: () => Promise<void>; clear: () => void; isScanning: boolean } | null = null;

    const fireOnce = (rawText: string) => {
      if (firedRef.current) return;
      firedRef.current = true;
      onScanRef.current(rawText);
    };

    const start = async () => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setError(
          'Fotocamera non disponibile: serve una connessione sicura (HTTPS). ' +
            'Puoi digitare il codice AIC a mano qui sotto.',
        );
        return;
      }
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
        if (cancelled) return;
        const instance = new Html5Qrcode(elementId, {
          // BarcodeDetector nativo dove disponibile (Chrome Android):
          // decodifica più rapida e meno fotogrammi sfocati scartati.
          experimentalFeatures: { useBarCodeDetectorIfSupported: true },
          formatsToSupport: [
            Html5QrcodeSupportedFormats.DATA_MATRIX,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.CODE_128,
          ],
          verbose: false,
        });
        scanner = instance;
        const scanConfig = {
          fps: 15,
          // Mirino rettangolare largo: il bollino Code 39 è orizzontale,
          // il DataMatrix resta leggibile al centro.
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const width = Math.floor(Math.min(viewfinderWidth * 0.9, viewfinderHeight * 1.4));
            return { width, height: Math.floor(width * 0.62) };
          },
          videoConstraints: buildVideoConstraints(),
        };
        const onDecoded = (decodedText: string) => fireOnce(decodedText);
        const onFrameError = () => {
          // Errore per singolo fotogramma senza codice: normale, ignora.
        };
        try {
          await instance.start({ facingMode: 'environment' }, scanConfig, onDecoded, onFrameError);
        } catch {
          // Vincoli avanzati rifiutati da qualche browser: riprova semplice.
          await instance.start(
            { facingMode: 'environment' },
            { fps: 15, qrbox: scanConfig.qrbox },
            onDecoded,
            onFrameError,
          );
        }
        scannerRef.current = instance;
        // Capacità reali della traccia: autofocus continuo, torcia, zoom.
        try {
          const caps = instance.getRunningTrackCapabilities() as ExtendedTrackCapabilities;
          capsRef.current = caps;
          setTorchSupported(supportsTorch(caps));
          setFocusSupported(supportsContinuousFocus(caps) || supportsTapFocus(caps));
          const range = zoomRange(caps);
          setZoom(range);
          if (range) setZoomValue(range.min);
          if (supportsContinuousFocus(caps)) {
            await applyBestEffort(
              (c) => instance.applyVideoConstraints(c),
              continuousFocusConstraints(),
            );
          }
        } catch {
          // Capacità non leggibili: resta l'autofocus di sistema.
        }
        if (cancelled) {
          // Smontato mentre la fotocamera si avviava: ferma subito.
          await instance.stop().catch(() => undefined);
          instance.clear();
        }
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        const message = err instanceof Error ? `${err.name} ${err.message}` : String(err);
        if (/NotAllowedError|SecurityError|permission/i.test(message)) {
          setError(
            'Permesso fotocamera negato o bloccato dal sito (controlla il permesso del browser ' +
              'e che il server invii Permissions-Policy camera=(self)). ' +
              'Puoi digitare il codice AIC a mano qui sotto.',
          );
        } else if (/NotFoundError|OverconstrainedError|no camera|not found/i.test(message)) {
          setError('Nessuna fotocamera disponibile su questo dispositivo. Puoi digitare il codice AIC a mano qui sotto.');
        } else if (/NotReadableError|in use|busy/i.test(message)) {
          setError('Fotocamera occupata da un\'altra app. Chiudila e riprova, oppure digita il codice AIC a mano qui sotto.');
        } else {
          setError('Impossibile avviare la scansione. Puoi digitare il codice AIC a mano qui sotto.');
        }
      }
    };

    start();

    return () => {
      cancelled = true;
      if (scanner) {
        const instance = scanner;
        scanner = null;
        if (instance.isScanning) {
          instance
            .stop()
            .catch(() => undefined)
            .finally(() => instance.clear());
        } else {
          instance.clear();
        }
      }
    };
    // elementId è stabile per istanza; onScan passa da ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyToScanner = (constraints: MediaTrackConstraints | null) =>
    applyBestEffort(
      (c) => scannerRef.current?.applyVideoConstraints(c) ?? Promise.reject(new Error('scanner fermo')),
      constraints,
    );

  const handleRefocus = async () => {
    // Riattiva l'autofocus continuo; su alcuni device serve un ciclo
    // single-shot -> continuous per forzare una nuova messa a fuoco.
    await applyToScanner(continuousFocusConstraints());
  };

  const handleTorch = async () => {
    const next = !torchOn;
    if (await applyToScanner(torchConstraints(next))) setTorchOn(next);
  };

  const handleZoom = async (value: number) => {
    setZoomValue(value);
    await applyToScanner(zoomConstraints(value));
  };

  const handleTapFocus = async (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    setTapPoint({ x, y });
    window.setTimeout(() => setTapPoint(null), 900);
    const constraints = tapFocusConstraints(x, y, capsRef.current);
    if (constraints) {
      await applyToScanner(constraints);
      // Dopo il tap torna al continuo per seguire la confezione.
      window.setTimeout(() => { void handleRefocus(); }, 1200);
    }
  };

  const handleManualSubmit = () => {
    const code = manualCode.trim();
    if (!code) return;
    if (parseBarcode(code).format === 'unknown') {
      setManualError(
        'Codice non riconosciuto: inserisci il codice AIC a 9 cifre (o 8 senza lo zero iniziale), ' +
          'il codice del bollino o l\'EAN-13. Controlla la cifra di controllo.',
      );
      return;
    }
    setManualError('');
    if (!firedRef.current) {
      firedRef.current = true;
      onScan(code);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="flex items-center justify-between p-4">
        <p className="text-white font-semibold flex items-center gap-2">
          <ScanBarcode size={20} /> Scansiona il codice sulla confezione
        </p>
        <button
          type="button"
          onClick={onClose}
          className="text-white p-2 bg-white/10 rounded-full"
          aria-label="Chiudi scanner"
        >
          <X size={24} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {error ? (
          <p className="text-white text-center bg-red-900/60 border border-red-700 rounded-xl px-4 py-3 max-w-md mx-auto">
            {error}
          </p>
        ) : (
          <>
            <div className="relative w-full max-w-md mx-auto" onClick={handleTapFocus}>
              <div
                id={elementId}
                className="w-full overflow-hidden rounded-xl bg-black [&_video]:w-full [&_video]:rounded-xl"
                style={{ minHeight: 300 }}
              />
              {tapPoint && (
                <div
                  className="absolute w-16 h-16 -ml-8 -mt-8 border-2 border-teal-300 rounded-full pointer-events-none animate-ping"
                  style={{ left: `${tapPoint.x * 100}%`, top: `${tapPoint.y * 100}%` }}
                />
              )}
            </div>
            <div className="flex items-center justify-center gap-3 mt-3 max-w-md mx-auto">
              {focusSupported && (
                <button
                  type="button"
                  onClick={handleRefocus}
                  className="flex items-center gap-2 px-3 py-2 bg-white/10 text-white rounded-lg text-sm"
                >
                  <Focus size={18} /> Rimetti a fuoco
                </button>
              )}
              {torchSupported && (
                <button
                  type="button"
                  onClick={handleTorch}
                  className="flex items-center gap-2 px-3 py-2 bg-white/10 text-white rounded-lg text-sm"
                  aria-pressed={torchOn}
                >
                  {torchOn ? <FlashlightOff size={18} /> : <Flashlight size={18} />}
                  {torchOn ? 'Spegni torcia' : 'Torcia'}
                </button>
              )}
              {zoom && (
                <label className="flex items-center gap-2 text-white/80 text-sm">
                  Zoom
                  <input
                    type="range"
                    min={zoom.min}
                    max={zoom.max}
                    step={zoom.step}
                    value={zoomValue}
                    onChange={(e) => void handleZoom(Number(e.target.value))}
                    className="w-24 accent-teal-400"
                  />
                </label>
              )}
            </div>
            <p className="text-white/70 text-sm text-center mt-3 max-w-md mx-auto">
              Inquadra il DataMatrix, il bollino o il codice a barre della confezione.
              Tieni il telefono a circa 15-20 cm, con buona luce, e tocca il codice
              sullo schermo per mettere a fuoco.
            </p>
          </>
        )}

        <div className="max-w-md mx-auto mt-6 bg-white/10 rounded-xl p-4">
          <label htmlFor={`${elementId}-manual`} className="block text-white text-sm font-medium mb-2">
            Oppure digita il codice AIC
          </label>
          <div className="flex gap-2">
            <input
              id={`${elementId}-manual`}
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white text-gray-900 outline-none focus:ring-2 focus:ring-teal-400"
              placeholder="es. 012345676"
              value={manualCode}
              onChange={(e) => {
                setManualCode(e.target.value);
                setManualError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleManualSubmit();
                }
              }}
            />
            <button
              type="button"
              onClick={handleManualSubmit}
              className="px-4 py-2 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700 transition-colors"
            >
              Usa codice
            </button>
          </div>
          {manualError && <p className="text-red-300 text-sm mt-2">{manualError}</p>}
        </div>
      </div>
    </div>
  );
};

export default BarcodeScanner;
