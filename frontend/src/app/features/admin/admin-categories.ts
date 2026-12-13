import { Component, inject, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, errorMessage } from '../../core/api';
import { Category } from '../../core/models';
import { Toast } from '../../core/toast';

@Component({
  imports: [FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="wrap page">
      <header class="page-heading">
        <div><a class="underlined" routerLink="/admin">← Admin overview</a><h1 class="page-title spaced-title">Categories</h1></div>
      </header>
      <form class="panel form-actions admin-search editor" (ngSubmit)="save()">
        <label class="field">{{ editing() ? 'Edit category name' : 'New category name' }}
          <input [formControl]="name" maxlength="100" required>
        </label>
        <button class="button" type="submit" [disabled]="busy()">{{ editing() ? 'Save category' : 'Add category' }}</button>
        @if (editing()) { <button class="button secondary" type="button" (click)="reset()">Cancel edit</button> }
      </form>
      @if (name.touched && name.invalid) { <p class="alert" role="alert">Enter a category name.</p> }
      @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
      @if (loading()) { <p class="loading" role="status">Loading categories…</p> }
      @else if (categories().length) {
        <div class="table-scroll editor">
          <table>
            <thead><tr><th scope="col">Name</th><th scope="col">Actions</th></tr></thead>
            <tbody>
              @for (category of categories(); track category.id) {
                <tr><td><strong>{{ category.name }}</strong></td><td><div class="row-actions">
                  <button class="text-button underlined" type="button" (click)="edit(category)">Edit</button>
                  <button class="text-button danger-text" type="button" [disabled]="busy()" (click)="remove(category)">Delete</button>
                </div></td></tr>
              }
            </tbody>
          </table>
        </div>
      } @else { <p class="empty">No categories yet.</p> }
    </section>
  `,
})
export class AdminCategories {
  readonly #api = inject(Api);
  readonly #toast = inject(Toast);
  readonly name = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] });
  readonly editing = signal<number | null>(null);
  readonly categories = signal<Category[]>([]);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly loading = signal(true);

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.#api.categories().subscribe({
      next: categories => { this.categories.set(categories); this.loading.set(false); },
      error: error => { this.error.set(errorMessage(error)); this.loading.set(false); },
    });
  }

  edit(category: Category): void {
    this.editing.set(category.id);
    this.name.setValue(category.name);
    this.error.set('');
  }

  reset(): void {
    this.editing.set(null);
    this.name.reset();
  }

  save(): void {
    const value = this.name.value.trim();
    this.name.setValue(value);
    this.name.markAsTouched();
    if (this.name.invalid || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.#api.saveCategory(value, this.editing() ?? undefined).subscribe({
      next: () => { this.reset(); this.busy.set(false); this.#toast.show('Category saved.'); this.load(); },
      error: error => { this.error.set(errorMessage(error)); this.busy.set(false); },
    });
  }

  remove(category: Category): void {
    if (!window.confirm(`Delete the empty category ${category.name}?`)) return;
    this.error.set('');
    this.busy.set(true);
    this.#api.deleteCategory(category.id).subscribe({
      next: () => {
        if (this.editing() === category.id) this.reset();
        this.#toast.show('Category deleted.');
        this.busy.set(false);
        this.load();
      },
      error: error => { this.error.set(errorMessage(error)); this.busy.set(false); },
    });
  }
}
