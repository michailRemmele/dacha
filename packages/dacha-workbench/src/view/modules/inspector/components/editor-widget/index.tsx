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

export interface EditorWidgetProps {
  /** Pass fields from the Inspector. Use string IDs for list entries. */
  fields: Fields;
  /** Declare the component outside the widget to preserve local state across edits. */
  editor: ComponentType;
  title: string;
  width?: number | string;
  height?: number | string;
  children?: (actions: { open(): void }) => ReactNode;
}

interface Opening {
  widget: WidgetEditor;
  trigger: Element | null;
  scope: HotkeysScope;
}

/** Open an editor for this form. Only one editor can be open in a project. */
export const EditorWidget: FC<EditorWidgetProps> = (props) => {
  const parent = useContext(EditorWidgetContext);
  if (parent) {
    return null;
  }

  return <Trigger {...props} />;
};

const Trigger: FC<EditorWidgetProps> = (props) => {
  const { fields, children, title } = props;
  const { t } = useTranslation(NAMESPACE_EDITOR);
  const editor = useEditor();
  const trigger = useRef<HTMLButtonElement>(null);
  const target = getFieldTarget(fields);
  const [opening, setOpening] = useState<Opening>();

  // A saved trigger follows edits to its own target until the button disappears.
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
      // The trigger can disappear before the first window render.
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
        <View />
      </EditorWidgetContext.Provider>
    </Modal>
  );
};
