import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../shared/services/auth';

@Component({
  selector: 'app-signup',
  imports: [FormsModule, RouterLink],
  templateUrl: './signup.html',
  styleUrl: './signup.scss',
})
export class Signup implements OnInit {
  fullName = '';
  email = '';
  password = '';
  showPassword = false;
  error = '';

  constructor(public authService: AuthService) {}

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.authService['router'].navigate(['/dashboard']);
    }
  }

  get passwordStrength(): number {
    let score = 0;
    if (this.password.length >= 8) score++;
    if (/[A-Z]/.test(this.password)) score++;
    if (/[0-9]/.test(this.password)) score++;
    if (/[^A-Za-z0-9]/.test(this.password)) score++;
    return score;
  }

  onSubmit(): void {
    this.error = '';
    this.authService
      .signup({
        full_name: this.fullName,
        email: this.email,
        password: this.password,
      })
      .subscribe({
        next: () => {},
        error: (err) => {
          this.error = err.error?.detail || err.message || 'Signup failed';
        },
      });
  }
}
