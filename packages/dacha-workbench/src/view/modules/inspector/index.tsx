import {
  useCallback,
  useEffect,
  useContext,
  useState,
  useRef,
  useMemo,
  ReactElement,
} from 'react';
import { useTranslation } from 'react-i18next';

import { widgetPath } from '../../../actor-config';
import { getActorRef } from '../../../project/selection/references';
import { persistentStorage } from '../../../persistent-storage';
import { InspectedEntityContext } from '../../providers';
import { InspectorConfigProvider } from '../../providers/inspector-config-provider';
import { PanelTabs } from '../../components';

import { EntityInspector, ProjectSettings, Systems } from './tabs';

import * as styles from './inspector.module.css';

export const Inspector = (): ReactElement => {
  const { t } = useTranslation();
  const entity = useContext(InspectedEntityContext);
  const path = useMemo(() => entity && widgetPath(entity), [entity]);
  const actor = useMemo(() => getActorRef(entity), [entity]);

  const initialRenderRef = useRef(true);

  const [activeTab, setActiveTab] = useState(() =>
    persistentStorage.get('inspector.activeTab', 'entityInspector'),
  );

  const handleChange = useCallback((activeKey: string) => {
    setActiveTab(activeKey);
    persistentStorage.set('inspector.activeTab', activeKey);
  }, []);

  useEffect(() => {
    if (initialRenderRef.current) {
      initialRenderRef.current = false;
      return;
    }

    if (path) {
      handleChange('entityInspector');
    }
  }, [path]);

  return (
    <div className={styles.inspector} data-testid="inspector">
      <PanelTabs
        classNames={{ content: styles.tabContent }}
        activeKey={activeTab}
        onChange={handleChange}
        items={[
          {
            key: 'entityInspector',
            label: t('inspector.tab.entityInspector'),
            children: (
              <InspectorConfigProvider actor={actor} path={path}>
                <EntityInspector path={path} />
              </InspectorConfigProvider>
            ),
          },
          {
            key: 'systems',
            label: t('inspector.tab.systems'),
            children: <Systems />,
          },
          {
            key: 'projectSettings',
            label: t('inspector.tab.projectSettings'),
            children: <ProjectSettings />,
          },
        ]}
      />
    </div>
  );
};
