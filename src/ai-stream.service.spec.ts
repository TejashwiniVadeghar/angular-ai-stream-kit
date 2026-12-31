import { TestBed } from '@angular/core/testing';
import { AiStreamService } from './ai-stream.service';

describe('AiStreamService', () => {
  let service: AiStreamService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AiStreamService);
  });

  it('should initialize with idle state and empty content', () => {
    expect(service.status()).toBe('idle');
    expect(service.content()).toBe('');
    expect(service.tokenCount()).toBe(0);
    expect(service.error()).toBeNull();
  });

  it('should stream OpenAI-compatible SSE chunks and update signals', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"Hello "}}]}\n\n'));
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"World"}}]}\n\n'));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });

    spyOn(window, 'fetch').and.returnValue(
      Promise.resolve(new Response(stream, { status: 200 }))
    );

    await service.streamResponse({
      endpoint: '/api/test',
      payload: { prompt: 'Hi' },
    });

    expect(service.content()).toBe('Hello World');
    expect(service.tokenCount()).toBe(2);
    expect(service.status()).toBe('completed');
  });

  it('should set status to error on failed HTTP response', async () => {
    spyOn(window, 'fetch').and.returnValue(
      Promise.resolve(new Response(null, { status: 500 }))
    );

    await service.streamResponse({
      endpoint: '/api/test',
      payload: { prompt: 'Hi' },
    });

    expect(service.status()).toBe('error');
    expect(service.error()).toContain('500');
  });
});
