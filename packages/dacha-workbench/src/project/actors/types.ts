export interface ActorRef {
  context: { kind: 'scene'; id: string };
  id: string;
}

export interface Offset {
  readonly x: number;
  readonly y: number;
}

export interface Movement {
  id: string;
  offset: Offset;
}

export interface TransformValues {
  readonly offset: Offset;
  readonly rotation: number;
  readonly scale: Offset;
}
