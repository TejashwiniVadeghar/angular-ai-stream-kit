import { Injectable, signal, computed } from '@angular/core';

export type StreamStatus = 'idle' | 'streaming' | 'completed' | 'error' | 'aborted';

export interface StreamOptions {
  endpoint: string;
  payload: Record<string, unknown>;
  headers?: Record<string, string>;
}

@Injectable({ providedIn: 'root' })
export class AiStreamService {
  private abortController: AbortController | null = null;

  // Reactive state via Angular Signals
  readonly content = signal<string>('');
  readonly status = signal<StreamStatus>('idle');
  readonly error = signal<string | null>(null);
  readonly tokenCount = computed(() =>
    this.content().trim() ? this.content().trim().split(/\s+/).length : 0
  );

  async streamResponse(options: StreamOptions): Promise<void> {
    this.abort();
    this.content.set('');
    this.error.set(null);
    this.status.set('streaming');

    this.abortController = new AbortController();

    try {
      const response = await fetch(options.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...options.headers,
        },
        body: JSON.stringify(options.payload),
        signal: this.abortController.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Stream failed with HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;

          const data = trimmed.slice(5).trim();
          if (data === '[DONE]') {
            this.status.set('completed');
            return;
          }

          try {
            const parsed = JSON.parse(data);
            const delta = parsed?.choices?.[0]?.delta?.content ?? parsed?.text ?? '';
            if (delta) {
              this.content.update((prev) => prev + delta);
            }
          } catch {
            // Fallback for plain-text SSE chunks
            this.content.update((prev) => prev + data);
          }
        }
      }

      if (this.status() === 'streaming') {
        this.status.set('completed');
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        this.status.set('aborted');
        return;
      }
      this.error.set(err instanceof Error ? err.message : 'Unknown streaming error');
      this.status.set('error');
    }
  }

  abort(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }
}
