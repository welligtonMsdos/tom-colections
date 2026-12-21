export interface Vinyl {
  readonly guid: string;
  artist: string;
  album: string;
  year: number;
  photo: string;
  price: number;
  readonly listenCount: number;
}

export type VinylCreateDto = Omit<Vinyl, 'guid' | 'listenCount'>;
export type VinylUpdateDto = Omit<Vinyl, 'guid' | 'listenCount'>;
export type VinylDto = Vinyl;


