import type { FC } from 'react';

import { Window } from '../../../../../../components';
import { StateList, TransitionList, Timeline, Inspector } from './components';
import * as styles from './editor.module.css';

export const Editor: FC = () => (
  <div className={styles.editor}>
    <Window>
      <StateList className={styles.panel} />
    </Window>
    <Window>
      <TransitionList className={styles.panel} />
    </Window>
    <footer className={styles.footer}>
      <Window>
        <Timeline />
      </Window>
    </footer>
    <aside className={styles.aside}>
      <Window>
        <Inspector />
      </Window>
    </aside>
  </div>
);
