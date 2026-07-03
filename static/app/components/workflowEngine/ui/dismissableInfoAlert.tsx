import {useState} from 'react';

import {Alert} from '@sentry/scraps/alert/alert';
import {Button} from '@sentry/scraps/button/button';

import {IconClose} from 'sentry/icons/iconClose';

export function DismissableInfoAlert({children}: {children: React.ReactNode}) {
  const [dismissed, setDismissed] = useState(false);
  return dismissed ? null : (
    <Alert
      variant="info"
      trailingItems={
        <Button
          aria-label="Dismiss banner"
          icon={<IconClose variant="accent" />}
          priority="transparent"
          onClick={() => setDismissed(true)}
          size="zero"
        />
      }
    >
      {children}
    </Alert>
  );
}
