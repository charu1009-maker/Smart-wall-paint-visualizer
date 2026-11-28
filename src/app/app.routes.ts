import { Routes } from '@angular/router';
import { Home } from './home';
import { PaintEditor } from './paint-editor';
import { SavedProjects } from './saved-projects';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: Home,
  },
  {
    path: 'editor',
    component: PaintEditor,
  },
  {
    path: 'saved-projects',
    component: SavedProjects,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
