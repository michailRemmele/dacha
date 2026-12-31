import { useContext, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Scissors, Copy, Files, TrashBin } from '@gravity-ui/icons';

import { Icon, IconButton } from '../../../../../../../components';
import { AnimationEditorContext } from '../providers';
import type { Section } from '../hooks/use-animation-commands';

export const HotkeysBar: FC<{ section: Section }> = ({ section }) => {
  const { t } = useTranslation();

  const { commands } = useContext(AnimationEditorContext);

  return (
    <>
      <IconButton
        icon={<Icon icon={<Scissors />} />}
        onClick={() => commands.cut(section)}
        title={t('explorer.actionBar.cut.button.title')}
      />
      <IconButton
        icon={<Icon icon={<Copy />} />}
        onClick={() => commands.copy(section)}
        title={t('explorer.actionBar.copy.button.title')}
      />
      <IconButton
        icon={<Icon icon={<Files />} />}
        disabled={commands.pasteSection !== section}
        onClick={commands.paste}
        title={t('explorer.actionBar.paste.button.title')}
      />
      <IconButton
        icon={<Icon icon={<TrashBin />} />}
        onClick={() => commands.delete(section)}
        title={t('explorer.actionBar.delete.button.title')}
      />
    </>
  );
};
