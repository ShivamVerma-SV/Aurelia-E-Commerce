import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Totals } from '../core/models';

@Component({
  selector: 'app-totals',
  imports: [CurrencyPipe, DecimalPipe],
  template: `
    <dl class="totals" aria-label="Price breakdown">
      <div><dt>Subtotal</dt><dd>{{ values().subtotal | currency: 'INR' }}</dd></div>
      <div><dt>GST ({{ values().gstRate | number: '1.0-2' }}%)</dt><dd>{{ values().gst | currency: 'INR' }}</dd></div>
      <div class="payable"><dt>Total payable</dt><dd>{{ values().total | currency: 'INR' }}</dd></div>
    </dl>
  `,
})
export class CartTotals {
  readonly values = input.required<Totals>();
}
