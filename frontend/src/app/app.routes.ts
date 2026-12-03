import { Routes } from '@angular/router';
import { DemoSchoolComponent } from './pages/demo-school/demo-school.component';

export const routes: Routes = [
  {
    path: '',
    component: DemoSchoolComponent,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
