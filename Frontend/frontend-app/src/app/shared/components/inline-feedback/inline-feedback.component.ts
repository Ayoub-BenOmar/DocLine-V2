import { Component, computed, inject, input } from '@angular/core';
import { InlineFeedbackService } from '../../../core/services/inline-feedback.service';

@Component({
  selector: 'app-inline-feedback',
  template: `
    <div class="inline-feedback" role="status" aria-atomic="true">
      @if (message(); as feedback) {
        <p [attr.data-tone]="feedback.tone">{{ feedback.message }}</p>
      }
    </div>
  `
})
export class InlineFeedbackComponent {
  private readonly feedback = inject(InlineFeedbackService);
  readonly location = input('page');
  protected readonly message = computed(() => this.feedback.messages()[this.location()]);
}
