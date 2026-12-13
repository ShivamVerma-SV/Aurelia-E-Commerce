import { computed, Injectable, signal } from '@angular/core';
import { Session } from './models';

const sessionKey = 'aurelia.session';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  readonly #session = signal<Session | null>(this.restore());
  readonly user = computed(() => this.#session()?.user ?? null);
  readonly token = computed(() => this.#session()?.token ?? null);

  set(value: Session | null): void {
    if (value) {
      sessionStorage.setItem(sessionKey, JSON.stringify(value));
    } else {
      sessionStorage.removeItem(sessionKey);
    }
    this.#session.set(value);
  }

  private restore(): Session | null {
    try {
      const saved = sessionStorage.getItem(sessionKey);
      return saved ? (JSON.parse(saved) as Session) : null;
    } catch {
      sessionStorage.removeItem(sessionKey);
      return null;
    }
  }
}
