import {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type FC,
  type ReactNode,
} from 'react';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';

import type { WidgetEditor } from '../../../../../editor/widget-editor';
import {
  getFieldTarget,
  type Fields,
  type FieldTarget,
} from '../../../../../editor/widget-fields';
import { Modal } from '../../../../components/modal';
import { useEditor } from '../../../../hooks/use-editor';
import { EditorWidgetContext } from '../../../../hooks/use-editor-widget';
import { useProject } from '../../../../hooks/use-project';
import type { HotkeysScope } from '../../../../providers/hotkeys-provider';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';

import {
  EditorInputContext,
  type EditorInput,
} from '../../hooks/use-active-input';

/** Configure a button and the editor it opens for a particular form. */
export interface EditorWidgetProps {
  /** Pass fields from the Inspector. Each list entry on the path needs a unique string ID. */
  fields: Fields;
  /** Declare the component outside the widget to preserve local state across edits. */
  editor: ComponentType;
  /** Window title, also used in the default button label. */
  title: string;
  /** Width in pixels or a CSS width. Defaults to 90%. */
  width?: number | string;
  /** Height in pixels or a CSS height. Defaults to 90vh. */
  height?: number | string;
  /**
   * Render a custom trigger. Its open action follows updates to the same
   * target and expires when the target changes or EditorWidget unmounts.
   */
  children?: (actions: { open(): void }) => ReactNode;
}

/** Keep the command scope and focus destination stable for one opening. */
interface Opening {
  widget: WidgetEditor;
  trigger: Element | null;
  scope: HotkeysScope;
  input: EditorInput;
}

/**
 * Open an editor for this form. The first successful open reserves the
 * project's only widget editor immediately. Nested EditorWidget instances render
 * nothing and skip the custom trigger.
 */
export const EditorWidget: FC<EditorWidgetProps> = (props) => {
  const parent = useContext(EditorWidgetContext);
  if (parent) {
    return null;
  }

  return <Trigger {...props} />;
};

/** Keep saved open actions bound to the latest committed fields of the same target. */
const Trigger: FC<EditorWidgetProps> = (props) => {
  const { fields, children, title } = props;
  const { t } = useTranslation(NAMESPACE_EDITOR);
  const editor = useEditor();
  const trigger = useRef<HTMLButtonElement>(null);
  const target = getFieldTarget(fields);
  const [opening, setOpening] = useState<Opening>();

  // The button may disappear before React commits the pending opening.
  // Keep the reservation here so cleanup can still release it.
  const button = useMemo<{ fields?: Fields; widget?: WidgetEditor }>(
    () => ({}),
    [editor, target?.key],
  );

  useLayoutEffect(() => {
    button.fields = fields;
  }, [button, fields]);

  useLayoutEffect(
    () => (): void => {
      button.fields = undefined;
      if (button.widget) {
        editor.releaseWidget(button.widget);
      }
    },
    [editor, button],
  );

  const open = (): void => {
    if (!button.fields) {
      return;
    }

    const widget = editor.openWidget(button.fields);
    if (!widget) {
      return;
    }

    button.widget = widget;
    setOpening({
      widget,
      input: { canEdit: () => Boolean(widget.getHistory()) },
      trigger: trigger.current ?? document.activeElement,
      scope: {
        getTarget: () => widget.getHistory() ?? 'blocked',
      },
    });
  };

  return (
    <>
      {children ? (
        children({ open })
      ) : (
        <Button block ref={trigger} onClick={open}>
          {t('editorWidget.open', { title })}
        </Button>
      )}
      {opening && (
        <EditorWindow
          {...props}
          target={opening.widget === button.widget ? target : undefined}
          onClose={() => setOpening(undefined)}
          opening={opening}
        />
      )}
    </>
  );
};

interface EditorWindowProps extends EditorWidgetProps {
  opening: Opening;
  target?: FieldTarget;
  onClose(): void;
}

/** Show only a resolved target and accept its form rules after React commits the render. */
const EditorWindow: FC<EditorWindowProps> = ({
  target,
  opening,
  onClose,
  editor: View,
  title,
  width = '90%',
  height = '90vh',
}) => {
  const { widget } = opening;
  const editor = useEditor();
  const project = useProject((current) => current);
  const bound = target && widget.getFields(project, target);

  useLayoutEffect(() => {
    if (!bound || !target) {
      widget.close();
      onClose();
      return;
    }
    widget.update(target);
  }, [widget, bound, target, onClose]);

  useLayoutEffect(
    () => (): void => editor.releaseWidget(widget),
    [editor, widget],
  );

  const close = (): void => {
    opening.input.active?.current();

    if (widget.close()) {
      onClose();
    }
  };

  useEffect(
    () => (): void => {
      // Another dialog may already own the focus.
      if (document.activeElement !== document.body) {
        return;
      }

      if (opening.trigger instanceof HTMLElement) {
        opening.trigger.focus();
      }
      if (document.activeElement === document.body) {
        document.querySelector<HTMLElement>('[role="tree"]')?.focus();
      }
    },
    [opening],
  );

  if (!bound) {
    return null;
  }

  return (
    <Modal
      open
      scope={opening.scope}
      title={title}
      width={width}
      height={height}
      maskClosable={false}
      onCancel={close}
    >
      <EditorWidgetContext.Provider value={{ fields: bound, close }}>
        <EditorInputContext.Provider value={opening.input}>
          <View />
        </EditorInputContext.Provider>
      </EditorWidgetContext.Provider>
    </Modal>
  );
};
