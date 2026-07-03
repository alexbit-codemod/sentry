import styled from '@emotion/styled';

import {Alert} from '@sentry/scraps/alert/alert';
import {Button} from '@sentry/scraps/button/button';
import {ExternalLink} from '@sentry/scraps/link/link';

import {IconClose} from 'sentry/icons/iconClose';
import {t} from 'sentry/locale';
import {AlertStore} from 'sentry/stores/alertStore';

type Props = {
  alert: ReturnType<(typeof AlertStore)['getState']>[number];
  system: boolean;
};

export function AlertMessage({alert, system}: Props) {
  const handleClose = () => AlertStore.closeAlert(alert);

  return (
    <Alert
      variant={alert.variant}
      system={system}
      trailingItems={
        <StyledCloseButton
          icon={<IconClose size="sm" />}
          aria-label={t('Close')}
          onClick={alert.onClose ?? handleClose}
          size="zero"
          priority="transparent"
        />
      }
    >
      {alert.url ? (
        <ExternalLink href={alert.url}>{alert.message}</ExternalLink>
      ) : (
        alert.message
      )}
    </Alert>
  );
}

const StyledCloseButton = styled(Button)`
  background-color: transparent;
  transition: opacity 0.1s linear;

  &:hover,
  &:focus {
    background-color: transparent;
    opacity: 1;
  }
`;
