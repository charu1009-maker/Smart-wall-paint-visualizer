import { Component, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

interface WalloraProject {
  id: number;
  name: string;
  originalImage: string;
  paintedImage: string;
  shade: string;
  opacity: number;
  savedAt: string;
}

@Component({
  selector: 'app-saved-projects',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="saved-page">
      <header class="topbar">
        <a class="brand" routerLink="/">Wallora<span>.</span></a>
        <a class="back-link" routerLink="/editor">← Back to Editor</a>
      </header>

      <section class="intro">
        <p class="eyebrow">YOUR DESIGN COLLECTION</p>
        <h1>Saved Projects</h1>
        <p>All your creative room transformations in one place.</p>
      </section>

      @if (loading()) {
        <p class="message">Loading your projects...</p>
      } @else if (error()) {
        <section class="empty-state">
          <h2>Unable to load projects</h2>
          <p>{{ error() }}</p>
          <button class="primary-btn" (click)="loadProjects()">Try Again</button>
        </section>
      } @else if (projects().length === 0) {
        <section class="empty-state">
          <div class="empty-icon">♡</div>
          <h2>No saved projects yet</h2>
          <p>Start painting your room and save your favourite designs here.</p>
          <a routerLink="/editor" class="primary-btn">Start Designing</a>
        </section>
      } @else {
        <section class="collection-heading">
          <span>{{ projects().length }} SAVED DESIGN(S)</span>
        </section>

        <section class="project-grid">
          @for (project of projects(); track project.id) {
            <article class="project-card">
              <img [src]="project.paintedImage" [alt]="project.name" class="preview" />

              <div class="project-info">
                <h2>{{ project.name }}</h2>

                <p>Shade: {{ project.shade }}</p>
                <p>Opacity: {{ project.opacity }}%</p>
                <p class="date">{{ project.savedAt }}</p>

                <div class="actions">
                  <button class="view-btn" (click)="openProject(project)">View Design</button>

                  <button class="delete-btn" (click)="deleteProject(project.id)">Delete</button>
                </div>
              </div>
            </article>
          }
        </section>
      }

      @if (selectedProject()) {
        <div class="modal" (click)="closeProject()">
          <div class="modal-content" (click)="$event.stopPropagation()">
            <button class="close-btn" (click)="closeProject()">×</button>

            <h2>{{ selectedProject()!.name }}</h2>

            <img [src]="selectedProject()!.paintedImage" alt="Saved room design" />

            <p>Shade: {{ selectedProject()!.shade }}</p>
            <p>Opacity: {{ selectedProject()!.opacity }}%</p>
            <p>Saved: {{ selectedProject()!.savedAt }}</p>
          </div>
        </div>
      }
    </main>
  `,

  styles: [
    `
      * {
        box-sizing: border-box;
      }

      .saved-page {
        min-height: 100vh;
        background: #f7f5f0;
        color: #292820;
        font-family: Arial, sans-serif;
        padding-bottom: 60px;
      }

      .topbar {
        height: 75px;
        padding: 0 7%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: #fff;
        border-bottom: 1px solid #e9e5dc;
      }

      .brand {
        font-size: 27px;
        font-weight: 800;
        color: #292820;
        text-decoration: none;
      }

      .brand span {
        color: #b58b55;
      }

      .back-link {
        color: #6e604e;
        text-decoration: none;
        font-size: 14px;
        cursor: pointer;
      }

      .back-link:hover {
        color: #b58b55;
      }

      .intro {
        text-align: center;
        padding: 65px 20px 40px;
      }

      .eyebrow {
        color: #a27b4b;
        font-size: 11px;
        letter-spacing: 3px;
        font-weight: bold;
      }

      .intro h1 {
        font-family: Georgia, serif;
        font-size: clamp(34px, 5vw, 48px);
        margin: 12px 0;
      }

      .intro > p:last-child {
        color: #817b70;
      }

      .collection-heading {
        width: 86%;
        max-width: 1250px;
        margin: 0 auto 18px;
        color: #a27b4b;
        font-size: 11px;
        letter-spacing: 2px;
        font-weight: bold;
      }

      .project-grid {
        width: 86%;
        max-width: 1250px;
        margin: auto;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
        gap: 25px;
      }

      .project-card {
        background: white;
        border-radius: 14px;
        overflow: hidden;
        box-shadow: 0 5px 22px #2928200d;
        transition:
          transform 0.25s ease,
          box-shadow 0.25s ease;
      }

      .project-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 10px 28px #29282018;
      }

      .preview {
        width: 100%;
        height: 210px;
        object-fit: cover;
        display: block;
        background: #e9e5dc;
      }

      .project-info {
        padding: 20px;
      }

      .project-info h2 {
        font-size: 18px;
        margin: 0 0 14px;
      }

      .project-info p {
        font-size: 13px;
        color: #777064;
        margin: 8px 0;
      }

      .project-info .date {
        font-size: 11px;
      }

      .actions {
        display: flex;
        gap: 10px;
        margin-top: 18px;
      }

      button,
      .primary-btn {
        border: 0;
        padding: 11px 15px;
        border-radius: 7px;
        cursor: pointer;
        font-size: 13px;
        text-decoration: none;
        text-align: center;
        display: inline-block;
      }

      .view-btn,
      .primary-btn {
        background: #292820;
        color: white;
      }

      .view-btn:hover,
      .primary-btn:hover {
        background: #b58b55;
      }

      .delete-btn {
        background: #f5e9e6;
        color: #a3483c;
      }

      .delete-btn:hover {
        background: #efd5cf;
      }

      .empty-state,
      .message {
        text-align: center;
        margin: 30px auto;
        padding: 40px 20px;
      }

      .empty-icon {
        font-size: 55px;
        color: #b58b55;
      }

      .empty-state p {
        color: #817b70;
        margin-bottom: 25px;
      }

      .modal {
        position: fixed;
        inset: 0;
        z-index: 1000;
        background: #000a;
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 20px;
      }

      .modal-content {
        position: relative;
        background: white;
        border-radius: 14px;
        padding: 25px;
        width: min(650px, 100%);
        max-height: 90vh;
        overflow-y: auto;
      }

      .modal-content img {
        width: 100%;
        max-height: 55vh;
        object-fit: contain;
        background: #eee;
        border-radius: 8px;
      }

      .modal-content p {
        color: #777064;
        font-size: 13px;
      }

      .close-btn {
        position: absolute;
        top: 12px;
        right: 15px;
        font-size: 25px;
        background: transparent;
      }

      @media (max-width: 600px) {
        .topbar {
          padding: 0 5%;
        }

        .intro {
          padding-top: 45px;
        }

        .project-grid {
          width: 90%;
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class SavedProjects implements OnInit {
  projects = signal<WalloraProject[]>([]);
  selectedProject = signal<WalloraProject | null>(null);
  loading = signal(true);
  error = signal('');

  ngOnInit(): void {
    this.loadProjects();
  }

  loadProjects(): void {
    this.loading.set(true);
    this.error.set('');

    const request = indexedDB.open('WalloraProjectsDB', 1);

    request.onsuccess = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains('projects')) {
        this.projects.set([]);
        this.loading.set(false);
        db.close();
        return;
      }

      try {
        const transaction = db.transaction('projects', 'readonly');
        const getRequest = transaction.objectStore('projects').getAll();

        getRequest.onsuccess = () => {
          const saved = getRequest.result as WalloraProject[];

          this.projects.set(saved.sort((a, b) => b.id - a.id));

          this.loading.set(false);
          db.close();
        };

        getRequest.onerror = () => {
          this.error.set('Unable to read your saved projects.');
          this.loading.set(false);
          db.close();
        };
      } catch {
        this.error.set('Unable to access saved project storage.');
        this.loading.set(false);
        db.close();
      }
    };

    request.onerror = () => {
      this.error.set('Unable to open saved project storage.');
      this.loading.set(false);
    };
  }

  openProject(project: WalloraProject): void {
    this.selectedProject.set(project);
  }

  closeProject(): void {
    this.selectedProject.set(null);
  }

  deleteProject(id: number): void {
    if (!confirm('Are you sure you want to delete this project?')) {
      return;
    }

    const request = indexedDB.open('WalloraProjectsDB', 1);

    request.onsuccess = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains('projects')) {
        db.close();
        return;
      }

      try {
        const transaction = db.transaction('projects', 'readwrite');

        transaction.objectStore('projects').delete(id);

        transaction.oncomplete = () => {
          this.projects.update((list) => list.filter((project) => project.id !== id));

          if (this.selectedProject()?.id === id) {
            this.closeProject();
          }

          db.close();
        };

        transaction.onerror = () => {
          alert('Unable to delete project.');
          db.close();
        };
      } catch {
        alert('Unable to access project storage.');
        db.close();
      }
    };

    request.onerror = () => {
      alert('Unable to open project storage.');
    };
  }
}
