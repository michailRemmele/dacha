import type { Point } from '../math-lib';

/**
 * A value another field is compared with in a {@link FieldDependency}.
 *
 * @inline
 * @hidden
 */
export type FieldDependencyValue = string | number | boolean;

/**
 * Shows a field only while another field of the same class has a given value.
 *
 * @category Editor Schema
 */
export interface FieldDependency {
  /** Name of the field to watch. */
  name: string;
  /** The value that shows the field. A string can list several values separated by `|`. */
  value: FieldDependencyValue;
}

/**
 * Builds select options from the effective sibling values and the game's
 * global settings. A missing settings group returns undefined.
 *
 * @category Editor Schema
 */
export type GetFieldOptionsFn = (input: {
  readonly values: Readonly<Record<string, unknown>>;
  readonly globalOptions: Readonly<
    Record<string, Readonly<Record<string, unknown>> | undefined>
  >;
}) => FieldOption[] | string[] | number[];

/**
 * One option of a select field.
 *
 * @category Editor Schema
 */
export interface FieldOption {
  /** Text the editor shows. */
  title: string;
  /** Value the configuration stores. */
  value: string | number;
}

/**
 * The widget the editor draws for a field.
 *
 * @category Editor Schema
 */
export type FieldType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'select'
  | 'multiselect'
  | 'multitext'
  | 'color'
  | 'file'
  | 'range'
  | 'textarea'
  | 'vector'
  | 'asset'
  | 'template'
  | 'scene'
  | 'actor'
  | 'script';

/**
 * Settings every field shares.
 *
 * @category Editor Schema
 */
export interface AnyField {
  /** Name of the configuration key the field edits. */
  name: string;
  /** The widget the editor draws. */
  type: FieldType;
  /** Translation key of the label. The editor formats the name without it. */
  title?: string;
  /** The value a new instance starts with. */
  initialValue?: unknown;
  /** Shows the field only while another field has a given value. */
  dependency?: FieldDependency;
  /** Set to false to keep a local value when its dependency hides the field. */
  deleteOnHide?: boolean;
  /** Section the field is grouped into. */
  section?: string;
}

/**
 * A single-line text input.
 *
 * @category Editor Schema
 */
export interface StringField extends AnyField {
  /** The widget type. */
  type: 'string';
  /** The value a new instance starts with. */
  initialValue?: string;
}

/**
 * A number input.
 *
 * @category Editor Schema
 */
export interface NumberField extends AnyField {
  /** The widget type. */
  type: 'number';
  /** The value a new instance starts with. */
  initialValue?: number;
}

/**
 * A checkbox.
 *
 * @category Editor Schema
 */
export interface BooleanField extends AnyField {
  /** The widget type. */
  type: 'boolean';
  /** The value a new instance starts with. */
  initialValue?: boolean;
}

/**
 * A dropdown.
 *
 * @category Editor Schema
 */
export interface SelectField extends AnyField {
  /** The widget type. */
  type: 'select';
  /** The value a new instance starts with. */
  initialValue?: string | number;
  /** The options, or a function that builds them from the configuration. */
  options: FieldOption[] | string[] | number[] | GetFieldOptionsFn;
}

/**
 * A dropdown that holds several values.
 *
 * @category Editor Schema
 */
export interface MultiselectField extends AnyField {
  /** The widget type. */
  type: 'multiselect';
  /** The value a new instance starts with. */
  initialValue?: string[] | number[];
  /** The options, or a function that builds them from the configuration. */
  options: FieldOption[] | string[] | number[] | GetFieldOptionsFn;
}

/**
 * A list of text inputs.
 *
 * @category Editor Schema
 */
export interface MultitextField extends AnyField {
  /** The widget type. */
  type: 'multitext';
  /** The value a new instance starts with. */
  initialValue?: string[];
}

/**
 * A picker over the project's assets folder.
 *
 * @category Editor Schema
 */
export interface FileField extends AnyField {
  /** The widget type. */
  type: 'file';
  /** The value a new instance starts with. */
  initialValue?: string;
  /** File extensions the picker offers, without the dot. */
  extensions: string[];
}

/**
 * A slider.
 *
 * @category Editor Schema
 */
export interface RangeField extends AnyField {
  /** The widget type. */
  type: 'range';
  /** The value a new instance starts with. */
  initialValue?: number;
  /** Lowest value. */
  min?: number;
  /** Highest value. */
  max?: number;
  /** Step between values. */
  step?: number;
}

/**
 * A color picker.
 *
 * @category Editor Schema
 */
export interface ColorField extends AnyField {
  /** The widget type. */
  type: 'color';
  /** The value a new instance starts with. */
  initialValue?: string;
  /** Hides the alpha channel. */
  disabledAlpha?: boolean;
}

/**
 * Settings for a list of references.
 *
 * @category Editor Schema
 */
export interface ReferenceListOptions {
  /** Holds a list of references instead of one. */
  multiple?: boolean;
  /** Each entity can appear in the list once. Lists only. */
  unique?: boolean;
  /** The inspector lets you reorder the list by dragging. Lists only. */
  sortable?: boolean;
}

