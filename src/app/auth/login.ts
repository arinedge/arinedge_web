import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../shared/services/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit {
  email = '';
  password = '';
  error = '';

  constructor(public authService: AuthService) {}

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.authService['router'].navigate(['/dashboard']);
    }
  }

  onSubmit(): void {
    this.error = '';
    this.authService.login(this.email, this.password).subscribe({
      error: (err) => {
        this.error = err.error?.detail || err.message || 'Login failed';
      },
    });
  }
}
