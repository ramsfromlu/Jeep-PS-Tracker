import { useEffect, useRef, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';

interface QrCodeProps {
  value: string;
  size?: number;
}

export function QrCode({ value, size = 200 }: QrCodeProps): ReactNode {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!canvasRef.current) return;
    void QRCode.toCanvas(canvasRef.current, value, { width: size, margin: 2 })
      .catch(() => setError('Could not generate QR code'));
  }, [value, size]);

  if (error) return <p className="note note--error">{error}</p>;
  return <canvas ref={canvasRef} width={size} height={size} />;
}
