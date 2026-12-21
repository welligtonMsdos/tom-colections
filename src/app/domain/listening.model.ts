import { Observable } from 'rxjs';

export interface ListeningAlbum {
  readonly guid: string;
  artist: string;
  album: string;
  year: number;
  photo: string;
  readonly listenCount: number;
}

export interface ListeningService {
  registerListen(guid: string): Observable<ListeningAlbum>;
}
