import {css} from '@emotion/react';

import {Button} from '@sentry/scraps/button/button';
import {Container} from '@sentry/scraps/layout/container';
import {Flex} from '@sentry/scraps/layout/flex';
import {Grid} from '@sentry/scraps/layout/grid';
import {Heading} from '@sentry/scraps/text/heading';

import {openModal} from 'sentry/actionCreators/modal';
import {IconClose} from 'sentry/icons/iconClose';
import {t} from 'sentry/locale';
import {InstallDetailsContent} from 'sentry/views/preprod/components/installDetailsContent';

interface InstallModalProps {
  artifactId: string;
  closeModal: () => void;
}

function InstallModal({artifactId, closeModal}: InstallModalProps) {
  return (
    <Flex direction="column">
      <Grid display="grid" columns="1fr auto 1fr" align="center">
        <Container />
        <Heading as="h2" style={{textAlign: 'center'}}>
          {t('Download Build')}
        </Heading>
        <Container justifySelf="end">
          <Button
            onClick={closeModal}
            priority="transparent"
            icon={<IconClose />}
            size="sm"
            aria-label={t('Close')}
          />
        </Container>
      </Grid>
      <Container padding="xl">
        <InstallDetailsContent artifactId={artifactId} size="sm" />
      </Container>
    </Flex>
  );
}

export function openInstallModal(artifactId: string) {
  openModal(
    ({closeModal}) => <InstallModal artifactId={artifactId} closeModal={closeModal} />,
    {
      modalCss: css`
        max-width: 500px;
      `,
    }
  );
}
