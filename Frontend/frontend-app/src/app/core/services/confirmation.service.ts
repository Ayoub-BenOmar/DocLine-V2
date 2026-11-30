import { Injectable, signal } from '@angular/core';

interface Confirmation {
  action: string;
  message: string;
  danger: boolean;
  resolve: (accepted: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmationService {
  private readonly pending = signal<Confirmation | null>(null);
  readonly request = this.pending.asReadonly();

  ask(action: string, message: string, danger = true): Promise<boolean> {
    if (this.pending()) return Promise.resolve(false);
    return new Promise(resolve => this.pending.set({ action, message, danger, resolve }));
  }

  finish(accepted: boolean): void {
    const request = this.pending();
    this.pending.set(null);
    request?.resolve(accepted);
  }
}
