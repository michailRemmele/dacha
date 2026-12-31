import { Component, DefineComponent, DefineField } from 'dacha';

@DefineComponent({ name: 'Story' })
export default class Story extends Component {
  @DefineField({ type: 'data', initialValue: [] })
  chapters!: unknown[];

  @DefineField({ initialValue: 0 })
  revision!: number;
}
