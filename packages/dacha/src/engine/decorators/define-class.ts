import type { Schema, SchemaKind, SchemaOptions } from './types';
import {
  defineStaticName,
  getDecoratedFields,
  mergeFields,
  setInheritedFields,
  setSchema,
} from './metadata';

/** @inline */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClass = abstract new (...args: any[]) => unknown;

/**
 * A decorator for a class.
 *
 * @inline
 * @hidden
 */
export type DefineClassDecorator = (
  value: AnyClass,
  context: ClassDecoratorContext,
) => void;

/**
 * Inspector options for a component, system, behavior, shader or filter effect.
 *
 * @category Editor Schema
 */
export interface DefineOptions extends SchemaOptions {
  /** The name the game configuration stores and the inspector displays. */
  name: string;
}

/**
 * Options of {@link DefineAsset}.
 *
 * @category Assets
 */
export type DefineAssetOptions = Pick<DefineOptions, 'name' | 'fields' | 'icon'>;

/**
 * Builds a class decorator for one schema kind.
 */
export const defineClass =
  (
    kind: SchemaKind,
    nameKey: string,
    name: string,
    options: SchemaOptions,
  ): DefineClassDecorator =>
  (value, context) => {
    const { fields, icon, sections } = options;
    const schema: Schema = {
      kind,
      name,
      icon,
      sections,
      fields: mergeFields(fields, getDecoratedFields(context.metadata)),
    };
    setSchema(context.metadata, schema);
    setInheritedFields(context.metadata, schema.fields);
    defineStaticName(value, nameKey, name);
  };

/**
 * Names a component and describes it to the editor.
 *
 * @param options - The component's name and inspector options.
 * @returns The class decorator.
 *
 * @category Actors & Components
 */
export const DefineComponent = ({
  name,
  ...options
}: DefineOptions): DefineClassDecorator =>
  defineClass('component', 'componentName', name, options);

/**
 * Names a system and describes its settings to the editor.
 *
 * @param options - The system's name and inspector options.
 * @returns The class decorator.
 *
 * @category Systems
 */
export const DefineSystem = ({
  name,
  ...options
}: DefineOptions): DefineClassDecorator =>
  defineClass('system', 'systemName', name, options);

/**
 * Names an asset kind and describes its fields to the editor.
 *
 * @param options - The asset kind's name, fields and editor icon.
 * @returns The class decorator.
 *
 * @category Assets
 */
export const DefineAsset = ({
  name,
  ...options
}: DefineAssetOptions): DefineClassDecorator =>
  defineClass('asset', 'assetName', name, options);

/**
 * Names a behavior and describes its settings to the editor.
 *
 * @param options - The behavior's name and inspector options.
 * @returns The class decorator.
 *
 * @category Behaviors
 */
export const DefineBehavior = ({
  name,
  ...options
}: DefineOptions): DefineClassDecorator =>
  defineClass('behavior', 'behaviorName', name, options);
