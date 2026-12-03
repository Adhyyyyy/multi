/**
 * Tap-to-Start / Tap-to-Stop Browser Audio Recorder (MediaRecorder API)
 * Designed for mild dementia PhotoVoice creation without press-and-hold strain.
 */

export interface RecordedAudioResult {
  blob: Blob;
  url: string;
  mimeType: string;
  durationSeconds: number;
}

export class TapVoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: BlobPart[] = [];
  private startedAt = 0;

  async start(): Promise<void> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("Microphone recording is not supported in this browser.");
    }

    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const preferredTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
    const mimeType =
      typeof MediaRecorder !== "undefined"
        ? preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || ""
        : "";

    this.chunks = [];
    this.startedAt = Date.now();
    this.mediaRecorder = mimeType
      ? new MediaRecorder(this.stream, { mimeType })
      : new MediaRecorder(this.stream);

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };

    this.mediaRecorder.start();
  }

  stop(): Promise<RecordedAudioResult> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error("Recorder is not active."));
        return;
      }

      const recorder = this.mediaRecorder;
      const elapsed = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(this.chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        this.cleanupStream();
        resolve({ blob, url, mimeType, durationSeconds: elapsed });
      };

      recorder.onerror = () => {
        this.cleanupStream();
        reject(new Error("Could not finish audio recording."));
      };

      recorder.stop();
    });
  }

  cancel(): void {
    try {
      if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
        this.mediaRecorder.stop();
      }
    } catch {
      // Ignore stop error on cancel
    }
    this.cleanupStream();
  }

  private cleanupStream(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
  }
}
