import { getIdByPath } from '../../../../../../../../../utils/entity-paths/get-id-by-path'
import { setValue } from '../../../../../../../../commands'
import type { DispatchFn } from '../../../../../../../../hooks/use-commander'

export const setInitialState = (
  statePath: string[],
) => (
  dispatch: DispatchFn,
): void => {
  dispatch(setValue(statePath.slice(0, -2).concat('initialState'), getIdByPath(statePath)))
}
