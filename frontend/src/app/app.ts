import { Component, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Api, errorMessage } from './core/api';
import { SessionStore } from './core/session';
import { Toast } from './core/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
})
export class App {
  readonly session = inject(SessionStore);
  readonly api = inject(Api);
  readonly toast = inject(Toast);
  readonly #router = inject(Router);

  constructor() {
    effect(() => {
      if (this.session.user()?.role === 'CUSTOMER') {
        this.api.loadCart().subscribe({ error: () => this.api.cartCount.set(0) });
      } else {
        this.api.cartCount.set(0);
      }
    });
  }

  logout(): void {
    this.api.signOut().subscribe({
      next: () => {
        this.api.acceptSession(null);
        this.toast.show('Signed out.');
        void this.#router.navigate(['/']);
      },
      error: error => this.toast.show(errorMessage(error)),
    });
  }
}
