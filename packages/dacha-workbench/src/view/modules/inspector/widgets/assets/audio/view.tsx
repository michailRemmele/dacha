import type { FC } from 'react';
import type { AudioData } from 'dacha';

import type { WidgetProps } from '../../../../../../types/widget-schema';
import { Widget } from '../../../components/widget';

import { AudioPlayer } from './audio-player';

export const AudioWidget: FC<WidgetProps> = (props) => {
  const data = props.fields.values as AudioData | undefined;

  return (
    <>
      <Widget {...props} />
      <AudioPlayer src={data?.src} />
    </>
  );
};
