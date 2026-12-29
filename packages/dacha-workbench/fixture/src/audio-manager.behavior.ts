import { Behavior, DefineBehavior, DefineField } from 'dacha';

@DefineBehavior({ name: 'AudioManager' })
export default class AudioManager extends Behavior {
  @DefineField({ type: 'actor', multiple: true })
  sounds: string[] = [];
}
