import { Component, Injector } from '@angular/core';
import Swal from 'sweetalert2';
import { DashboardService } from 'src/app/service/dashboard.service';
import { BaseComponent } from 'src/app/utils/components/base/base.component';

@Component({
  selector: 'app-disbursements',
  templateUrl: './disbursements.component.html',
  styleUrls: ['./disbursements.component.css'],
})
export class DisbursementsComponent extends BaseComponent {
  constructor(injector: Injector, private service: DashboardService) {
    super(injector);
  }

  token: any;
  loading = false;
  updatingId: any = null;
  search = '';
  statusFilter = 'all';
  page = 1;
  per_page = 15;
  totalRecords = 0;
  totalPages = 1;
  requests: any[] = [];
  summary: any = {
    total_count: 0,
    pending_count: 0,
    processed_count: 0,
    rejected_count: 0,
    total_pending_amount: '0.00',
    total_processed_amount: '0.00',
  };

  ngOnInit() {
    this.token = localStorage.getItem('token');
    this.fetchRequests();
  }

  fetchRequests() {
    this.loading = true;
    const payload = {
      page: this.page,
      record_count: this.per_page,
      status: this.statusFilter,
      search_text: this.search.trim(),
    };

    this.service.disbursementRequests(this.token, payload).subscribe({
      next: (response: any) => {
        this.loading = false;
        if (response?.code === 200) {
          this.requests = response.data?.requests || [];
          this.totalRecords = Number(response.data?.total_record_count || 0);
          this.totalPages = Math.max(
            1,
            Math.ceil(this.totalRecords / this.per_page),
          );
          if (response.data?.summary) {
            this.summary = response.data.summary;
          }
        } else {
          this.requests = [];
          this.handleError(response?.code, response?.message);
        }
      },
      error: (err: any) => {
        this.loading = false;
        this.requests = [];
        this.handleError(err?.status || 500, err?.error?.message || 'Failed to load disbursement requests.');
      },
    });
  }

  applyFilter() {
    this.page = 1;
    this.fetchRequests();
  }

  changePage(nextPage: number) {
    if (nextPage < 1 || nextPage > this.totalPages || nextPage === this.page) {
      return;
    }
    this.page = nextPage;
    this.fetchRequests();
  }

  formatInr(value: any): string {
    const num = Number(value || 0);
    return num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  async updateStatus(item: any, targetStatus: 'processed' | 'rejected') {
    const isReject = targetStatus === 'rejected';
    const result = await Swal.fire({
      title: isReject
        ? `Reject Disbursement #${item.id}?`
        : `Mark Disbursement #${item.id} as Processed?`,
      html: isReject
        ? `<p class="text-sm text-gray-600 mb-2">Rejecting <strong>₹${this.formatInr(item.requested_amount)}</strong> for <strong>${item.campaign_name}</strong> will immediately restore the balance to the campaigner's available balance.</p>`
        : `<p class="text-sm text-gray-600 mb-2">Confirm that <strong>₹${this.formatInr(item.requested_amount)}</strong> has been transferred to <strong>${item.bank_account_name}</strong> (${item.bank_account_number} / ${item.ifsc_code}).</p>`,
      input: 'text',
      inputLabel: isReject ? 'Rejection reason (optional)' : 'Transfer UTR / Reference Note (optional)',
      inputPlaceholder: isReject ? 'e.g. Incorrect IFSC code' : 'e.g. IMPS UTR 4321987654',
      icon: isReject ? 'warning' : 'question',
      showCancelButton: true,
      confirmButtonText: isReject ? 'Yes, Reject & Refund Balance' : 'Yes, Mark Processed',
      confirmButtonColor: isReject ? '#dc2626' : '#16a34a',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) {
      return;
    }

    this.updatingId = item.id;
    this.service
      .updateDisbursementStatus(this.token, {
        id: item.id,
        status: targetStatus,
        admin_notes: String(result.value || '').trim(),
      })
      .subscribe({
        next: (response: any) => {
          this.updatingId = null;
          if (response?.code === 200) {
            Swal.fire({
              icon: 'success',
              title: isReject ? 'Rejected & Restored' : 'Marked Processed',
              text: response.message || 'Disbursement status updated.',
              timer: 2200,
              showConfirmButton: false,
            });
            this.fetchRequests();
          } else {
            this.handleError(response?.code, response?.message);
          }
        },
        error: (err: any) => {
          this.updatingId = null;
          this.handleError(
            err?.status || 500,
            err?.error?.message || 'Failed to update disbursement status.',
          );
        },
      });
  }
}
