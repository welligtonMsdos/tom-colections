import { Component, inject, signal } from '@angular/core';
import { CassetteCreate } from '../cassette-create/cassette-create';
import { CassetteService } from '../../../service/cassette.service';

@Component({
  selector: 'app-header-k7',
  imports: [CassetteCreate],
  templateUrl: './header-k7.html',
  styleUrl: '../../shared/catalog-search.css',
})
export class HeaderK7 {
  private readonly cassetteService = inject(CassetteService);

  protected readonly showModalCreate = signal(false);
  protected readonly searchTerm = this.cassetteService.searchTerm;

  protected updateSearch(term: string): void {
    this.cassetteService.searchTerm.set(term);
  }

}
