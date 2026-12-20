import { Animation, type AnimationData } from '../index';
import { GroupState } from '../group-state';
import { IndividualState } from '../individual-state';
import { TwoDimensionalProps } from '../two-dimensional-props';
import { EventConditionProps } from '../event-condition-props';
import { ComparatorConditionProps } from '../comparator-condition-props';
import animationExample from './jsons/animation-example.json';

const animation = new Animation({
  id: 'player',
  name: 'Player',
  data: animationExample as unknown as AnimationData,
});

describe('Contrib -> assets -> Animation', () => {
  const currentState = animation.getState(animation.initialState) as GroupState;

  it('resolves the initial state', () => {
    expect(currentState.id).toBe(animation.initialState);
  });

  it('keeps state definitions in editor order', () => {
    expect(animation.states.length).toEqual(3);

    expect(animation.states[0].name).toEqual('idle');
    expect(animation.states[0].speed).toEqual(0.5);
    expect(animation.states[0].type).toEqual('group');
    expect(animation.states[0].transitions.length).toEqual(3);

    expect(animation.states[1].name).toEqual('run');
    expect(animation.states[1].speed).toEqual(1);
    expect(animation.states[1].type).toEqual('group');
    expect(animation.states[1].transitions.length).toEqual(2);

    expect(animation.states[2].name).toEqual('death');
    expect(animation.states[2].speed).toEqual(1);
    expect(animation.states[2].type).toEqual('individual');
    expect(animation.states[2].transitions.length).toEqual(0);
  });

  it('Returns correct group state', () => {
    expect(currentState.pickMode).toEqual('2D');

    const pickProps = currentState.pickProps as TwoDimensionalProps;
    expect(pickProps.x).toEqual(['viewDirection', 'x']);
    expect(pickProps.y).toEqual(['viewDirection', 'y']);
  });

  it('Returns correct individual state', () => {
    const individualState = animation.getState('2') as IndividualState;

    expect(individualState.timeline.frames.length).toEqual(4);
    expect(individualState.timeline.looped).toEqual(false);
  });

  it('Returns correct transitions', () => {
    const transition1 = currentState.transitions?.[0];
    expect(transition1.state).toEqual('2');
    expect(transition1.time).toEqual(0);

    const transition2 = currentState.transitions?.[1];
    expect(transition2.state).toEqual('1');
    expect(transition2.time).toEqual(0);
  });

  it('Returns correct conditions', () => {
    const transition1 = currentState.transitions?.[0];
    const transition2 = currentState.transitions?.[1];

    const condition1 = transition1.conditions?.[0];
    expect(condition1.type).toEqual('event');

    const condition1Props = condition1.props as EventConditionProps;
    expect(condition1Props.eventType).toEqual('DEATH');

    const condition2 = transition2.conditions?.[0];
    expect(condition2.type).toEqual('comparator');

    const condition2Props = condition2.props as ComparatorConditionProps;
    expect(condition2Props.operation).toEqual('notEquals');
    expect(condition2Props.arg1.type).toEqual('componentValue');
    expect(condition2Props.arg1.value).toEqual(['movement', 'vector', 'x']);
    expect(condition2Props.arg2.type).toEqual('number');
    expect(condition2Props.arg2.value).toEqual(0);
  });

  it("Returns correct group state's substates", () => {
    expect(currentState.substates.length).toEqual(4);

    const substate1 = currentState.substates[0];
    expect(substate1.x).toEqual(1);
    expect(substate1.y).toEqual(0);
    expect(substate1.timeline.looped).toEqual(true);
    expect(substate1.timeline.frames.length).toEqual(3);

    const substate2 = currentState.substates[1];
    expect(substate2.x).toEqual(-1);
    expect(substate2.y).toEqual(0);
    expect(substate2.timeline.looped).toEqual(true);
    expect(substate2.timeline.frames.length).toEqual(3);

    const substate3 = currentState.substates[2];
    expect(substate3.x).toEqual(0);
    expect(substate3.y).toEqual(-1);
    expect(substate3.timeline.looped).toEqual(true);
    expect(substate3.timeline.frames.length).toEqual(3);

    const substate4 = currentState.substates[3];
    expect(substate4.x).toEqual(0);
    expect(substate4.y).toEqual(1);
    expect(substate4.timeline.looped).toEqual(true);
    expect(substate4.timeline.frames.length).toEqual(3);
  });

  it("Returns correct substate timeline's frames", () => {
    const substate1 = currentState.substates[0];
    const substate2 = currentState.substates[1];
    const substate3 = currentState.substates[2];
    const substate4 = currentState.substates[3];

    const frames1 = substate1.timeline.frames;
    expect(frames1[0]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 0,
    });
    expect(frames1[0]['components.sprite.flipX']).toEqual({
      path: ['components', 'sprite', 'flipX'],
      value: false,
    });
    expect(frames1[1]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 1,
    });
    expect(frames1[1]['components.sprite.flipX']).toEqual({
      path: ['components', 'sprite', 'flipX'],
      value: false,
    });
    expect(frames1[2]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 2,
    });
    expect(frames1[2]['components.sprite.flipX']).toEqual({
      path: ['components', 'sprite', 'flipX'],
      value: false,
    });

    const frames2 = substate2.timeline.frames;
    expect(frames2[0]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 0,
    });
    expect(frames2[0]['components.sprite.flipX']).toEqual({
      path: ['components', 'sprite', 'flipX'],
      value: true,
    });
    expect(frames2[1]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 1,
    });
    expect(frames2[1]['components.sprite.flipX']).toEqual({
      path: ['components', 'sprite', 'flipX'],
      value: true,
    });
    expect(frames2[2]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 2,
    });
    expect(frames2[2]['components.sprite.flipX']).toEqual({
      path: ['components', 'sprite', 'flipX'],
      value: true,
    });

    const frames3 = substate3.timeline.frames;
    expect(frames3[0]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 6,
    });
    expect(frames3[1]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 7,
    });
    expect(frames3[2]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 8,
    });

    const frames4 = substate4.timeline.frames;
    expect(frames4[0]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 3,
    });
    expect(frames4[1]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 4,
    });
    expect(frames4[2]['components.sprite.currentFrame']).toEqual({
      path: ['components', 'sprite', 'currentFrame'],
      value: 5,
    });
  });
});
