import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../shared/services/auth';

@Component({
  selector: 'app-forgot-password',
  imports: [FormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.scss',
})
export class ForgotPassword {
  email = '';
  submitted = false;
  error = '';

  constructor(private authService: AuthService) {}

  onSubmit(): void {
    if (!this.email) {
      this.error = 'Please enter a valid email address';
      return;
    }
    this.error = '';
    this.authService.forgotPassword(this.email).subscribe({
      next: () => { this.submitted = true; },
      error: () => { this.error = 'Failed to send reset email. Please try again.'; },
    });
  }
}
