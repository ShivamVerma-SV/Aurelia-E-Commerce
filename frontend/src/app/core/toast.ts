import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Toast {
  readonly message = signal('');
  private timeout?: ReturnType<typeof setTimeout>;

  show(message: string): void {
    clearTimeout(this.timeout);
    this.message.set(message);
    this.timeout = setTimeout(() => this.message.set(''), 4400);
  }

  dismiss(): void {
    clearTimeout(this.timeout);
    this.message.set('');
  }
}
