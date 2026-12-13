import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-pager',
  template: `
    @if (pages() > 1) {
      <nav class="pager" aria-label="Pagination">
        <button class="button secondary" type="button" (click)="change.emit(page() - 1)" [disabled]="page() === 0">Previous</button>
        <span>Page {{ page() + 1 }} of {{ pages() }}</span>
        <button class="button secondary" type="button" (click)="change.emit(page() + 1)" [disabled]="page() + 1 >= pages()">Next</button>
      </nav>
    }
  `,
})
export class Pager {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();
  readonly change = output<number>();
}