/**
 * A dropdown of the project's assets of one kind.
 *
 * @category Editor Schema
 */
export interface AssetField extends AnyField, ReferenceListOptions {
  /** The widget type. */
  type: 'asset';
  /** The asset kind the dropdown lists. */
  kind: string;
  /** The value a new instance starts with. */
  initialValue?: string | string[];
}

/**
 * A dropdown of the project's root templates.
 *
 * @category Editor Schema
 */
export interface TemplateField extends AnyField, ReferenceListOptions {
  /** The widget type. */
  type: 'template';
  /** The value a new instance starts with. */
  initialValue?: string | string[];
}

/**
 * A dropdown of the project's scenes.
 *
 * @category Editor Schema
 */
export interface SceneField extends AnyField, ReferenceListOptions {
  /** The widget type. */
  type: 'scene';
  /** The value a new instance starts with. */
  initialValue?: string | string[];
}

/**
 * A dropdown of the actors of the scene being edited.
 *
 * @category Editor Schema
 */
export interface ActorField extends AnyField, ReferenceListOptions {
  /** The widget type. */
  type: 'actor';
  /** The value a new instance starts with. */
  initialValue?: string | string[];
}

/**
 * The kinds of entity a reference field can point at.
 *
 * @category Editor Schema
 * @advanced
 */
export type ReferenceType = 'asset' | 'template' | 'scene' | 'actor';

/**
 * Any field that stores the id of a project entity.
 *
 * @category Editor Schema
 * @advanced
 */
export type ReferenceField =
  AssetField | TemplateField | SceneField | ActorField;

/**
 * The kinds of class a {@link ScriptField} can hold.
 *
 * @category Editor Schema
 * @advanced
 */
export type ScriptFieldKind = 'behavior' | 'shader' | 'filterEffect';

/**
 * A script of the {@link ScriptFieldKind} set in `kind`, with its options. The value is
 * `{ name, options }`, where `name` is the class name and `options` holds the values
 * of its fields. With `multiple`, the value is a list, and each entry also has an `id`.
 *
 * @category Editor Schema
 * @advanced
 */
export interface ScriptField extends AnyField {
  /** The widget type. */
  type: 'script';
  /** Which kind of class the field holds. */
  kind: ScriptFieldKind;
  /** Holds a list of classes instead of one. */
  multiple?: boolean;
  /** Each class can appear in the list once. Lists only. */
  unique?: boolean;
  /** The inspector lets you reorder the list by dragging. Lists only. */
  sortable?: boolean;
  /** A script field has no initial value. */
  initialValue?: never;
}

/**
 * A multi-line text input.
 *
 * @category Editor Schema
 */
export interface TextAreaField extends AnyField {
  /** The widget type. */
  type: 'textarea';
  /** The value a new instance starts with. */
  initialValue?: string;
}

/**
 * Paired X and Y inputs.
 *
 * @category Editor Schema
 */
export interface VectorField extends AnyField {
  /** The widget type. */
  type: 'vector';
  /** The value a new instance starts with. */
  initialValue?: Point;
}

/**
 * A field the configuration keeps and the editor does not draw.
 *
 * @category Editor Schema
 */
export interface DataField {
  /** Name of the configuration key. */
  name: string;
  /** The widget type. */
  type: 'data';
  /** The value a new instance starts with. */
  initialValue: unknown;
  /** Section the field is grouped into. */
  section?: string;
}

/**
 * Any field of a {@link Schema}.
 *
 * @category Editor Schema
 */
export type Field =
  | StringField
  | NumberField
  | BooleanField
  | SelectField
  | MultiselectField
  | MultitextField
  | FileField
  | RangeField
  | ColorField
  | TextAreaField
  | VectorField
  | AssetField
  | TemplateField
  | SceneField
  | ActorField
  | ScriptField
  | DataField;

/**
 * Settings of one inspector section.
 *
 * @category Editor Schema
 */
export interface SchemaSection {
  /** Whether the section starts open. */
  defaultOpen?: boolean;
}

/**
 * The kind of class a {@link Schema} describes.
 *
 * @category Editor Schema
 */
export type SchemaKind =
  'component' | 'system' | 'asset' | 'behavior' | 'shader' | 'filterEffect';

/**
 * How the editor draws a class in the inspector. The engine stores it and never reads it.
 *
 * @category Editor Schema
 */
export interface SchemaOptions {
  /** Translation key of the title. The editor formats the class name without it. */
  title?: string;
  /** Icon name. The editor decides which names exist. */
  icon?: string;
  /** Sections the fields can be grouped into, keyed by section name. */
  sections?: Record<string, SchemaSection>;
  /** Fields declared on the class decorator instead of with `@DefineField`. */
  fields?: Field[];
}

/**
 * The schema a class decorator stores on its class. Read it with `getSchema`.
 *
 * @category Editor Schema
 */
export interface Schema extends Omit<SchemaOptions, 'fields'> {
  /** What the class is. */
  kind: SchemaKind;
  /** The name the configuration uses for the class. */
  name: string;
  /** Every field, in the order the inspector draws them. */
  fields: Field[];
}
