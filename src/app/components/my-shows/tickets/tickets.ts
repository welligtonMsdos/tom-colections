import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { ConcertService } from '../../../service/concert.service';
import { ConcertDto } from '../../../domain/concert.model';
import { AlertService } from '../../../service/alert.service';
import { ConcertUpdate } from "../concert-update/concert-update";
import { DeleteData } from '../../shared/delete-data/delete-data';

@Component({
  selector: 'app-tickets',
  imports: [CommonModule,
            MatCardModule,
            MatIconModule,
            ConcertUpdate,
            DeleteData],
  templateUrl: './tickets.html',
  styleUrl: './tickets.css',
})
export class Tickets implements OnInit {

 protected concertService = inject(ConcertService);
 private alert = inject(AlertService);
 concertSelected = signal<ConcertDto | null>(null);
 showModalUpdate = signal(false);
 showModalDelete = signal(false);
 isLoading = signal(true);
 idSelected = signal('');
 selectedYear = signal<number | null>(null);

 availableYears = computed(() => {
    const years = this.concertService.ticketList()
      .map((concert) => Number(concert.showDate.slice(0, 4)))
      .filter((year) => Number.isInteger(year) && year >= 1000);

    return [...new Set(years)].sort(
      (first, second) => second - first
    );
  });

 visibleTickets = computed(() => {
    const tickets = this.concertService.ticketList();
    const year = this.selectedYear();

    if (this.concertService.currentFilter() !== 'past' || year === null) {
      return tickets;
    }

    return tickets.filter(
      (concert) => Number(concert.showDate.slice(0, 4)) === year
    );
  });

 ngOnInit(): void {
    this.concertService.get();
 }

 editConcert(guid: string) {
    this.isLoading.set(true);

    this.concertService.getByGuid(guid).subscribe({
      next: (response) => {
        this.concertSelected.set(response);
        this.showModalUpdate.set(true);
        this.isLoading.set(false);
      },
      error: (err) => {
          this.alert.showError(err.error?.message);
          this.isLoading.set(false);
        }
      });
    }

  delete() {
    this.isLoading.set(true);

    const id = this.idSelected();

    this.concertService.delete(id).subscribe({
      next: () => {
        this.alert.showSuccess('Show excluído com sucesso!');
        this.finally();
      },
      error: (err) => {
        this.alert.showError(err.error?.message);
        this.finally();
      }
    });
  }

  private finally() {
    this.isLoading.set(false);
    this.showModalUpdate.set(false);
    this.showModalDelete.set(false);
  }

}
