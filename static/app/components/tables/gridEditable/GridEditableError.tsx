import {IconWarning} from 'sentry/icons/iconWarning';

import {GridBodyCellStatus, GridRow} from './styles';

export function GridEditableError() {
  return (
    <GridRow>
      <GridBodyCellStatus>
        <IconWarning data-test-id="error-indicator" variant="muted" size="lg" />
      </GridBodyCellStatus>
    </GridRow>
  );
}
