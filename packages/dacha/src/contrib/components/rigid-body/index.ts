import { Component } from '../../../engine/component';
import { DefineComponent, DefineField } from '../../../engine/decorators';
import { Vector, type Point } from '../../../engine/math-lib';

/** @inline */
export type RigidBodyType = 'dynamic' | 'static' | 'kinematic';

/**
 * Options for {@link RigidBody}.
 *
 * @category Physics
 */
export interface RigidBodyConfig {
  type: RigidBodyType;
  mass?: number;
  gravityScale?: number;
  linearDamping?: number;
  angularDamping?: number;
  lockRotation?: boolean;
  restitution?: number;
  friction?: number;
  disabled: boolean;
  oneWay: boolean;
  oneWayNormal?: Point;
}

interface PointForce {
  force: Vector;
  position: Point;
}

interface PointImpulse {
  impulse: Vector;
  position: Point;
}

/**
 * Makes an actor take part in physics. `type` decides what moves the body: the
 * simulation or your code.
 *
 * @see [Bodies and colliders](https://dachajs.org/systems/physics/bodies-and-colliders/)
 *
 * @category Physics
 */
@DefineComponent({
  name: 'RigidBody',
  icon: 'WeightHanging',
  sections: {
    dynamics: { defaultOpen: true },
  },
})
export class RigidBody extends Component {
  private _mass: number;
  private _inverseMass: number;
  private _inertia: number;
  private _inverseInertia: number;
  private _restitution: number;
  private _friction: number;

  /** @internal Pending one-step kinematic movement target */
  _movementTarget: Vector | null;
  /** @internal Linear velocity from the start of the current physics step */
  _prevLinearVelocity: Vector;
  /** @internal Angular velocity from the start of the current physics step */
  _prevAngularVelocity: number;
  /** @internal Temporary solver velocity used for contact separation */
  _biasLinearVelocity: Vector;
  /** @internal Temporary solver angular velocity used for contact separation */
  _biasAngularVelocity: number;
  /** @internal Force applied at the rigid body center */
  _centralForce: Vector;
  /** @internal Impulse applied at the rigid body center */
  _centralImpulse: Vector;
  /** @internal Forces applied at world-space positions */
  _pointForces: PointForce[];
  /** @internal Impulses applied at world-space positions */
  _pointImpulses: PointImpulse[];
  /** @internal Torque applied to the rigid body */
  _torque: number;
  /** @internal Angular impulse applied to the rigid body */
  _angularImpulse: number;

  /**
   * Static bodies stay in place. Your code moves kinematic bodies.
   * The simulation moves dynamic bodies in response to gravity and forces.
   */
  @DefineField({
    type: 'select',
    initialValue: 'static',
    options: ['dynamic', 'static', 'kinematic'],
  })
  readonly type: RigidBodyType;

  @DefineField({
    initialValue: 1,
    section: 'dynamics',
    dependency: { name: 'type', value: 'dynamic' },
  })
  get mass(): number {
    return this._mass;
  }

  /**
   * Higher mass reduces acceleration from the same force. At zero or below,
   * forces and impulses have no effect on the body.
   *
   * Mass uses a kilogram-like unit.
   */
  set mass(value: number) {
    this._mass = value;
    this._inverseMass = value > 0 ? 1 / value : 0;
  }

  /** Gravity multiplier. `0` ignores gravity, `1` uses normal world gravity. */
  @DefineField({
    initialValue: 1,
    section: 'dynamics',
    dependency: { name: 'type', value: 'dynamic' },
  })
  gravityScale: number;
  /** Higher values slow movement faster. Set to 0 to disable linear damping. */
  @DefineField({
    initialValue: 0,
    section: 'dynamics',
    dependency: { name: 'type', value: 'dynamic' },
  })
  linearDamping: number;
  /** Higher values slow rotation faster. Set to 0 to turn off angular damping. */
  @DefineField({
    initialValue: 0,
    section: 'dynamics',
    dependency: { name: 'type', value: 'dynamic' },
  })
  angularDamping: number;
  /** Prevents torque and collisions from making the body spin. */
  @DefineField({
    initialValue: false,
    section: 'dynamics',
    dependency: { name: 'type', value: 'dynamic' },
  })
  lockRotation: boolean;

  /** Bounciness used by contact resolution. `0` does not bounce, `1` keeps full bounce speed. */
  @DefineField({ initialValue: 0, section: 'material' })
  get restitution(): number {
    return this._restitution;
  }

  set restitution(value: number) {
    this._restitution = Math.max(0, Math.min(value, 1));
  }

  /** Surface friction used by contact resolution. Higher values reduce sliding more strongly. */
  @DefineField({ initialValue: 0.6, section: 'material' })
  get friction(): number {
    return this._friction;
  }

  set friction(value: number) {
    this._friction = Math.max(0, value);
  }

  /** Blocks movement from one side only. Set the normal to point toward the blocking side. */
  @DefineField({ initialValue: false, section: 'oneWay' })
  oneWay: boolean;
  /** Direction of the blocking side in local coordinates. Use a nonzero vector, such as (0, -1) for up. */
  @DefineField({
    initialValue: { x: 0, y: 0 },
    section: 'oneWay',
    dependency: { name: 'oneWay', value: true },
  })
  oneWayNormal?: Vector;
  /** Stops the physics system from simulating this body. */
  @DefineField({ initialValue: false })
  disabled: boolean;

  /** Current linear velocity in world units per second */
  linearVelocity: Vector;
  /** Current angular velocity of the rigid body in radians per second */
  angularVelocity: number;

