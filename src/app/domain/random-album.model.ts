import { ListeningAlbum } from './listening.model';

export type AlbumFormat = 'vinyl' | 'cd' | 'k7';

export interface RandomAlbum extends ListeningAlbum {
  readonly format: AlbumFormat;
}
