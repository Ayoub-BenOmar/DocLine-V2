import { afterRenderEffect, Component, ElementRef, inject, viewChild } from '@angular/core';
import { ConfirmationService } from '../../../core/services/confirmation.service';

@Component({
  selector: 'app-confirmation',
  template: `
    <dialog #dialog aria-labelledby="confirmation-title" aria-describedby="confirmation-description"
            (close)="confirmation.finish(dialog.returnValue === 'accept')">
      @if (confirmation.request(); as request) {
        <h2 id="confirmation-title">{{ request.action }}?</h2>
        <p id="confirmation-description">{{ request.message }}</p>
        <form method="dialog">
          <button class="btn-cancel-admin" value="cancel" autofocus>Go back</button>
          <button class="btn-primary-admin" [class.danger]="request.danger" value="accept">{{ request.action }}</button>
        </form>
      }
    </dialog>
  `,
  styles: `
    dialog {
      position: fixed;
      inset: 0;
      width: min(28rem, calc(100% - 2rem));
      margin: auto;
      padding: 1.5rem;
      background: var(--bg-surface);
      color: var(--workspace-ink);
      border: 1px solid var(--workspace-line);
      border-radius: var(--radius-card);
      box-shadow: 0 18px 50px #18283e30;
    }
    dialog::backdrop { background: #18283e88; }
    h2 { font: 400 1.85rem var(--font-display); }
    p { margin: .5rem 0 1.2rem; line-height: 1.6; color: var(--color-text-muted); }
    form { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: .6rem; }
    .btn-primary-admin { background: var(--workspace-accent); box-shadow: none; }
    .btn-primary-admin:hover { background: var(--workspace-ink); }
    .btn-primary-admin.danger { background: #a32a39; }
    .btn-primary-admin.danger:hover { background: #812231; }
  `
})
export class ConfirmationComponent {
  protected readonly confirmation = inject(ConfirmationService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterRenderEffect(() => {
      const request = this.confirmation.request();
      const dialog = this.dialog()?.nativeElement;
      if (request && dialog && !dialog.open) {
        dialog.returnValue = '';
        dialog.showModal();
      }
    });
  }
}
