import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { ArtistAlbum } from '../domain/artist-album.model';
import { CassetteService } from './cassette.service';
import { CdService } from './cd.service';
import { VinylService } from './vinyl.service';

@Injectable({ providedIn: 'root' })
export class ArtistAlbumsService {
  private readonly vinylService = inject(VinylService);
  private readonly cdService = inject(CdService);
  private readonly cassetteService = inject(CassetteService);

  getAll(): Observable<ArtistAlbum[]> {
    return forkJoin({
      vinyls: this.vinylService.get(),
      cds: this.cdService.get(),
      cassettes: this.cassetteService.get(),
    }).pipe(
      map(({ vinyls, cds, cassettes }) => {
        const albums: ArtistAlbum[] = [
          ...vinyls.map(album => ({ ...album, format: 'vinyl' as const })),
          ...cds.map(album => ({ ...album, format: 'cd' as const })),
          ...cassettes.map(album => ({ ...album, format: 'k7' as const })),
        ];

        return albums.sort((first, second) =>
          first.artist.localeCompare(second.artist, 'pt-BR', { sensitivity: 'base' })
          || first.year - second.year
          || first.album.localeCompare(second.album, 'pt-BR', { sensitivity: 'base' })
          || first.format.localeCompare(second.format)
          || first.guid.localeCompare(second.guid)
        );
      }),
    );
  }

  filterByArtist(albums: readonly ArtistAlbum[], search: string): readonly ArtistAlbum[] {
    const term = this.normalize(search);

    if (!term) {
      return albums;
    }

    return albums.filter(album => this.normalize(album.artist).includes(term));
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLocaleLowerCase('pt-BR')
      .trim();
  }
}
