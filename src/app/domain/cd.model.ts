export interface Cd {
  readonly guid: string;
  artist: string;
  album: string;
  year: number;
  photo: string;
  price: number;
  readonly listenCount: number;
}

export type CdCreateDto = Omit<Cd, 'guid' | 'listenCount'>;
export type CdUpdateDto = Omit<Cd, 'guid' | 'listenCount'>;
export type CdDto = Cd;
