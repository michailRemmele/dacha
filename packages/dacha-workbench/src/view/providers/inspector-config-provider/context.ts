import { createContext } from 'react';
import type { ActorConfigView } from '../../../actor-config';

export type InspectorConfig = ActorConfigView;
export const InspectorConfigContext = createContext<ActorConfigView | undefined>(undefined);
