import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Routes, RouterModule } from '@angular/router';
import { DisbursementsComponent } from './disbursements.component';

const routes: Routes = [
  {
    path: '',
    component: DisbursementsComponent,
  },
];

@NgModule({
  declarations: [DisbursementsComponent],
  imports: [RouterModule.forChild(routes), CommonModule, FormsModule],
})
export class DisbursementsModule {}
