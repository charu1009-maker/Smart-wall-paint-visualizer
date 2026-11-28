import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.html',
  styleUrl: './app.scss',
})
export class Home {
  protected readonly title = signal('Wallora');
  protected readonly selectedPhoto = signal<string | null>(null);

  constructor(private readonly router: Router) {}

  protected openPhotoPicker(): void {
    const input = document.getElementById('roomPhotoInput') as HTMLInputElement | null;

    if (input) {
      input.click();
    }
  }

  protected openSavedProjects(): void {
    this.router.navigateByUrl('/saved-projects');
  }

  protected onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      alert('Please select a JPG or PNG image.');
      input.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = async () => {
      const imageUrl = reader.result;

      if (typeof imageUrl !== 'string') {
        alert('Unable to read the selected image.');
        input.value = '';
        return;
      }

      try {
        sessionStorage.setItem('walloraRoomPhoto', imageUrl);
        this.selectedPhoto.set(imageUrl);

        const navigated = await this.router.navigateByUrl('/editor');

        if (!navigated) {
          alert('Unable to open Room Studio. Please try again.');
        }
      } catch (error) {
        console.error('Photo upload navigation failed:', error);
        alert('Something went wrong while opening your room.');
      }
    };

    reader.onerror = () => {
      alert('Unable to read this photo. Please select another image.');
      input.value = '';
    };

    reader.readAsDataURL(file);
  }
}
