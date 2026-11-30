import { Injectable, signal } from '@angular/core';

type Tone = 'success' | 'error' | 'warning';
interface Feedback {
  tone: Tone;
  message: string;
}

@Injectable()
export class InlineFeedbackService {
  private readonly state = signal<Partial<Record<string, Feedback>>>({});
  readonly messages = this.state.asReadonly();

  success(message: string, location = 'page'): void {
    this.set(location, { tone: 'success', message });
  }

  error(message: string, location = 'page'): void {
    this.set(location, { tone: 'error', message });
  }

  warning(message: string, location = 'page'): void {
    this.set(location, { tone: 'warning', message });
  }

  clear(location: string): void {
    this.set(location, undefined);
  }

  private set(location: string, feedback: Feedback | undefined): void {
    this.state.update(messages => ({ ...messages, [location]: feedback }));
  }
}
