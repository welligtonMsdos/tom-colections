import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { RandomAlbum } from '../domain/random-album.model';
import { ListeningService } from '../domain/listening.model';
import { VinylService } from './vinyl.service';
import { CdService } from './cd.service';
import { CassetteService } from './cassette.service';

@Injectable({ providedIn: 'root' })
export class RandomAlbumService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://theband-qv3s.onrender.com/api/albums/random';
  private readonly services: Record<RandomAlbum['format'], ListeningService> = {
    vinyl: inject(VinylService),
    cd: inject(CdService),
    k7: inject(CassetteService),
  };

  getRandom(previous?: RandomAlbum): Observable<RandomAlbum | null> {
    const params = previous
      ? new HttpParams()
        .set('previousGuid', previous.guid)
        .set('previousFormat', previous.format)
      : new HttpParams();

    return this.http.get<RandomAlbum | null>(this.apiUrl, { params });
  }

  registerListen(album: RandomAlbum): Observable<RandomAlbum> {
    return this.services[album.format]
      .registerListen(album.guid)
      .pipe(
        map(updated => ({ ...updated, format: album.format })),
      );
  }
}
