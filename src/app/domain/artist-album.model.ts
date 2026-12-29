import { ListeningAlbum } from './listening.model';
import { AlbumFormat } from './random-album.model';

export interface ArtistAlbum extends ListeningAlbum {
  readonly format: AlbumFormat;
}
