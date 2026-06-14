import { Component, inject } from '@angular/core';
import { AuthService } from '../../shared/services/auth';

@Component({
  selector: 'app-profile',
  imports: [],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  readonly authService = inject(AuthService);
}
