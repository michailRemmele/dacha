/**
 * Build custom Inspector views and editors with imports from `dacha-workbench`.
 *
 * - Use {@link Widget} to draw the inputs and sections from a form's schema.
 * - Use {@link FieldRow} to give your own control a label, help text and a Revert action.
 *
 * Register your view with {@link defineWidget}. For more space, open an {@link EditorWidget}.
 *
 * @category Workbench
 * @packageDocumentation
 */

export { EngineContext, SchemasContext } from './view/providers';
export {
  useExtension,
  useSchemas,
  useEditorWidget,
  useBlockUndoRedo,
  useEditorCommands,
  type EditorCommands,
} from './view/hooks';
export { useWidgetProject as useProject } from './view/hooks/use-project';
export type { WidgetProject } from './project/widget-project';
export {
  EditorWidget,
  type EditorWidgetProps,
} from './view/modules/inspector/components/editor-widget';
export type { FieldDraft } from './project/fields/draft';
export { defineWidget } from './hocs';
export { Icon } from './view/components/icon';
export { Tree } from './view/components/tree/exports';
export type { TreeNode } from './view/components/tree/types';
export { FieldRow } from './view/modules/inspector/components/field-row';
export { ReferenceSelect } from './view/modules/inspector/components/reference-select';
export {
  RangeInput,
  LabelledRangeInput,
} from './view/modules/inspector/components/range-input';
export { SortableList } from './view/modules/inspector/components/sortable-list';
export { InputField } from './view/modules/inspector/components/input-field';
export { Field } from './view/modules/inspector/components/field';
export { DependencyField } from './view/modules/inspector/components/dependency-field';
export { Widget } from './view/modules/inspector/components/widget';
export {
  TextInput,
  LabelledTextInput,
} from './view/modules/inspector/components/text-input';
export {
  NumberInput,
  LabelledNumberInput,
} from './view/modules/inspector/components/number-input';
export {
  Select,
  LabelledSelect,
} from './view/modules/inspector/components/select';
export {
  Checkbox,
  LabelledCheckbox,
} from './view/modules/inspector/components/checkbox';
export {
  MultiTextInput,
  LabelledMultiTextInput,
} from './view/modules/inspector/components/multi-text-input';
export {
  MultiSelect,
  LabelledMultiSelect,
} from './view/modules/inspector/components/multi-select';
export {
  ColorInput,
  LabelledColorInput,
} from './view/modules/inspector/components/color-input';
export {
  FileInput,
  LabelledFileInput,
} from './view/modules/inspector/components/file-input';
export {
  TextArea,
  LabelledTextArea,
} from './view/modules/inspector/components/text-area';
export {
  VectorInput,
  LabelledVectorInput,
} from './view/modules/inspector/components/vector-input';
export { MultiField } from './view/modules/inspector/components/multi-field';
export { Section } from './view/modules/inspector/components/section';
export { NewItemTracker } from './view/modules/inspector/components/new-item-tracker';

export type { Fields, WidgetField } from './editor/widget-fields';
export type { WidgetSchema, WidgetProps } from './types/widget-schema';
