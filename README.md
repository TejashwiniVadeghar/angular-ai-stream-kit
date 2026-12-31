# ⚡ Angular AI Stream Kit

A lightweight, zero-dependency Angular & TypeScript service for streaming Server-Sent Events (SSE) from LLM endpoints using **Angular Signals** and the native **Fetch Streams API**.

## ✨ Key Features
- **Signal-Driven Reactivity:** Exposes `content`, `status`, `error`, and computed `tokenCount` signals for instant UI updates without manual RxJS subscription cleanup.
- **Graceful Cancellation:** Built-in `AbortController` integration stops in-flight token generation immediately.
- **Format Agnostic:** Handles OpenAI-compatible JSON deltas (`choices[0].delta.content`), generic `{ text }` payloads, and plain-text SSE streams.

## 🚀 Quick Usage

```typescript
import { Component, inject } from '@angular/core';
import { AiStreamService } from './ai-stream.service';

@Component({
  selector: 'app-ai-chat',
  standalone: true,
  template: `
    <button (click)="ask()" [disabled]="stream.status() === 'streaming'">Generate</button>
    <button (click)="stream.abort()" @if (stream.status() === 'streaming') {
  <button (click)="stream.abort()">Stop</button>
}>Stop</button>
    <p>{{ stream.content() }}</p>
    <small>Status: {{ stream.status() }} | Words: {{ stream.tokenCount() }}</small>
  `
})
export class AiChatComponent {
  readonly stream = inject(AiStreamService);

  ask() {
    this.stream.streamResponse({
      endpoint: '/api/chat/stream',
      payload: { prompt: 'Explain Generative UI in two sentences.' }
    });
  }
}
```
