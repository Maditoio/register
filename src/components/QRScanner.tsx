import { useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface QRScannerProps {
  onScan: (decodedText: string) => void;
  onError?: (error: string) => void;
}

const QRScanner = ({ onScan, onError }: QRScannerProps) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isScanning = useRef(false);

  useEffect(() => {
    const startScanner = async () => {
      if (isScanning.current) return;

      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      try {
        const cameras = await Html5Qrcode.getCameras();
        if (cameras && cameras.length > 0) {
          // Prefer front camera
          const frontCamera = cameras.find(camera => 
            camera.label.toLowerCase().includes('front') || 
            camera.label.toLowerCase().includes('user')
          ) || cameras[0];

          await scanner.start(
            frontCamera.id,
            {
              fps: 10,
              qrbox: { width: 250, height: 250 },
              aspectRatio: 1.0
            },
            (decodedText) => {
              onScan(decodedText);
            },
            undefined
          );
          isScanning.current = true;
        } else {
          onError?.('No cameras found on this device');
        }
      } catch (err: any) {
        console.error('Error starting QR scanner:', err);
        onError?.('Failed to access camera. Please allow camera permissions.');
      }
    };

    startScanner();

    return () => {
      if (scannerRef.current && isScanning.current) {
        scannerRef.current.stop().then(() => {
          scannerRef.current?.clear();
          isScanning.current = false;
        }).catch((err) => {
          console.error('Error stopping scanner:', err);
        });
      }
    };
  }, [onScan, onError]);

  return (
    <div className="qr-scanner-container">
      <div id="qr-reader" style={{ width: '100%' }}></div>
    </div>
  );
};

export default QRScanner;
