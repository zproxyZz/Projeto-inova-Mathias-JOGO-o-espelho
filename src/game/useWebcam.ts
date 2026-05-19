import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Solicita acesso à webcam e devolve o MediaStream + estado.
 * Quando `enabled` vira true, pede permissão. Em caso de falha,
 * `error` é preenchido (o jogo continua sem vídeo).
 */
export function useWebcam(enabled: boolean) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);

  const request = useCallback(async () => {
    setError(null);
    try {
      if (!window.isSecureContext) {
        throw new Error("A câmera requer HTTPS. Abra o site em conexão segura.");
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Câmera indisponível neste navegador.");
      }
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = s;
      setStream(s);
    } catch (e: any) {
      const name = e?.name || "";
      let msg = e?.message || "Não foi possível acessar a câmera.";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        msg = "Permissão da câmera negada. Toque para tentar de novo e permita o acesso.";
      } else if (name === "NotFoundError") {
        msg = "Nenhuma câmera encontrada no dispositivo.";
      } else if (name === "NotReadableError") {
        msg = "A câmera está em uso por outro aplicativo.";
      }
      setError(msg);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void request();
  }, [enabled, attempt, request]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { stream, error, retry };
}