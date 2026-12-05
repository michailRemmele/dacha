import { Component, DefineComponent, DefineField } from 'dacha';

@DefineComponent({ name: 'Target' })
export default class Target extends Component {
  @DefineField({ type: 'actor' })
  targetId!: string;
}
