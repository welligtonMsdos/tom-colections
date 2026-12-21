export interface Cassette {
  readonly guid: string;
  artist: string;
  album: string;
  year: number;
  photo: string;
  price: number;
  readonly listenCount: number;
}

export type CassetteCreateDto = Omit<Cassette, 'guid' | 'listenCount'>;
export type CassetteUpdateDto = Omit<Cassette, 'guid' | 'listenCount'>;
export type CassetteDto = Cassette;
