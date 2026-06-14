import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../shared/services/auth';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule, RouterLink],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.scss',
})
export class ResetPassword implements OnInit {
  token = '';
  password = '';
  confirmPassword = '';
  submitted = false;
  error = '';

  constructor(private authService: AuthService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParams['token'] || '';
  }

  onSubmit(): void {
    if (this.password !== this.confirmPassword) {
      this.error = 'Passwords do not match';
      return;
    }
    if (!this.token || !this.password) {
      this.error = 'Invalid request';
      return;
    }
    this.error = '';
    this.authService.resetPassword(this.token, this.password).subscribe({
      next: () => {
        this.submitted = true;
        setTimeout(() => this.router.navigate(['/login']), 2000);
      },
      error: () => { this.error = 'Password reset failed. The link may be expired.'; },
    });
  }
}
