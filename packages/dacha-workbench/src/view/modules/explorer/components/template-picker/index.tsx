import {
  useId,
  useMemo,
  useRef,
  useState,
  type FC,
  type KeyboardEvent,
} from 'react';
import { Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { TemplateDefinition } from 'dacha';

import { getDuplicateNames } from '../../duplicate-names';
import * as styles from './template-picker.module.css';

interface TemplatePickerProps {
  templates: readonly Pick<TemplateDefinition, 'id' | 'name'>[];
  onSelect: (id: string) => void;
  onClose: () => void;
}

// Dropdown scales the popup while opening. Use unscaled offsets within the list.
const revealOption = (list: HTMLElement, index: number): void => {
  const option = list.children[index] as HTMLElement;
  const bottom = option.offsetTop + option.offsetHeight;
  if (option.offsetTop < list.scrollTop) {
    list.scrollTop = option.offsetTop;
  } else if (bottom > list.scrollTop + list.clientHeight) {
    list.scrollTop = bottom - list.clientHeight;
  }
};

export const TemplatePicker: FC<TemplatePickerProps> = ({
  templates,
  onSelect,
  onClose,
}) => {
  const { t } = useTranslation();
  const listId = useId();
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const { sorted, duplicates } = useMemo(
    () => ({
      sorted: [...templates].sort((a, b) => a.name.localeCompare(b.name)),
      duplicates: getDuplicateNames(templates),
    }),
    [templates],
  );

  const term = query.trim().toLowerCase();
  const matches = useMemo(
    () => sorted.filter(({ name }) => name.toLowerCase().includes(term)),
    [sorted, term],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (!matches.length) {
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      onSelect(matches[active].id);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = (active + step + matches.length) % matches.length;
      setActive(next);
      if (list.current) {
        revealOption(list.current, next);
      }
    }
  };

  const label = t('explorer.templates.search');
  return (
    <div className={styles.picker}>
      <Input
        autoFocus
        autoComplete="off"
        role="combobox"
        aria-label={label}
        aria-expanded
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          matches.length ? listId + '-' + active : undefined
        }
        placeholder={label}
        suffix={<SearchOutlined aria-hidden />}
        classNames={{ suffix: styles.searchIcon }}
        value={query}
        onChange={({ target }) => {
          setQuery(target.value);
          setActive(0);
          list.current?.scrollTo(0, 0);
        }}
        onKeyDown={handleKeyDown}
      />
      <div
        ref={list}
        id={listId}
        role="listbox"
        aria-label={label}
        className={styles.list}
      >
        {matches.map(({ id, name }, index) => (
          <div
            key={id}
            id={listId + '-' + index}
            role="option"
            aria-selected={active === index}
            className={styles.option}
            onMouseMove={() => setActive(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(id)}
          >
            {name}
            {duplicates.has(name) && ` (${id})`}
          </div>
        ))}
      </div>
      {!matches.length && (
        <div className={styles.empty} role="status">
          {t('explorer.templates.noResults')}
        </div>
      )}
    </div>
  );
};