  /**
   * Creates a new RigidBody component.
   * @param config - Configuration for the rigid body
   */
  constructor(config: RigidBodyConfig) {
    super();

    this._mass = 0;
    this._inverseMass = 0;
    this._inertia = 0;
    this._inverseInertia = 0;
    this._restitution = 0;
    this._friction = 0;

    this._movementTarget = null;
    this._prevLinearVelocity = new Vector(0, 0);
    this._prevAngularVelocity = 0;
    this._biasLinearVelocity = new Vector(0, 0);
    this._biasAngularVelocity = 0;

    this.type = config.type;
    this.mass = config.mass ?? (this.type === 'dynamic' ? 1 : 0);
    this.gravityScale =
      config.gravityScale ?? (this.type === 'dynamic' ? 1 : 0);
    this.linearDamping = config.linearDamping ?? 0;
    this.angularDamping = config.angularDamping ?? 0;
    this.restitution = config.restitution ?? 0;
    this.friction = config.friction ?? 0.6;
    this.lockRotation = config.lockRotation ?? false;
    this.disabled = config.disabled;
    this.linearVelocity = new Vector(0, 0);
    this.angularVelocity = 0;

    this._centralForce = new Vector(0, 0);
    this._centralImpulse = new Vector(0, 0);
    this._pointForces = [];
    this._pointImpulses = [];
    this._torque = 0;
    this._angularImpulse = 0;

    this.oneWay = config.oneWay ?? false;

    if (this.oneWay) {
      this.oneWayNormal = new Vector(
        config.oneWayNormal?.x ?? 0,
        config.oneWayNormal?.y ?? 0,
      ).normalize();

      if (this.oneWayNormal.magnitude === 0) {
        throw new Error('One-way rigid body normal must be non-zero');
      }
    }
  }

  /**
   * Returns the inverse mass.
   *
   * Bodies with zero or negative mass return `0`.
   *
   * @advanced
   */
  get inverseMass(): number {
    if (this.type === 'static' || this.type === 'kinematic') {
      return 0;
    }

    return this._inverseMass;
  }

  get inertia(): number {
    return this._inertia;
  }

  /**
   * Moment of inertia used by dynamic bodies.
   *
   * Inertia is the rotational equivalent of mass: higher values make the body
   * harder to spin. It is automatically computed from the collider shape, mass,
   * and collider offset every physics step, so user code usually should only
   * read this value.
   *
   * @advanced
   */
  set inertia(value: number) {
    this._inertia = value;
    this._inverseInertia = value > 0 ? 1 / value : 0;
  }

  /**
   * Returns the inverse moment of inertia.
   *
   * This is the solver-friendly form of inertia. Static bodies, kinematic
   * bodies, locked rotation, or non-positive inertia return `0`.
   *
   * @advanced
   */
  get inverseInertia(): number {
    if (
      this.type === 'static' ||
      this.type === 'kinematic' ||
      this.lockRotation
    ) {
      return 0;
    }

    return this._inverseInertia;
  }

  /**
   * Adds a continuous force to a dynamic body for the next physics step.
   *
   * Affects only active dynamic bodies. When `position` is provided, it is a
   * world-space point where the force is applied; off-center forces can also
   * rotate the body.
   */
  applyForce(force: Vector, position?: Point): void {
    if (this.disabled || this.type !== 'dynamic') {
      return;
    }

    if (!position) {
      this._centralForce.add(force);
      return;
    }

    this._pointForces.push({
      force: force.clone(),
      position: { x: position.x, y: position.y },
    });
  }

  /**
   * Adds an instantaneous impulse to a dynamic body for the next physics step.
   *
   * Affects only active dynamic bodies. An impulse is a one-step velocity kick.
   * When `position` is provided, it is a world-space point where the impulse is
   * applied; off-center impulses can also rotate the body.
   */
  applyImpulse(impulse: Vector, position?: Point): void {
    if (this.disabled || this.type !== 'dynamic') {
      return;
    }

    if (!position) {
      this._centralImpulse.add(impulse);
      return;
    }

    this._pointImpulses.push({
      impulse: impulse.clone(),
      position: { x: position.x, y: position.y },
    });
  }

  /**
   * Adds a continuous torque to a dynamic body for the next physics step.
   *
   * Torque is rotational force: it changes angular velocity over time. Affects
   * only active dynamic bodies with unlocked rotation.
   */
  applyTorque(torque: number): void {
    if (this.disabled || this.type !== 'dynamic' || this.lockRotation) {
      return;
    }

    this._torque += torque;
  }

  /**
   * Adds an instantaneous angular impulse to a dynamic body for the next physics step.
   *
   * Angular impulse is an immediate rotational kick. Affects only active dynamic
   * bodies with unlocked rotation.
   */
  applyAngularImpulse(impulse: number): void {
    if (this.disabled || this.type !== 'dynamic' || this.lockRotation) {
      return;
    }

    this._angularImpulse += impulse;
  }

  /**
   * Clears all accumulated force and impulse values.
   */
  clearForces(): void {
    this._centralForce.multiplyNumber(0);
    this._centralImpulse.multiplyNumber(0);
    this._pointForces.length = 0;
    this._pointImpulses.length = 0;
    this._torque = 0;
    this._angularImpulse = 0;
  }

  /**
   * Moves a kinematic body to a target position on the next physics step.
   *
   * The physics system computes a one-step velocity from the current position
   * to this target so contacts can react to the kinematic movement.
   */
  movePosition(position: Vector): void {
    if (this.disabled || this.type !== 'kinematic') {
      return;
    }

    this._movementTarget = position.clone();
  }
}
