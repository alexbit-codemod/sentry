import {Container} from '@sentry/scraps/layout/container';
import {Flex} from '@sentry/scraps/layout/flex';
import {Text} from '@sentry/scraps/text/text';

import {IconInfo} from 'sentry/icons/iconInfo';
import {t} from 'sentry/locale';

export function NewWelcomeSeerFlag() {
  return (
    <Flex gap="md" align="center">
      <IconInfo size="md" variant="secondary" />
      <Container>
        <Text variant="muted" size="sm" density="comfortable" bold>
          {t('Requires additional setup')}
        </Text>
      </Container>
    </Flex>
  );
}
